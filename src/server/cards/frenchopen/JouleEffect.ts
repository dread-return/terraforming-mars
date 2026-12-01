import {IProjectCard} from '../IProjectCard';
import {Tag} from '../../../common/cards/Tag';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {IPlayer} from '../../IPlayer';
import {Resource} from '../../../common/Resource';

export class JouleEffect extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.EVENT,
      name: CardName.JOULE_EFFECT,
      tags: [Tag.POWER],
      cost: 10,

      metadata: {
        cardNumber: 'FO12',
        renderData: CardRenderer.builder((b) => {
          b.heat(1).slash().production((pb) => pb.energy(1)).plus().production((pb) => pb.heat(1));
        }),
        description: 'Gain 1 heat per step of your energy production and heat production combined.',
      },
    });
  }

  public override bespokePlay(player: IPlayer) {
    const heat = player.production.energy + player.production.heat;
    player.stock.add(Resource.HEAT, heat, {log: true});
    return undefined;
  }
}
