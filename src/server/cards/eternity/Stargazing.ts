import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {CardType} from '../../../common/cards/CardType';
import {PreludeCard} from '../prelude/PreludeCard';
import {Tag} from '../../../common/cards/Tag';
import {digit} from '../Options';

export class Stargazing extends PreludeCard {
  constructor() {
    super({
      name: CardName.STARGAZING,
      tags: [Tag.MARS, Tag.SPACE],
      behavior: {
        stock: {titanium: 5},
        drawCard: {count: 1, tag: Tag.SPACE, type: CardType.EVENT},
      },
      metadata: {
        cardNumber: 'EP54',
        renderData: CardRenderer.builder((b) => {
          b.titanium(5, {digit}).cards(1, {secondaryTag: Tag.SPACE}).asterix();
        }),
        description: 'Gain 5 titanium. Reveal cards until you reveal a space event; take it and discard the rest.',
      },
    });
  }
}
