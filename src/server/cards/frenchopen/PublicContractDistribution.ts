import {IProjectCard} from '../IProjectCard';
import {Tag} from '../../../common/cards/Tag';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {IPlayer} from '../../IPlayer';
import {SelectCard} from '../../inputs/SelectCard';
import {SimpleDeferredAction} from '../../deferredActions/DeferredAction';
import {Priority} from '../../deferredActions/Priority';
import {LogHelper} from '../../LogHelper';
import {inplaceRemove} from '../../../common/utils/utils';
import {all} from '../Options';

export class PublicContractDistribution extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.EVENT,
      name: CardName.PUBLIC_CONTRACT_DISTRIBUTION,
      tags: [Tag.EARTH],
      cost: 5,

      behavior: {
        tr: 1,
      },

      metadata: {
        cardNumber: 'FO11',
        renderData: CardRenderer.builder((b) => {
          b.text('reveal 5').cards(1).asterix().nbsp.cards(1).cards(1, {all}).asterix().br;
          b.tr(1);
        }),
        description: 'Reveal 5 cards from the deck. Take one, then each other player in turn order takes one. Discard the rest. Raise your TR 1 step.',
      },
    });
  }

  /** The order of picking: the player first, then the others in turn order. */
  public static pickOrder(player: IPlayer): Array<IPlayer> {
    const order = [...player.game.playersInGenerationOrder];
    const index = order.indexOf(player);
    return [...order.slice(index), ...order.slice(0, index)];
  }

  public override bespokePlay(player: IPlayer) {
    const game = player.game;
    const cards = game.projectDeck.drawN(game, 5, 'top');
    if (cards.length === 0) {
      return undefined;
    }
    LogHelper.logRevealedCards(player, cards);
    const remaining = [...cards];
    const order = PublicContractDistribution.pickOrder(player);

    const pick = (index: number) => {
      if (remaining.length === 0 || index >= order.length) {
        if (remaining.length > 0) {
          game.projectDeck.discard(...remaining);
        }
        return;
      }
      const picker = order[index];
      game.defer(new SimpleDeferredAction(picker, () =>
        new SelectCard('Public Contract Distribution: take a card', 'Take', [...remaining])
          .andThen(([card]) => {
            inplaceRemove(remaining, card);
            picker.cardsInHand.push(card);
            game.log('${0} took ${1}', (b) => b.player(picker).card(card));
            pick(index + 1);
            return undefined;
          })), picker === player ? Priority.DEFAULT : Priority.OPPONENT_TRIGGER);
    };
    pick(0);
    return undefined;
  }
}
