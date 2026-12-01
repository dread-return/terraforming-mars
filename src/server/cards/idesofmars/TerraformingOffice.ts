import {IProjectCard} from '../IProjectCard';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {Tag} from '../../../common/cards/Tag';
import {CardRenderer} from '../render/CardRenderer';
import {PartyName} from '../../../common/turmoil/PartyName';
import {IPlayer} from '../../IPlayer';
import {IActionCard} from '../ICard';

/**
 * I30. "Once per generation, take an action out of turn." Online there is no out-of-turn play, so it works
 * like Mars Maths's action: take another two actions this turn.
 */
export class TerraformingOffice extends Card implements IProjectCard, IActionCard {
  constructor() {
    super({
      type: CardType.ACTIVE,
      name: CardName.TERRAFORMING_OFFICE,
      tags: [Tag.BUILDING],
      cost: 5,
      requirements: {party: PartyName.BUREAUCRATS},

      metadata: {
        cardNumber: 'I30',
        renderData: CardRenderer.builder((b) => {
          b.action('Take another two actions this turn.', (eb) => {
            eb.empty().startAction.colon().nbsp.arrow().arrow();
          });
        }),
        description: 'Requires that Bureaucrats are ruling or that you have 2 delegates there.',
      },
    });
  }

  public canAct(): boolean {
    return true;
  }

  public action(player: IPlayer) {
    // Same as Mars Maths: two more actions this turn.
    player.availableActionsThisRound += 2;
    player.game.log('${0} takes two more actions this turn', (b) => b.player(player));
    return undefined;
  }
}
