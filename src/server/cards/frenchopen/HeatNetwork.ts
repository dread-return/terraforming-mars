import {IProjectCard} from '../IProjectCard';
import {Tag} from '../../../common/cards/Tag';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {IPlayer} from '../../IPlayer';
import {Units} from '../../../common/Units';

export class HeatNetwork extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.AUTOMATED,
      name: CardName.HEAT_NETWORK,
      tags: [Tag.POWER, Tag.BUILDING],
      cost: 10,

      metadata: {
        cardNumber: 'FO09',
        renderData: CardRenderer.builder((b) => {
          b.production((pb) => pb.heat(2)).or().br;
          b.tag(Tag.POWER).tag(Tag.POWER).tag(Tag.POWER).colon().production((pb) => pb.heat(6));
        }),
        description: 'Increase your heat production 2 steps, or 6 steps if you have 3 power tags (including this).',
      },
    });
  }

  public productionBox(player: IPlayer): Units {
    return Units.of({heat: player.tags.count(Tag.POWER) >= 3 ? 6 : 2});
  }

  public override bespokePlay(player: IPlayer) {
    player.production.adjust(this.productionBox(player), {log: true});
    return undefined;
  }
}
