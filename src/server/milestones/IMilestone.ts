import {EpicHooks} from '../cards/epic/EpicHooks';
import {MilestoneName} from '../../common/ma/MilestoneName';
import {BoardName} from '../../common/boards/BoardName';
import {IPlayer} from '../IPlayer';
import {IMarsBot} from '@/server/automa/IMarsBot';
import {Eternity} from '../cards/eternity/Eternity';

export interface IMilestone {
  name: MilestoneName;
  description: string;
  canClaim(player: IPlayer): boolean;
  getScore(player: IPlayer): number;
  /** How MarsBot meets the criteria. */
  automaDescription?: string;
  /** The automa description for this milestone, when played on certain maps. */
  automaMapDescriptions?: Partial<Record<BoardName, string>>;
  /**
   * Whether MarsBot meets the criteria.
   *
   * Only for milestones where the automa rules differ from `canClaim` for MarsBot's player.
   */
  marsBotCanClaim?(marsBot: IMarsBot): boolean;
  /**
   * Counts the steps `player` is from meeting this milestone, 0 when they meet it.
   *
   * Left out when the steps can't be counted.
   */
  stepsToMeet?(player: IPlayer): number;
}

export abstract class BaseMilestone implements IMilestone {
  public readonly name: MilestoneName;
  public readonly description: string;
  public readonly threshold: number;

  constructor(name: MilestoneName, description: string, threshold: number) {
    this.name = name;
    this.description = description;
    this.threshold = threshold;
  }

  public abstract getScore(player: IPlayer): number;
  public canClaim(player: IPlayer): boolean {
    // Eternity: Jovicorp claims milestones with one unit less.
    // Epic Corporations: Cold Fusion's energy production doesn't count.
    const score = EpicHooks.withoutColdFusionEnergy(player, () => this.getScore(player));
    return score + Eternity.milestoneBonus(player) >= this.threshold;
  }
  public stepsToMeet(player: IPlayer): number {
    return Math.max(0, this.threshold - this.getScore(player));
  }
}
