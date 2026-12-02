import {StandardActionCard} from '../../StandardActionCard';
import {CardName} from '../../../../common/cards/CardName';
import {CardRenderer} from '../../render/CardRenderer';
import {IPlayer} from '../../../IPlayer';
import {Resource} from '../../../../common/Resource';

/** How much heat Twilight farming takes, and how many plants it gives. */
export const TWILIGHT_FARMING_HEAT = 4;
export const TWILIGHT_FARMING_PLANTS = 2;

/**
 * The Legacy of Mars (Proxima): with no temperature track, heat goes into farming the Twilight Zone.
 * It takes the place of converting heat into temperature, so it's a standard action here rather than
 * a standard project (no standard project effects trigger on it).
 */
export class TwilightFarming extends StandardActionCard {
  constructor() {
    super({
      name: CardName.TWILIGHT_FARMING,
      metadata: {
        cardNumber: 'SA-L1',
        renderData: CardRenderer.builder((b) =>
          b.standardProject('Spend 4 heat to gain 2 plants.', (eb) => {
            eb.heat(TWILIGHT_FARMING_HEAT).startAction.plants(TWILIGHT_FARMING_PLANTS);
          }),
        ),
      },
    });
  }

  public canAct(player: IPlayer): boolean {
    return player.availableHeat() >= TWILIGHT_FARMING_HEAT;
  }

  public action(player: IPlayer) {
    return player.spendHeat(TWILIGHT_FARMING_HEAT, () => {
      this.actionUsed(player);
      player.stock.add(Resource.PLANTS, TWILIGHT_FARMING_PLANTS, {log: true});
      return undefined;
    });
  }
}
