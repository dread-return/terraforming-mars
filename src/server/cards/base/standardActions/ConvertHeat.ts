import {StandardActionCard} from '../../StandardActionCard';
import {CardName} from '../../../../common/cards/CardName';
import {CardRenderer} from '../../render/CardRenderer';
import {IPlayer} from '../../../IPlayer';
import {FrenchOpen} from '../../frenchopen/FrenchOpen';
import {Units} from '../../../../common/Units';
import {Glaciers} from '../../../boards/Glaciers';


export class ConvertHeat extends StandardActionCard {
  constructor() {
    super({
      name: CardName.CONVERT_HEAT,
      metadata: {
        cardNumber: 'SA2',
        renderData: CardRenderer.builder((b) =>
          b.standardProject('Spend 8 heat to raise temperature 1 step.', (eb) => {
            eb.heat(8).startAction.temperature(1);
          }),
        ),
      },
    });
  }

  public canAct(player: IPlayer): boolean {
    // Legacy of Mars: at the maximum, raising the temperature still melts glaciers.
    if (player.game.getTemperature() === player.game.max.temperature && !Glaciers.canStillMelt(player.game)) {
      this.addWarning('maxtemp');
    }

    // Strictly speaking, this conditional is not necessary, because canAfford manages reserveUnits.
    // French Open: Baths of Olympus lowers the cost to 6 heat.
    const heat = FrenchOpen.heatForTemperature(player);
    if (player.availableHeat() < heat) {
      return false;
    }

    return player.canAfford({
      cost: 0,
      tr: {temperature: 1},
      reserveUnits: Units.of({heat}),
    });
  }

  public action(player: IPlayer) {
    return player.spendHeat(FrenchOpen.heatForTemperature(player), () => {
      this.actionUsed(player);
      player.game.increaseTemperature(player, 1);
      return undefined;
    });
  }
}
