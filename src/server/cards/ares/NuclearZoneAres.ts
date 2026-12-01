import {TileType} from '../../../common/TileType';
import {CardName} from '../../../common/cards/CardName';
import {NuclearZone} from '../base/NuclearZone';
import {CardRenderer} from '../render/CardRenderer';

export class NuclearZoneAres extends NuclearZone {
  /** Fork: built under the base card's name too, which is this card in every game (see AresEverywhere.ts). */
  constructor(name: CardName = CardName.NUCLEAR_ZONE_ARES) {
    super(
      name,
      11,
      {bonus: [], cost: 2},
      {
        cardNumber: 'A19',
        renderData: CardRenderer.builder((b) => {
          b.tile(TileType.NUCLEAR_ZONE, false, true).temperature(2);
        }),
        description: 'Place this tile. Players must pay an additional 2 M€ when they place a tile with their player marker on it ADJACENT to the Nuclear Zone. Raise temperature 2 steps.',
      });
  }
}
