import {IPlayer} from '../../IPlayer';
import {Options} from './CardRequirement';
import {GlobalParameterRequirement} from './GlobalParameterRequirement';
import {GlobalParameter} from '../../../common/GlobalParameter';
import {RequirementType} from '../../../common/cards/RequirementType';
import {MAX_OXYGEN_LEVEL, MIN_OXYGEN_LEVEL} from '../../../common/constants';
import {oxygenInTharsisUnits} from '../../../common/boards/requirementScale';

/**
 * Evaluate whether the game's oxygen level is at least (or at most) a given value.
 */
export class OxygenRequirement extends GlobalParameterRequirement {
  public readonly type = RequirementType.OXYGEN;
  protected readonly parameter = GlobalParameter.OXYGEN;
  protected override readonly scale = 1;

  constructor(options?: Partial<Options>) {
    const count = options?.count ?? 1;
    if (count < MIN_OXYGEN_LEVEL || count > MAX_OXYGEN_LEVEL) {
      throw new Error('Oxygen must be above ' + MIN_OXYGEN_LEVEL + ' and below ' + MAX_OXYGEN_LEVEL);
    }
    super(options);
  }

  public getGlobalValue(player: IPlayer) {
    // On the Legacy of Mars boards, read as a position along the track (see requirementScale.ts).
    return oxygenInTharsisUnits(player.game.getOxygenLevel(), player.game.max);
  }
}
