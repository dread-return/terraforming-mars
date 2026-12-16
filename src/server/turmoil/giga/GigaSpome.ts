import {IParty} from '../parties/IParty';
import {Party} from '../parties/Party';
import {PartyName} from '../../../common/turmoil/PartyName';
import {Resource} from '../../../common/Resource';
import {TileType} from '../../../common/TileType';
import {IPolicy} from '../Policy';
import {IPlayer} from '../../IPlayer';
import {Space} from '../../boards/Space';
import {Board} from '../../boards/Board';
import {MoonExpansion} from '../../moon/MoonExpansion';
import {BuildColony} from '../../deferredActions/BuildColony';
import {SelectPaymentDeferred} from '../../deferredActions/SelectPaymentDeferred';
import {TITLES} from '../../inputs/titles';
import {canUsePartyAction, logPartyAction, MegacreditBonus, tilesNextToCities} from './GigaHelpers';
import {PlaceTile} from '../../deferredActions/PlaceTile';
import {IndividualTracks} from '../../individualTracks/IndividualTracks';

const from = {partyName: PartyName.SPOME};

/** Lunar habitats and Venus habitats (the "cloud cities") that `player` owns. */
function habitats(player: IPlayer): number {
  const game = player.game;
  const moon = MoonExpansion.spaces(game, TileType.MOON_HABITAT, {ownedBy: player}).length;
  const venus = (game.board.venusMap?.spaces ?? []).filter((space) => space.tile?.tileType === TileType.VENUS_HABITAT && Board.spaceOwnedBy(space, player)).length;
  return moon + venus;
}

// The city track half counts only with the individual tracks.
const BONUS_A = new MegacreditBonus('Ob01', PartyName.SPOME,
  'Gain 1 M€ for every step on your individual city track and every lunar habitat and cloud city (Venus habitat) you have',
  (player) => habitats(player) + (IndividualTracks.enabled(player.game) ? player.individualTracksData?.positions.cities ?? 0 : 0));

const BONUS_B = new MegacreditBonus('Ob02', PartyName.SPOME,
  'Gain 1 M€ for every tile you own next to a city and every colony you have',
  (player) => tilesNextToCities(player) + player.getColoniesCount());

const POLICY_1: IPolicy = {
  id: 'Op01',
  description: 'Draw a card every time you place a city tile',
  onTilePlaced(player: IPlayer, space: Space) {
    if (Board.isCitySpace(space)) {
      player.drawCard();
    }
  },
};

const POLICY_2: IPolicy = {
  id: 'Op02',
  description: 'Gain 4 M€ every time you place a lunar habitat or cloud city (Venus habitat) tile',
  onTilePlaced(player: IPlayer, space: Space) {
    const type = space.tile?.tileType;
    if (type === TileType.MOON_HABITAT || type === TileType.VENUS_HABITAT) {
      player.stock.add(Resource.MEGACREDITS, 4, {log: true, from});
    }
  },
};

const POLICY_3: IPolicy = {
  id: 'Op03',
  description: 'Action: pay 15 M€ (titanium can be used) to place a colony (Colonies). Repeatable',
  canAct(player: IPlayer) {
    return player.game.gameOptions.expansions.colonies &&
      player.canAfford({cost: 15, titanium: true}) &&
      player.colonies.getPlayableColonies().length > 0;
  },
  action(player: IPlayer) {
    logPartyAction(player, PartyName.SPOME);
    const game = player.game;
    game.defer(new SelectPaymentDeferred(player, 15, {canUseTitanium: true, title: TITLES.payForPartyAction(PartyName.SPOME)}))
      .andThen(() => game.defer(new BuildColony(player)));
    return undefined;
  },
};

/**
 * Pay 5 M€ to place a town tile on Mars. The Epic rulebook says no more than the policy and "1 VP for each Spome town
 * tile" at the end, so (Claude's reading, 2026-12-16): any free land space, no city placement rules, placement bonuses
 * as usual, not a city; one step on the individual city track when individual tracks are on. A party action, so it
 * counts toward the 3 uses per generation.
 */
const POLICY_4: IPolicy = {
  id: 'Op04',
  description: 'Action: pay 5 M€ to place a town tile on Mars (1 VP) and advance your individual city track 1 step',
  canAct(player: IPlayer) {
    return canUsePartyAction(player) && player.canAfford(5) &&
      player.game.board.getAvailableSpacesOnLand(player, {cost: 5}).length > 0;
  },
  action(player: IPlayer) {
    logPartyAction(player, PartyName.SPOME);
    player.politicalAgendasActionUsedCount++;
    const game = player.game;
    game.defer(new SelectPaymentDeferred(player, 5, {title: TITLES.payForPartyAction(PartyName.SPOME)}))
      .andThen(() => game.defer(new PlaceTile(player, {tile: {tileType: TileType.TOWN}, on: 'land', title: 'Select space for a town tile'}))
        .andThen(() => {
          if (IndividualTracks.enabled(game)) {
            IndividualTracks.advance(player, 'cities', 1);
          }
        }));
    return undefined;
  },
};

export class GigaSpome extends Party implements IParty {
  readonly name = PartyName.SPOME;
  readonly bonuses = [BONUS_A, BONUS_B];
  readonly policies = [POLICY_1, POLICY_2, POLICY_3, POLICY_4];
}
