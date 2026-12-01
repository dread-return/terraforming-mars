import {CorporationCard} from '../corporation/CorporationCard';
import {ICorporationCard} from '../corporation/ICorporationCard';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {Size} from '../../../common/cards/render/Size';
import {IPlayer} from '../../IPlayer';
import {SelectCard} from '../../inputs/SelectCard';
import {newCorporationCard} from '../../createCard';

export class Ludophiles extends CorporationCard implements ICorporationCard {
  constructor() {
    super({
      name: CardName.LUDOPHILES,
      tags: [],
      startingMegaCredits: 50,
      initialActionText: 'Copy a corporation an opponent discarded',

      metadata: {
        cardNumber: 'FOC5',
        description: 'You start with 50 M€.',
        renderData: CardRenderer.builder((b) => {
          b.br.br;
          b.megacredits(50);
          b.corpBox('effect', (ce) => {
            ce.vSpace(Size.MEDIUM);
            ce.effect('As your first action, copy the effects and action of a corporation an opponent discarded (not its starting M€, production, resources or first action).', (eb) => {
              eb.text('discarded corp', {size: Size.SMALL}).asterix().startEffect.text('copy');
            });
          });
        }),
      },
    });
  }

  /** Corporations opponents were dealt and didn't keep. In solo games, your own. */
  public static candidates(player: IPlayer): Array<ICorporationCard> {
    const others = player.game.isSoloMode() ? [player] : player.opponents;
    const result: Array<ICorporationCard> = [];
    for (const p of others) {
      for (const corp of p.dealtCorporationCards) {
        if (p.playedCards.has(corp.name) || player.playedCards.has(corp.name) || corp.name === CardName.LUDOPHILES) {
          continue;
        }
        if (result.some((c) => c.name === corp.name)) {
          continue;
        }
        result.push(corp);
      }
    }
    return result;
  }

  public override initialAction(player: IPlayer) {
    const candidates = Ludophiles.candidates(player);
    if (candidates.length === 0) {
      player.game.log('${0} found no discarded corporation to copy', (b) => b.player(player));
      return undefined;
    }
    return new SelectCard('Ludophiles: copy a discarded corporation', 'Copy', candidates).andThen(([corp]) => {
      const copy = newCorporationCard(corp.name);
      if (copy !== undefined) {
        // The copy joins your tableau for its effects and action only: none of its starting M€,
        // production, resources or first action.
        player.playedCards.push(copy);
        player.game.log('${0} copied ${1}', (b) => b.player(player).card(copy));
      }
      return undefined;
    });
  }
}
