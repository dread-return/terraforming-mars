import {PreludeCard} from '../prelude/PreludeCard';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {IPlayer} from '../../IPlayer';
import {SelectCard} from '../../inputs/SelectCard';
import {inplaceRemove} from '../../../common/utils/utils';

export class SecondChance extends PreludeCard {
  constructor() {
    super({
      name: CardName.SECOND_CHANCE,
      tags: [],

      behavior: {
        production: {megacredits: 3},
      },

      metadata: {
        cardNumber: 'FOP7',
        renderData: CardRenderer.builder((b) => {
          b.minus().cards(1, {text: 'X'}).nbsp.plus().cards(1, {text: 'X'}).nbsp.production((pb) => pb.megacredits(3));
        }),
        description: 'Discard any number of cards from your hand, then draw that many cards. Increase your M€ production 3 steps.',
      },
    });
  }

  public override bespokePlay(player: IPlayer) {
    player.defer(() => {
      if (player.cardsInHand.length === 0) {
        return undefined;
      }
      return new SelectCard('Second Chance: discard any number of cards, then draw as many', 'Discard', [...player.cardsInHand], {min: 0, max: player.cardsInHand.length})
        .andThen((cards) => {
          for (const card of cards) {
            inplaceRemove(player.cardsInHand, card);
          }
          if (cards.length > 0) {
            player.game.projectDeck.discard(...cards);
            player.game.log('${0} discarded ${1} card(s)', (b) => b.player(player).number(cards.length));
            player.drawCard(cards.length);
          }
          return undefined;
        });
    });
    return undefined;
  }
}
