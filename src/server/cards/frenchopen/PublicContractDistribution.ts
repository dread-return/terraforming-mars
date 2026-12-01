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
import {IProjectCard} from '../IProjectCard';
import {OrOptions} from '../../inputs/OrOptions';
import {SelectOption} from '../../inputs/SelectOption';
import {Resource} from '../../../common/Resource';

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
          b.text('reveal 5').cards(1).asterix().nbsp.tr(1).br;
          b.cards(1, {all}).asterix().colon().megacredits(2).arrow().megacredits(2).asterix();
        }),
        description: 'Reveal 5 cards from the deck and take one. Then each other player in turn order may pay you 2 M€ to take one. Discard the rest. Raise your TR 1 step.',
      },
    });
  }

  /** What each other player pays the card's player for a card. */
  public static readonly PRICE = 2;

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
      const take = (card: IProjectCard) => {
        inplaceRemove(remaining, card);
        picker.cardsInHand.push(card);
      };
      if (picker === player) {
        game.defer(new SimpleDeferredAction(picker, () =>
          new SelectCard('Public Contract Distribution: take a card', 'Take', [...remaining])
            .andThen(([card]) => {
              take(card);
              game.log('${0} took a card', (b) => b.player(picker));
              pick(index + 1);
              return undefined;
            })));
        return;
      }
      // Each other player may buy one of the cards left, paying the card's player 2 M€.
      if (picker.megaCredits < PublicContractDistribution.PRICE) {
        pick(index + 1);
        return;
      }
      game.defer(new SimpleDeferredAction(picker, () =>
        new OrOptions(
          new SelectCard(`Pay ${player.name} 2 M€ to take a card`, 'Take', [...remaining])
            .andThen(([card]) => {
              take(card);
              picker.stock.deduct(Resource.MEGACREDITS, PublicContractDistribution.PRICE, {log: true, from: {player}});
              player.stock.add(Resource.MEGACREDITS, PublicContractDistribution.PRICE, {log: true, from: {player: picker}});
              game.log('${0} paid ${1} to take a card', (b) => b.player(picker).player(player));
              pick(index + 1);
              return undefined;
            }),
          new SelectOption('Don\'t take a card').andThen(() => {
            pick(index + 1);
            return undefined;
          }),
        ).setTitle('Public Contract Distribution')), Priority.OPPONENT_TRIGGER);
    };
    pick(0);
    return undefined;
  }
}
