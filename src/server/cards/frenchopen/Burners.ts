import {IProjectCard} from '../IProjectCard';
import {Tag} from '../../../common/cards/Tag';
import {ActionCard} from '../ActionCard';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';

export class Burners extends ActionCard implements IProjectCard {
  constructor() {
    super({
      type: CardType.ACTIVE,
      name: CardName.BURNERS,
      tags: [Tag.PLANT],
      cost: 14,

      behavior: {
        production: {heat: 2},
      },

      action: {
        spend: {plants: 1},
        stock: {heat: 4},
      },

      metadata: {
        cardNumber: 'FO01',
        renderData: CardRenderer.builder((b) => {
          b.action('Spend 1 plant to gain 4 heat.', (eb) => {
            eb.plants(1).startAction.heat(4);
          }).br;
          b.production((pb) => pb.heat(2));
        }),
        description: 'Increase your heat production 2 steps.',
      },
    });
  }
}
