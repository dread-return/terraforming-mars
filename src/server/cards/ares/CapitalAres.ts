import {SpaceBonus} from '../../../common/boards/SpaceBonus';
import {CardName} from '../../../common/cards/CardName';
import {TileType} from '../../../common/TileType';
import {Capital} from '../base/Capital';
import {CardRenderer} from '../render/CardRenderer';
import {oceans} from '../render/DynamicVictoryPoints';

export class CapitalAres extends Capital {
  /** Fork: built under the base card's name too, which is this card in every game (see AresEverywhere.ts). */
  constructor(name: CardName = CardName.CAPITAL_ARES) {
    super(
      name,
      {bonus: [SpaceBonus.MEGACREDITS, SpaceBonus.MEGACREDITS]},
      {
        cardNumber: 'A05',
        description: {
          text: 'Requires 4 ocean tiles. Place this tile, which grants an ADJACENCY BONUS of 2 M€. Decrease your energy production 2 steps and increase your M€ production 5 steps.',
          align: 'left',
        },
        renderData: CardRenderer.builder((b) => {
          b.production((pb) => {
            pb.energy(-2).br;
            pb.plus().megacredits(5);
          }).nbsp.tile(TileType.CAPITAL, false, true).br;
          b.vpText('1 additional VP for each ocean tile adjacent to this city tile.');
        }),
        victoryPoints: oceans(1, 1),
      },
    );
  }
}
