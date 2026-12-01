import {PreludeCard} from '../prelude/PreludeCard';
import {Tag} from '../../../common/cards/Tag';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';

export class IndustrialGenerators extends PreludeCard {
  constructor() {
    super({
      name: CardName.INDUSTRIAL_GENERATORS,
      tags: [Tag.POWER],

      behavior: {
        production: {energy: 2},
        drawCard: {count: 2, tag: Tag.BUILDING},
      },

      metadata: {
        cardNumber: 'FOP3',
        renderData: CardRenderer.builder((b) => {
          b.production((pb) => pb.energy(2)).nbsp.cards(2, {secondaryTag: Tag.BUILDING});
        }),
        description: 'Increase your energy production 2 steps. Reveal cards from the deck until you reveal 2 cards with a building tag. Take them and discard the rest.',
      },
    });
  }
}
