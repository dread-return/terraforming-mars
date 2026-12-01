import {CardName} from '../../../common/cards/CardName';
import {CardType} from '../../../common/cards/CardType';
import {CardRenderer} from '../render/CardRenderer';
import {Card} from '../Card';
import {IProjectCard} from '../IProjectCard';

export class UndergroundDetonators extends Card implements IProjectCard {
  constructor() {
    super({
      name: CardName.UNDERGROUND_DETONATORS,
      type: CardType.EVENT,
      cost: 9,

      behavior: {
        stock: {steel: 1, titanium: 1},
        moon: {miningRate: 1},
      },

      metadata: {
        description: 'Raise the mining rate 1 step. Gain 1 steel and 1 titanium.',
        cardNumber: 'M34',
        renderData: CardRenderer.builder((b) => {
          b.steel(1).titanium(1);
          b.br;
          b.moonMiningRate();
        }),
      },
    });
  }
}
