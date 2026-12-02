import {IPlayer} from '../../../IPlayer';
import {CardName} from '../../../../common/cards/CardName';
import {CardRenderer} from '../../render/CardRenderer';
import {StandardProjectCard} from '../../StandardProjectCard';
import {Radiation} from '../../../boards/Radiation';
import {CardResource} from '../../../../common/CardResource';

/** The Legacy of Mars (Medea, Proxima): raise radiation protection. Only on boards with a radiation track. */
export class RadiationProtectionStandardProject extends StandardProjectCard {
  constructor() {
    super({
      name: CardName.RADIATION_PROTECTION_STANDARD_PROJECT,
      cost: 16,
      metadata: {
        cardNumber: 'SP-L1',
        renderData: CardRenderer.builder((b) =>
          b.standardProject('Spend 16 M€ to raise radiation protection 1 step.', (eb) => {
            eb.megacredits(16).startAction.resource(CardResource.RADIATION);
          }),
        ),
      },
    });
  }

  protected override bespokeCanAct(player: IPlayer): boolean {
    return Radiation.inPlay(player.game) && !Radiation.isMaxed(player.game);
  }

  actionEssence(player: IPlayer): void {
    Radiation.increase(player, 1);
  }
}
