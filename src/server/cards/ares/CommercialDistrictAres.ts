import {SpaceBonus} from '../../../common/boards/SpaceBonus';
import {CardName} from '../../../common/cards/CardName';
import {CommercialDistrict} from '../base/CommercialDistrict';
import {CardRenderer} from '../render/CardRenderer';
import {TileType} from '../../../common/TileType';
import {cities} from '../render/DynamicVictoryPoints';

export class CommercialDistrictAres extends CommercialDistrict {
  /** Fork: built under the base card's name too, which is this card in every game (see AresEverywhere.ts). */
  constructor(name: CardName = CardName.COMMERCIAL_DISTRICT_ARES) {
    super(
      name,
      {bonus: [SpaceBonus.MEGACREDITS, SpaceBonus.MEGACREDITS]},
      {
        cardNumber: 'A06',
        description: 'Place this tile which grants an ADJACENCY BONUS of 2 M€. Decrease your energy production 1 step and increase your M€ production 4 steps.',
        renderData: CardRenderer.builder((b) => {
          b.production((pb) => {
            pb.energy(-1);
            pb.plus().megacredits(4).br;
          }).nbsp.nbsp.tile(TileType.COMMERCIAL_DISTRICT, /* hasSymbol=*/false, /* isAres=*/true).br;
          b.vpText('1 VP per adjacent city tile.');
        }),
        victoryPoints: cities(1, 1, /* any= */true, /* asterisk=*/true),
      });
  }
}
