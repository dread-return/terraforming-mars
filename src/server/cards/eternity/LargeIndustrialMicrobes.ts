import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {CardType} from '../../../common/cards/CardType';
import {ActionCard} from '../ActionCard';
import {IProjectCard} from '../IProjectCard';
import {Tag} from '../../../common/cards/Tag';
import {CardResource} from '../../../common/CardResource';

export class LargeIndustrialMicrobes extends ActionCard implements IProjectCard {
  constructor() {
    super({
      type: CardType.ACTIVE,
      name: CardName.LARGE_INDUSTRIAL_MICROBES,
      tags: [Tag.MICROBE, Tag.BUILDING],
      cost: 21,
      resourceType: CardResource.MICROBE,
      victoryPoints: {resourcesHere: {}, per: 3},

      behavior: {
        production: {energy: 1, steel: 2},
      },

      action: {
        addResources: 1,
      },

      metadata: {
        cardNumber: 'E81',
        renderData: CardRenderer.builder((b) => {
          b.action('Add 1 microbe to this card.', (eb) => {
            eb.empty().startAction.resource(CardResource.MICROBE);
          }).br;
          b.production((pb) => pb.energy(1).steel(2)).br;
          b.vpText('1 VP per 3 microbes on this card.');
        }),
        description: 'Increase your energy production 1 step and your steel production 2 steps.',
      },
    });
  }
}
