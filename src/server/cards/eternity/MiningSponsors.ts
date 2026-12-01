import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {PreludeCard} from '../prelude/PreludeCard';
import {Tag} from '../../../common/cards/Tag';

export class MiningSponsors extends PreludeCard {
  constructor() {
    super({
      name: CardName.MINING_SPONSORS,
      tags: [Tag.EARTH, Tag.BUILDING],
      behavior: {
        stock: {megacredits: 8, steel: 3},
      },
      metadata: {
        cardNumber: 'EP39',
        renderData: CardRenderer.builder((b) => {
          b.megacredits(8).steel(3);
        }),
        description: 'Gain 8 M\u20ac and 3 steel.',
      },
    });
  }
}
