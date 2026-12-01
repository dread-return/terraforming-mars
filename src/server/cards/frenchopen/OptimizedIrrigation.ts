import {IProjectCard} from '../IProjectCard';
import {Tag} from '../../../common/cards/Tag';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {IPlayer} from '../../IPlayer';
import {Resource} from '../../../common/Resource';
import {Board} from '../../boards/Board';

export class OptimizedIrrigation extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.AUTOMATED,
      name: CardName.OPTIMIZED_IRRIGATION,
      tags: [Tag.PLANT],
      cost: 16,
      requirements: {temperature: -10},

      metadata: {
        cardNumber: 'FO08',
        renderData: CardRenderer.builder((b) => {
          b.production((pb) => pb.megacredits(1)).slash().greenery({any: true}).asterix();
        }),
        description: 'Requires -10 °C or warmer. Increase your M€ production 1 step per greenery tile in play (any player\'s) next to at least one ocean tile.',
      },
    });
  }

  public static count(player: IPlayer): number {
    const board = player.game.board;
    return board.getGreeneries().filter((space) => board.getAdjacentSpaces(space).some(Board.isOceanSpace)).length;
  }

  public override bespokePlay(player: IPlayer) {
    player.production.add(Resource.MEGACREDITS, OptimizedIrrigation.count(player), {log: true});
    return undefined;
  }
}
