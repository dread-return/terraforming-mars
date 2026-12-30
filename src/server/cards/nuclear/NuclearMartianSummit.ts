import {Size} from '../../../common/cards/render/Size';
import {IProjectCard} from '../IProjectCard';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {Tag} from '../../../common/cards/Tag';
import {CardRenderer} from '../render/CardRenderer';
import {IPlayer} from '../../IPlayer';
import {CardDiscount} from '@/common/cards/Types';

export class NuclearMartianSummit extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.EVENT,
      name: CardName.NUCLEAR_MARTIAN_SUMMIT,
      tags: [Tag.MARS, Tag.RADIOACTIVE],
      cost: 1,

      metadata: {
        cardNumber: 'N62',
        renderData: CardRenderer.builder((b) => {
          b.text('this generation:', {size: Size.SMALL}).br;
          b.cards(1).colon().megacredits(-1).nbsp.cards(1, {secondaryTag: Tag.EVENT}).colon().megacredits(-2);
        }),
        description: 'This generation, cards you play cost 1 M€ less, and event cards cost 2 M€ less on top of that (3 M€ less in all).',
      },
    });
  }

  public generationUsed: number | undefined = undefined;

  public override bespokePlay(player: IPlayer) {
    this.generationUsed = player.game.generation;
    return undefined;
  }

  public override getCardDiscount(player: IPlayer, card: IProjectCard) {
    if (this.generationUsed !== player.game.generation) {
      return 0;
    }
    // Additive: 1 M€ off every card, plus 2 M€ more off events (3 M€ in all).
    return card.type === CardType.EVENT ? 3 : 1;
  }

  public override discountsInEffect(player: IPlayer): ReadonlyArray<CardDiscount> {
    return this.generationUsed === player.game.generation ? [{amount: 1}, {tag: Tag.EVENT, amount: 2}] : [];
  }
}
