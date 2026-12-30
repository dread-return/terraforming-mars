import {Size} from '../../../common/cards/render/Size';
import {IProjectCard} from '../IProjectCard';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {Tag} from '../../../common/cards/Tag';
import {CardRenderer} from '../render/CardRenderer';
import {IPlayer} from '../../IPlayer';
import {CardDiscount} from '@/common/cards/Types';

export class InvestmentInResearch extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.EVENT,
      name: CardName.INVESTMENT_IN_RESEARCH,
      tags: [Tag.SCIENCE],
      cost: 8,

      metadata: {
        cardNumber: 'FO13',
        renderData: CardRenderer.builder((b) => {
          b.text('this generation:', {size: Size.SMALL}).br;
          b.cards(1).colon().megacredits(-2);
        }),
        description: 'For the rest of this generation, the cards you play cost 2 M€ less.',
      },
    });
  }

  public generationUsed: number | undefined = undefined;

  public override bespokePlay(player: IPlayer) {
    this.generationUsed = player.game.generation;
    return undefined;
  }

  public override discountsInEffect(player: IPlayer): ReadonlyArray<CardDiscount> {
    return this.generationUsed === player.game.generation ? [{amount: 2}] : [];
  }
}
