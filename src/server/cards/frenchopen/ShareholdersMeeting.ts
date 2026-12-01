import {IProjectCard} from '../IProjectCard';
import {Tag} from '../../../common/cards/Tag';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {IPlayer} from '../../IPlayer';
import {Resource} from '../../../common/Resource';
import {all} from '../Options';

export class ShareholdersMeeting extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.AUTOMATED,
      name: CardName.SHAREHOLDERS_MEETING,
      tags: [Tag.EARTH],
      cost: 13,

      metadata: {
        cardNumber: 'FO10',
        renderData: CardRenderer.builder((b) => {
          b.megacredits(1).slash().cards(1, {all}).asterix();
        }),
        description: 'Gain 1 M€ per card in each player\'s hand (including yours).',
      },
    });
  }

  public override bespokePlay(player: IPlayer) {
    const total = player.game.players.reduce((sum, p) => sum + p.cardsInHand.length, 0);
    player.stock.add(Resource.MEGACREDITS, total, {log: true});
    return undefined;
  }
}
