import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {PreludeCard} from '../prelude/PreludeCard';
import {Tag} from '../../../common/cards/Tag';

export class AcademicHoverInstitution extends PreludeCard {
  constructor() {
    super({
      name: CardName.ACADEMIC_HOVER_INSTITUTION,
      tags: [Tag.VENUS, Tag.SCIENCE],
      behavior: {
        global: {venus: 3},
      },
      metadata: {
        cardNumber: 'EP00',
        renderData: CardRenderer.builder((b) => {
          b.venus(3);
        }),
        description: 'Raise Venus 3 steps.',
      },
    });
  }
}
