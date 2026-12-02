import {IPlayer} from '../../../IPlayer';
import {CardName} from '../../../../common/cards/CardName';
import {CardRenderer} from '../../render/CardRenderer';
import {StandardProjectCard} from '../../StandardProjectCard';
import {Resource} from '../../../../common/Resource';

/** The Legacy of Mars (Medea): drill a mohole for heat. Only on Medea. */
export class MoholeStandardProject extends StandardProjectCard {
  constructor() {
    super({
      name: CardName.MOHOLE_STANDARD_PROJECT,
      cost: 5,
      metadata: {
        cardNumber: 'SP-L3',
        renderData: CardRenderer.builder((b) =>
          b.standardProject('Spend 5 M€ to gain 3 heat.', (eb) => {
            eb.megacredits(5).startAction.heat(3);
          }),
        ),
      },
    });
  }

  actionEssence(player: IPlayer): void {
    player.stock.add(Resource.HEAT, 3, {log: true});
  }
}
