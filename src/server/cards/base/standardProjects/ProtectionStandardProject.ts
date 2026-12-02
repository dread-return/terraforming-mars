import {IPlayer} from '../../../IPlayer';
import {CardName} from '../../../../common/cards/CardName';
import {CardRenderer} from '../../render/CardRenderer';
import {StandardProjectCard} from '../../StandardProjectCard';
import {Resource} from '../../../../common/Resource';
import {SelectSpace} from '../../../inputs/SelectSpace';
import {Space} from '../../../boards/Space';
import {LegacyProximaBoard} from '../../../boards/LegacyProximaBoard';
import {PROXIMA_PROTECTION_COST} from '../../../../common/boards/proxima';

/**
 * The Legacy of Mars (Proxima): spend 5 M€ and 1 energy to reserve 1 area outside the Twilight Zone.
 * It works like Land Claim: only you can build there. In the Furnace Zone you must reserve a space
 * before you can build on it. Only on Proxima.
 */
export class ProtectionStandardProject extends StandardProjectCard {
  constructor() {
    super({
      name: CardName.PROTECTION_STANDARD_PROJECT,
      cost: PROXIMA_PROTECTION_COST,
      metadata: {
        cardNumber: 'SP-L4',
        renderData: CardRenderer.builder((b) =>
          b.standardProject('Spend 5 M€ and 1 energy to reserve 1 area outside the Twilight Zone.', (eb) => {
            eb.megacredits(5).energy(1).startAction.text('reserve 1 area').asterix();
          }),
        ),
      },
    });
  }

  private spaces(player: IPlayer): ReadonlyArray<Space> {
    const board = player.game.board;
    return board instanceof LegacyProximaBoard ? board.getProtectableSpaces() : [];
  }

  protected override bespokeCanAct(player: IPlayer): boolean {
    return player.energy >= 1 && this.spaces(player).length > 0;
  }

  actionEssence(player: IPlayer): void {
    player.stock.deduct(Resource.ENERGY, 1, {log: true});
    player.defer(new SelectSpace('Select an area to reserve', this.spaces(player))
      .andThen((space) => {
        space.player = player;
        player.game.log('${0} reserved space ${1}', (b) => b.player(player).space(space));
        return undefined;
      }));
  }
}
