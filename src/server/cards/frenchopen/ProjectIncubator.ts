import {IProjectCard} from '../IProjectCard';
import {Tag} from '../../../common/cards/Tag';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {IPlayer} from '../../IPlayer';
import {IActionCard} from '../ICard';
import {SelectCard} from '../../inputs/SelectCard';
import {inplaceRemove} from '../../../common/utils/utils';

export class ProjectIncubator extends Card implements IProjectCard, IActionCard {
  constructor() {
    super({
      type: CardType.ACTIVE,
      name: CardName.PROJECT_INCUBATOR,
      tags: [Tag.SCIENCE],
      cost: 12,

      behavior: {
        tr: 1,
      },

      metadata: {
        cardNumber: 'FO02',
        renderData: CardRenderer.builder((b) => {
          b.action('Reveal and discard a card from your hand, then draw a card that shares a tag (not galactic) with it.', (eb) => {
            eb.minus().cards(1).asterix().startAction.cards(1).asterix();
          }).br;
          b.tr(1);
        }),
        description: 'Raise your TR 1 step.',
      },
    });
  }

  /** The tags a drawn card may share with `card`. Wild and galactic tags don't match anything. */
  private static tagsOf(card: IProjectCard): Array<Tag> {
    return card.tags.filter((tag) => tag !== Tag.WILD && tag !== Tag.GALACTIC);
  }

  public canAct(player: IPlayer): boolean {
    return player.cardsInHand.some((card) => ProjectIncubator.tagsOf(card).length > 0);
  }

  public action(player: IPlayer) {
    const candidates = player.cardsInHand.filter((card) => ProjectIncubator.tagsOf(card).length > 0);
    return new SelectCard('Project Incubator: reveal and discard a card', 'Discard', candidates)
      .andThen(([card]) => {
        const tags = ProjectIncubator.tagsOf(card);
        inplaceRemove(player.cardsInHand, card);
        player.game.projectDeck.discard(card);
        player.game.log('${0} revealed and discarded ${1}', (b) => b.player(player).card(card));
        player.drawCard(1, {include: (c) => c.tags.some((t) => tags.includes(t))});
        return undefined;
      });
  }
}
