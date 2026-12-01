import {CardName} from '../../../common/cards/CardName';
import {SpaceBonus} from '../../../common/boards/SpaceBonus';
import {TileType} from '../../../common/TileType';
import {CardRenderer} from '../render/CardRenderer';
import {digit} from '../Options';
import {MagneticFieldGeneratorsPromo} from '../promo/MagneticFieldGeneratorsPromo';

export class MagneticFieldGeneratorsAres extends MagneticFieldGeneratorsPromo {
  /** Fork: built under the base card's name too, which is this card in every game (see AresEverywhere.ts). */
  constructor(name: CardName = CardName.MAGNETIC_FIELD_GENERATORS_ARES) {
    super(
      name,
      {bonus: [SpaceBonus.PLANT, SpaceBonus.MICROBE]},
      {
        cardNumber: 'Axx',
        renderData: CardRenderer.builder((b) => {
          b.production((pb) => {
            pb.energy(-4, {digit}).nbsp;
            pb.plus().plants(2);
          }).br;
          b.tr(3, {digit});
          b.tile(TileType.MAGNETIC_FIELD_GENERATORS, false, true).asterix().br;
        }),
        description: 'Place this tile, which provides an ADJACENCY BONUS of 1 plant and 1 microbe. Raise your TR 3 steps. Decrease your energy production 4 steps and increase your plant production 2 steps.',
      });
  }
}
