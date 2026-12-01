import {PreludeCard} from '../prelude/PreludeCard';
import {Tag} from '../../../common/cards/Tag';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {IPlayer} from '../../IPlayer';
import {OrOptions} from '../../inputs/OrOptions';
import {SelectOption} from '../../inputs/SelectOption';
import {SelectAmount} from '../../inputs/SelectAmount';
import {Resource} from '../../../common/Resource';
import {ChooseCards} from '../../deferredActions/ChooseCards';

export class CommercialProspecting extends PreludeCard {
  constructor() {
    super({
      name: CardName.COMMERCIAL_PROSPECTING,
      tags: [Tag.EARTH],

      behavior: {
        production: {megacredits: 1},
      },

      metadata: {
        cardNumber: 'FOP6',
        renderData: CardRenderer.builder((b) => {
          b.production((pb) => pb.megacredits(1)).br;
          b.megacredits(0, {text: 'X'}).asterix().colon().cards(1, {text: 'X'}).text('keep 3');
        }),
        description: 'Increase your M€ production 1 step. You may spend X M€ (at least 3) to draw X cards; keep 3 of them and discard the rest.',
      },
    });
  }

  public override bespokePlay(player: IPlayer) {
    player.defer(() => {
      const max = player.megaCredits;
      if (max < 3) {
        return undefined;
      }
      return new OrOptions(
        new SelectAmount('Commercial Prospecting: spend M€ to draw that many cards (keep 3)', 'Spend', 3, max)
          .andThen((amount) => {
            player.stock.deduct(Resource.MEGACREDITS, amount, {log: true});
            const cards = player.game.projectDeck.drawN(player.game, amount, 'top');
            player.game.defer(new ChooseCards(player, cards, {keepMax: Math.min(3, cards.length)}));
            return undefined;
          }),
        new SelectOption('Don\'t spend anything').andThen(() => undefined),
      ).setTitle('Commercial Prospecting');
    });
    return undefined;
  }
}
