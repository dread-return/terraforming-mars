import {IPlayer} from '../../IPlayer';
import {GlobalParameterRequirement} from './GlobalParameterRequirement';
import {MAX_OCEAN_TILES} from '../../../common/constants';
import {GlobalParameter} from '../../../common/GlobalParameter';
import {RequirementType} from '../../../common/cards/RequirementType';
import {Options} from './CardRequirement';
import {oceansInTharsisUnits, trackMissing} from '../../../common/boards/requirementScale';

/**
 * Evaluate whether the game's ocean tile count is at least (or at most) a given value.
 */
export class OceanRequirement extends GlobalParameterRequirement {
  public readonly type = RequirementType.OCEANS;
  protected readonly parameter = GlobalParameter.OCEANS;

  constructor(options?: Partial<Options>) {
    const count = options?.count ?? 1;
    if (count <= 0 || count > MAX_OCEAN_TILES) {
      throw new Error('Ocean tiles must be above 0 and below ' + MAX_OCEAN_TILES);
    }
    super(options);
  }

  protected override trackMissing(player: IPlayer): boolean {
    return trackMissing('oceans', player.game.max);
  }

  public getGlobalValue(player: IPlayer) {
    if (trackMissing('oceans', player.game.max)) {
      return 0;
    }
    // The GIGA board doubles card ocean requirements, which is the same as counting half the oceans.
    // The Legacy of Mars boards read it as a fraction of the board's oceans (see requirementScale.ts).
    const oceans = player.game.board.getOceanSpaces({upgradedOceans: true, wetlands: true}).length;
    return oceansInTharsisUnits(oceans, player.game.max) / player.game.board.oceanRequirementMultiplier;
  }
}
