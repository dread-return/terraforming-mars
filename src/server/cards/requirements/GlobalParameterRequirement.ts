import {IPlayer} from '../../IPlayer';
import {InequalityRequirement} from './InequalityRequirement';
import {GlobalParameter} from '../../../common/GlobalParameter';
import {CardName} from '../../../common/cards/CardName';
import {IProjectCard} from '../IProjectCard';
import {CardResource} from '../../../common/CardResource';
import {Eternity} from '../eternity/Eternity';
import {EpicHooks} from '../epic/EpicHooks';


/**
 * Defines the class of requirements that compare against global parameters. Subclasses define
 * important attributes of how each global parameter functions (e.g. `OxygenRequirement`.)
 *
 * For the most part, this is not much different than `InequalityRequirement` but the
 * Pathfinders card Think Tank adds most of the complexity.
 */
export abstract class GlobalParameterRequirement extends InequalityRequirement {
  protected scale: number = 1;
  protected abstract parameter: GlobalParameter;

  public abstract getGlobalValue(player: IPlayer): number;

  /** True when the board has no track for this parameter (some Legacy of Mars boards). */
  protected trackMissing(_player: IPlayer): boolean {
    return false;
  }

  public override satisfies(player: IPlayer, card: IProjectCard): boolean {
    if (super.satisfies(player, card)) {
      return true;
    }
    // Legacy of Mars: a requirement on a track the board doesn't have counts as met.
    if (this.trackMissing(player)) {
      return true;
    }
    if (Eternity.ignoresGlobalRequirement(player, card)) {
      return true;
    }
    // Epic Corporations: Cryo and Lorean ignore maximum requirements.
    if (this.max && EpicHooks.ignoresMaxRequirement(player, this.parameter)) {
      return true;
    }
    const eternityBonus = Eternity.globalRequirementBonus(player, card, this.parameter);
    if (eternityBonus > 0 && this.distance(player) <= eternityBonus) {
      return true;
    }
    // Epic Corporations: Darwin Evolution spends science to bend animal cards' requirements.
    if (EpicHooks.bendGlobalRequirement(player, card, this.distance(player))) {
      return true;
    }
    const aeronGenomicsResources = (card.resourceType === CardResource.ANIMAL) ?
      (player.tableau.get(CardName.AERON_GENOMICS)?.resourceCount ?? 0):
      0;
    const thinkTankResources = player.tableau.get(CardName.THINK_TANK)?.resourceCount ?? 0;
    const sum = aeronGenomicsResources + thinkTankResources;
    if (sum > 0) {
      const distance = this.distance(player);
      if (distance <= sum) {
        card.additionalProjectCosts = card.additionalProjectCosts ?? {};
        const animals = Math.min(distance, aeronGenomicsResources);
        const data = Math.min(distance - aeronGenomicsResources, thinkTankResources);
        if (animals > 0) {
          card.additionalProjectCosts.aeronGenomicsResources = animals;
        }
        if (data > 0) {
          card.additionalProjectCosts.thinkTankResources = data;
        }
        return true;
      }
    }
    return false;
  }

  public getScore(player: IPlayer): number {
    const playerRequirementsBonus = player.getGlobalParameterRequirementBonus(this.parameter) * this.scale;

    const level = this.getGlobalValue(player);

    if (this.max) {
      return level - playerRequirementsBonus;
    } else {
      return level + playerRequirementsBonus;
    }
  }

  public distance(player: IPlayer): number {
    // Rounded up: on the GIGA board a parameter can sit between two of the card's steps.
    return Math.ceil(Math.abs(this.getScore(player) - this.count) / this.scale);
  }
}
