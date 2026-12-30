import {highOrbitStandardProjectPayWith} from '../highOrbit/HighOrbitPayWith';
import {Postludes} from '../postludes/Postludes';
import {NEUTRAL_COLONY_ID} from '../colonies/NeutralColony';
import {CardModel} from '../../common/models/CardModel';
import {ColonyModel} from '../../common/models/ColonyModel';
import {Color} from '../../common/Color';
import {IGame} from '../IGame';
import {ICard} from '../cards/ICard';
import {isIProjectCard} from '../cards/IProjectCard';
import {isICloneTagCard} from '../cards/pathfinders/ICloneTagCard';
import {IPlayer} from '../IPlayer';
import {PlayCardMetadata} from '../inputs/SelectCardToPlay';
import {IColony} from '../colonies/IColony';
import {CardName} from '../../common/cards/CardName';
import {Tag} from '../../common/cards/Tag';
import {asArray} from '../../common/utils/utils';
import {isIStandardProjectCard} from '../cards/IStandardProjectCard';
import {Eternity} from '../cards/eternity/Eternity';
import {EpicHooks} from '../cards/epic/EpicHooks';

export function cardsToModel(
  player: IPlayer,
  cards: ReadonlyArray<ICard>,
  options: {
    showResources?: boolean,
    showCalculatedCost?: boolean,
    extras?: Map<CardName, PlayCardMetadata>,
    enabled?: ReadonlyArray<boolean>, // If provided, then the cards with false in `enabled` are not selectable and grayed out
  } = {},
): ReadonlyArray<CardModel> {
  return cards.map((card, index) => {
    let discount = card.cardDiscount === undefined ? undefined : asArray(card.cardDiscount);

    // Too bad this is hard-coded
    if (card.name === CardName.CRESCENT_RESEARCH_ASSOCIATION) {
      discount = [{tag: Tag.MOON, amount: player.tags.count(Tag.MOON)}];
    }
    if (card.name === CardName.MARS_DIRECT) {
      discount = [{tag: Tag.MARS, amount: player.tags.count(Tag.MARS)}];
    }
    // Epic Corporations: Soviet Mars's lasting discount on every card (1 per commune, 4 per commune in the gulag).
    let gulag: number | undefined;
    if (card.name === CardName.SOVIET_MARS) {
      gulag = (card.data as {gulag?: number} | undefined)?.gulag ?? 0;
      discount = [{amount: card.resourceCount + 4 * gulag}];
    }

    // Epic Corporations: PolitiCorp's 1 M€ off every card while its owner is chairman.
    if (card.name === CardName.POLITICORP) {
      discount = player.game.turmoil?.chairman === player ? [{amount: 1}] : undefined;
    }

    // Eternity: Cloud Space Mirrors shows the tags and points of the card it copied.
    const copyOf = card.name === CardName.CLOUD_SPACE_MIRRORS ? (card.data as {copy?: CardName} | undefined)?.copy : undefined;

    // Epic Corporations: Panacea Biologics' diseases are shown on the infected player's (first) corporation.
    let diseases: number | undefined;
    if (card === player.playedCards.corporations()[0]) {
      const count = EpicHooks.diseasesOn(player);
      diseases = count > 0 ? count : undefined;
    }

    let calculatedCost = card.cost;
    if (options.showCalculatedCost) {
      if (isIStandardProjectCard(card)) {
        calculatedCost = options.extras?.get(card.name)?.overriddenCost ?? card.getAdjustedCost(player);
      } else if (isIProjectCard(card) && card.cost !== undefined) {
        calculatedCost = player.getCardCost(card);
      }
    }

    const model: CardModel = {
      resources: options.showResources ? card.resourceCount : undefined,
      name: card.name,
      calculatedCost,
      bonusResource: isIProjectCard(card) ? card.bonusResource : undefined,
      discount: discount,
      ...(copyOf !== undefined ? {copyOf} : {}),
      ...(gulag !== undefined ? {gulag} : {}),
      ...(diseases !== undefined ? {diseases} : {}),
      cloneTag: isICloneTagCard(card) ? card.cloneTag : undefined,
    };
    if (isIStandardProjectCard(card)) {
      model.standardProjectCanPayWith = highOrbitStandardProjectPayWith(player, card, Postludes.standardProjectPayWith(player, card, Eternity.standardProjectPayWith(player, card, EpicHooks.standardProjectPayWith(player, card, card.canPayWith(player)))));
    }
    if (card.isDisabled) {
      model.isDisabled = true;
    } else if (options.enabled?.[index] === false) {
      model.isDisabled = true;
    }
    const playCardMetadata = options?.extras?.get(card.name);

    if (isIProjectCard(card) && card.additionalProjectCosts) {
      model.additionalProjectCosts = card.additionalProjectCosts;
    }

    if (playCardMetadata?.paymentOverrides !== undefined) {
      model.paymentOverrides = playCardMetadata.paymentOverrides;
    }
    const reserveUnits = playCardMetadata?.reserveUnits;
    if (reserveUnits !== undefined) {
      model.reserveUnits = reserveUnits;
    }
    const isSelfReplicatingRobotsCard = isIProjectCard(card) && player.getSelfReplicatingRobotsTargetCards().includes(card);
    if (isSelfReplicatingRobotsCard) {
      model.resources = card.resourceCount;
      model.isSelfReplicatingRobotsCard = true;
    }
    if (card.warnings.size > 0) {
      model.warnings = Array.from(card.warnings);
    }
    return model;
  });
}

/**
 * No need for both isActive and showTitleOnly.
 */
export function coloniesToModel(game: IGame, colonies: Array<IColony>, showTileOnly: boolean, isActive: boolean = true) : Array<ColonyModel> {
  return colonies.map(
    (colony): ColonyModel => ({
      colonies: colony.colonies.map(
        (playerId): Color => playerId === NEUTRAL_COLONY_ID ? 'neutral' : game.getPlayerById(playerId).color,
      ),
      isActive: isActive && colony.isActive && showTileOnly === false,
      name: colony.name,
      trackPosition: colony.trackPosition,
      visitors: colony.visitors.map((visitor) => game.getPlayerById(visitor).color),
    }),
  );
}
