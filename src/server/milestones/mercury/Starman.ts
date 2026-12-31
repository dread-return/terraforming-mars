import {BaseMilestone} from '../IMilestone';
import {IPlayer} from '../../IPlayer';

/** Mercury vs Mars milestone. */
export class Starman extends BaseMilestone {
  constructor() {
    super(
      'Starman',
      'Have 2 colonies and 2 trade fleets',
      4);
  }

  /** Counts up to 2 colonies and up to 2 trade fleets, so that more of one doesn't make up for the other. */
  public getScore(player: IPlayer): number {
    return Math.min(player.getColoniesCount(), 2) + Math.min(player.colonies.getFleetSize(), 2);
  }
}
