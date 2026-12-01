import {CardName} from '../../../common/cards/CardName';
import {SpaceBonus} from '../../../common/boards/SpaceBonus';
import {TileType} from '../../../common/TileType';
import {CardRenderer} from '../render/CardRenderer';
import {all, digit} from '../Options';
import {DeimosDownPromo} from '../promo/DeimosDownPromo';

/**
 * Fork: Deimos Down is the Ares version in every game (Leo, 2026-12-01): it places the
 * Deimos Down tile away from cities, with an adjacency bonus of 1 asteroid and 1 steel.
 * The base, promo and Ares versions used to be three cards; the promo and Ares ones are retired.
 */
export class DeimosDown extends DeimosDownPromo {
  constructor() {
    super(
      CardName.DEIMOS_DOWN,
      {bonus: [SpaceBonus.ASTEROID, SpaceBonus.STEEL]},
      {
        cardNumber: '039',
        renderData: CardRenderer.builder((b) => {
          b.temperature(3).nbsp.tile(TileType.DEIMOS_DOWN, false, true).asterix().br;
          b.steel(4, {digit}).nbsp.plants(-6, {all});
        }),
        description: 'Place this tile ADJACENT TO no city tile. It provides adjacency bonus of 1 asteroid and 1 steel. Raise temperature 3 steps and gain 4 steel. Remove up to 6 plants from any player.',
      });
  }
}
