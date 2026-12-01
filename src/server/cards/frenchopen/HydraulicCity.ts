import {IProjectCard} from '../IProjectCard';
import {Tag} from '../../../common/cards/Tag';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {TileType} from '../../../common/TileType';
import {IPlayer} from '../../IPlayer';
import {all} from '../Options';

export class HydraulicCity extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.AUTOMATED,
      name: CardName.HYDRAULIC_CITY,
      tags: [Tag.CITY, Tag.BUILDING],
      cost: 34,
      requirements: {oceans: 5},

      behavior: {
        production: {energy: -1},
        tile: {
          type: TileType.OCEAN_CITY,
          on: 'upgradeable-ocean',
          title: 'Select an ocean tile for Hydraulic City',
        },
        tr: 2,
      },

      metadata: {
        cardNumber: 'FO06',
        renderData: CardRenderer.builder((b) => {
          b.production((pb) => pb.minus().energy(1)).nbsp.tile(TileType.OCEAN_CITY, false, true).tr(2).br;
          b.cards(1).slash().oceans(2, {all}).asterix();
        }),
        description: 'Requires 5 ocean tiles. Decrease your energy production 1 step. Place this city tile on top of an ocean tile, ignoring the usual placement rules for cities; it still counts as an ocean. Raise your TR 2 steps. Draw 1 card for every 2 ocean tiles in play.',
      },
    });
  }

  public override bespokePlay(player: IPlayer) {
    const count = Math.floor(player.game.board.getOceanSpaces().length / 2);
    if (count > 0) {
      player.drawCard(count);
    }
    return undefined;
  }
}
