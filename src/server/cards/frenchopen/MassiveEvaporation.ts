import {IProjectCard} from '../IProjectCard';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';

export class MassiveEvaporation extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.AUTOMATED,
      name: CardName.MASSIVE_EVAPORATION,
      tags: [],
      cost: 12,
      requirements: {oceans: 8},

      behavior: {
        global: {temperature: 2},
        tr: 1,
      },

      metadata: {
        cardNumber: 'FO07',
        renderData: CardRenderer.builder((b) => {
          b.temperature(2).tr(1);
        }),
        description: 'Requires 8 ocean tiles. Raise the temperature 2 steps and your TR 1 step.',
      },
    });
  }
}
