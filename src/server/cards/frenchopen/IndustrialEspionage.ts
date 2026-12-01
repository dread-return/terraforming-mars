import {PreludeCard} from '../prelude/PreludeCard';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {IPlayer} from '../../IPlayer';
import {IPreludeCard} from '../prelude/IPreludeCard';
import {PreludesExpansion} from '../../preludes/PreludesExpansion';
import {OrOptions} from '../../inputs/OrOptions';
import {SelectOption} from '../../inputs/SelectOption';
import {inplaceRemove} from '../../../common/utils/utils';

export class IndustrialEspionage extends PreludeCard {
  constructor() {
    super({
      name: CardName.INDUSTRIAL_ESPIONAGE,
      tags: [],

      metadata: {
        cardNumber: 'FOP2',
        renderData: CardRenderer.builder((b) => {
          b.prelude().asterix().text('discarded');
        }),
        description: 'You may play a prelude card that another player discarded at the start of the game.',
      },
    });
  }

  /** Preludes other players were dealt and didn't keep, still in the prelude discard pile. */
  public static candidates(player: IPlayer): Array<IPreludeCard> {
    const discardPile = player.game.preludeDeck.discardPile;
    const result: Array<IPreludeCard> = [];
    for (const opponent of player.opponents) {
      for (const card of opponent.dealtPreludeCards) {
        const kept = opponent.preludeCardsInHand.some((c) => c.name === card.name) || opponent.playedCards.has(card.name);
        const inPile = discardPile.find((c) => c.name === card.name);
        if (!kept && inPile !== undefined && card.name !== CardName.INDUSTRIAL_ESPIONAGE) {
          result.push(inPile);
        }
      }
    }
    return result;
  }

  public override bespokePlay(player: IPlayer) {
    player.defer(() => {
      const cards = IndustrialEspionage.candidates(player);
      if (cards.length === 0) {
        player.game.log('${0} found no discarded preludes to play', (b) => b.player(player));
        return undefined;
      }
      const take = (card: IPreludeCard) => inplaceRemove(player.game.preludeDeck.discardPile, card);
      const select = PreludesExpansion.selectPreludeToPlay(player, cards);
      const play = select.cb;
      select.cb = (selected) => {
        take(selected[0]);
        return play(selected);
      };
      return new OrOptions(
        select,
        new SelectOption('Don\'t play a prelude').andThen(() => undefined),
      ).setTitle('Industrial Espionage: play a prelude another player discarded');
    });
    return undefined;
  }
}
