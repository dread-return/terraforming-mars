import {IPlayer} from '../../../IPlayer';
import {CardName} from '../../../../common/cards/CardName';
import {CardRenderer} from '../../render/CardRenderer';
import {StandardProjectCard} from '../../StandardProjectCard';
import {Resource} from '../../../../common/Resource';
import {BoardName} from '../../../../common/boards/BoardName';

export class PowerPlantStandardProject extends StandardProjectCard {
  constructor() {
    super({
      name: CardName.POWER_PLANT_STANDARD_PROJECT,
      cost: 11,
      metadata: {
        cardNumber: 'SP7',
        renderData: CardRenderer.builder((b) =>
          b.standardProject('Spend 11 M€ to increase your energy production 1 step.', (eb) => {
            eb.megacredits(11).startAction.production((pb) => {
              pb.energy(1);
            });
          }),
        ),
      },
    });
  }

  // The Legacy of Mars (Proxima) prints it at 10 M€.
  protected override discount(player: IPlayer): number {
    return player.game.gameOptions.boardName === BoardName.LEGACY_PROXIMA ? 1 : 0;
  }

  actionEssence(player: IPlayer): void {
    player.production.add(Resource.ENERGY, 1);
  }
}
