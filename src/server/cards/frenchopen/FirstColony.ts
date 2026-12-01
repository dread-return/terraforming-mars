import {PreludeCard} from '../prelude/PreludeCard';
import {Tag} from '../../../common/cards/Tag';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';

export class FirstColony extends PreludeCard {
  constructor() {
    super({
      name: CardName.FIRST_COLONY,
      tags: [Tag.SPACE],

      behavior: {
        colonies: {buildColony: {}, addTradeFleet: 1},
      },

      metadata: {
        cardNumber: 'FOP4',
        renderData: CardRenderer.builder((b) => {
          b.colonies(1).nbsp.tradeFleet();
        }),
        description: 'Place a colony. Gain a trade fleet.',
      },
    });
  }
}
