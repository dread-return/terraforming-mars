import {IProjectCard} from '../IProjectCard';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {IPlayer} from '../../IPlayer';
import {Resource} from '../../../common/Resource';
import {all} from '../Options';

export class ResidenceTax extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.EVENT,
      name: CardName.RESIDENCE_TAX,
      tags: [],
      cost: 3,

      behavior: {
        tr: -1,
      },

      metadata: {
        cardNumber: 'FO16',
        renderData: CardRenderer.builder((b) => {
          b.minus().megacredits(3, {all}).slash().city({all}).asterix().br;
          b.minus().tr(1);
        }),
        description: 'Each player (you too) loses 3 M€ per city tile they own, or as much as they have. Lose 1 TR.',
      },
    });
  }

  public override bespokePlay(player: IPlayer) {
    const game = player.game;
    for (const p of game.players) {
      const cities = game.board.getCities(p).length;
      const loss = Math.min(3 * cities, p.megaCredits);
      if (loss > 0) {
        p.stock.deduct(Resource.MEGACREDITS, loss, {log: true, from: {player}});
      }
    }
    return undefined;
  }
}
