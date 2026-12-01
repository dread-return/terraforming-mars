import {IProjectCard} from '../IProjectCard';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {Size} from '../../../common/cards/render/Size';

export class PlanningRestriction extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.ACTIVE,
      name: CardName.PLANNING_RESTRICTION,
      tags: [],
      cost: 3,

      metadata: {
        cardNumber: 'FO04',
        renderData: CardRenderer.builder((b) => {
          b.text('research phase:', {size: Size.SMALL}).br;
          b.effect('When you keep no cards in the research phase, gain 5 M€. When you keep more than 1, pay 5 M€ extra.', (eb) => {
            eb.cards(0).asterix().startEffect.megacredits(5).nbsp.text('>1', {size: Size.SMALL}).cards(1).colon().megacredits(-5);
          });
        }),
      },
    });
  }
}
