import {ActiveCorporationCard} from '../corporation/CorporationCard';
import {ICorporationCard} from '../corporation/ICorporationCard';
import {CardName} from '../../../common/cards/CardName';
import {CardType} from '../../../common/cards/CardType';
import {CardRenderer} from '../render/CardRenderer';
import {Size} from '../../../common/cards/render/Size';
import {AltSecondaryTag} from '../../../common/cards/render/AltSecondaryTag';
import {IPlayer} from '../../IPlayer';
import {ICard} from '../ICard';
import {SelectCard} from '../../inputs/SelectCard';
import {SerializedCard} from '../../SerializedCard';

/** The effect hooks Thieves' Guild doubles (see FrenchOpen.effectMultiplier and its call sites). */
export const DOUBLED_HOOKS = [
  'onCardPlayed',
  'onCardPlayedByAnyPlayer',
  'getCardDiscount',
  'getStandardProjectDiscount',
  'onStandardProject',
  'onStandardProjectByAnyPlayer',
  'onTilePlaced',
  'onIncreaseTerraformRatingByAnyPlayer',
  'onColonyAddedByAnyPlayer',
  'onGlobalParameterIncrease',
  'onResourceAdded',
] as const;

export class ThievesGuild extends ActiveCorporationCard implements ICorporationCard {
  constructor() {
    super({
      name: CardName.THIEVES_GUILD,
      tags: [],
      startingMegaCredits: 50,
      action: {},

      metadata: {
        cardNumber: 'FOC3',
        description: 'You start with 50 M€.',
        renderData: CardRenderer.builder((b) => {
          b.br.br;
          b.megacredits(50);
          b.corpBox('effect-action', (ce) => {
            ce.vSpace(Size.SMALL);
            ce.action('Move one of your active cards with an effect here, replacing the one already here.', (eb) => {
              eb.cards(1, {secondaryTag: AltSecondaryTag.BLUE}).startAction.text('here');
            });
            ce.vSpace(Size.TINY);
            ce.effect('The effect of the card here applies twice.', (eb) => {
              eb.cards(1, {secondaryTag: AltSecondaryTag.BLUE}).startEffect.text('x2');
            });
          });
        }),
      },
    });
  }

  public data: {held?: CardName} = {};

  /** Your blue cards whose effect this can double, other than the one already here. */
  public static candidates(player: IPlayer, guild: ThievesGuild): Array<ICard> {
    return player.playedCards.filter((card) =>
      card.type === CardType.ACTIVE &&
      card.name !== guild.data.held &&
      DOUBLED_HOOKS.some((hook) => typeof (card as unknown as Record<string, unknown>)[hook] === 'function'));
  }

  public override bespokeCanAct(player: IPlayer) {
    return ThievesGuild.candidates(player, this).length > 0;
  }

  public override bespokeAction(player: IPlayer) {
    return new SelectCard('Thieves\' Guild: move an effect card here', 'Move', ThievesGuild.candidates(player, this))
      .andThen(([card]) => {
        this.data.held = card.name;
        player.game.log('${0} moved ${1} onto ${2}: its effect now applies twice', (b) => b.player(player).card(card).card(this));
        return undefined;
      });
  }

  public serialize(serialized: SerializedCard) {
    serialized.data = this.data;
  }

  public deserialize(serialized: SerializedCard) {
    this.data = (serialized.data as {held?: CardName} | undefined) ?? {};
  }
}
