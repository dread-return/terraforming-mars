import {PreludeCard} from '../prelude/PreludeCard';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';

export class Compromise extends PreludeCard {
  constructor() {
    super({
      name: CardName.COMPROMISE,
      tags: [],

      behavior: {
        tr: -2,
        production: {megacredits: 8},
      },

      metadata: {
        cardNumber: 'FOP1',
        renderData: CardRenderer.builder((b) => {
          b.minus().tr(2).nbsp.plus().production((pb) => pb.megacredits(8));
        }),
        description: 'Lose 2 TR. Increase your M€ production 8 steps.',
      },
    });
  }
}
