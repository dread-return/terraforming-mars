import {IProjectCard} from '../IProjectCard';
import {ActionCard} from '../ActionCard';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {Tag} from '../../../common/cards/Tag';
import {CardRenderer} from '../render/CardRenderer';

export class IoThermalization extends ActionCard implements IProjectCard {
  constructor() {
    super({
      type: CardType.ACTIVE,
      name: CardName.IO_THERMALIZATION,
      tags: [Tag.JOVIAN, Tag.SPACE],
      cost: 25,
      victoryPoints: 2,

      action: {
        or: {
          behaviors: [
            {
              title: 'Spend 1 titanium to increase your heat production 1 step',
              spend: {titanium: 1},
              production: {heat: 1},
            },
            {
              title: 'Decrease your heat production 3 steps to raise the temperature 1 step',
              production: {heat: -3},
              global: {temperature: 1},
            },
          ],
        },
      },

      metadata: {
        cardNumber: 'B31',
        renderData: CardRenderer.builder((b) => {
          b.action('Spend 1 titanium to increase your heat production 1 step.', (eb) => {
            eb.titanium(1).startAction.production((pb) => pb.heat(1));
          }).br;
          b.or().br;
          b.action('Decrease your heat production 3 steps to raise the temperature 1 step.', (eb) => {
            eb.production((pb) => pb.heat(3)).startAction.temperature(1);
          });
        }),
      },
    });
  }
}
