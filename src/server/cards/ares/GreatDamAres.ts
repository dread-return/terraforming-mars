import {CardName} from '../../../common/cards/CardName';
import {TileType} from '../../../common/TileType';
import {CardRenderer} from '../render/CardRenderer';
import {GreatDamPromo} from '../promo/GreatDamPromo';
import {SpaceBonus} from '../../../common/boards/SpaceBonus';

export class GreatDamAres extends GreatDamPromo {
  /** Fork: built under the base card's name too, which is this card in every game (see AresEverywhere.ts). */
  constructor(name: CardName = CardName.GREAT_DAM_ARES) {
    super(
      name,
      {bonus: [SpaceBonus.ENERGY, SpaceBonus.ENERGY]},
      {
        cardNumber: 'A25',
        renderData: CardRenderer.builder((b) => {
          b.production((pb) => pb.energy(2)).tile(TileType.GREAT_DAM, false, true).asterix();
        }),
        description: 'Requires 4 ocean tiles. Place this tile ADJACENT TO an ocean tile. The tile grants an ADJACENCY BONUS of 2 Energy. Increase your energy production 2 steps.',
      },
    );
  }
}

