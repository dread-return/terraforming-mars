import {Reward} from './Reward';

/** R: the rewards on the track. Pathfinders' own tracks use Reward; other tracks drawn the same way may use more. */
export type PlanetaryTrack<R extends string = Reward> = {
  spaces: ReadonlyArray<PlanetaryTrackSpace<R>>;
}

export type PlanetaryTrackSpace<R extends string = Reward> = {
  everyone: ReadonlyArray<R>;
  risingPlayer: ReadonlyArray<R>;
  mostTags: ReadonlyArray<R>;
}

export class TrackBuilder<R extends string = Reward> {
  private spaces: Array<PlanetaryTrackSpace<R>>;
  private currentSpace: number;

  public constructor(size: number) {
    this.spaces = [];
    for (let idx = 0; idx <= size; idx++) {
      this.spaces.push({
        risingPlayer: [],
        everyone: [],
        mostTags: [],
      });
    }
    this.currentSpace = 0;
  }

  public at(space: number): this {
    this.currentSpace = space;
    return this;
  }

  public everyone(...rewards: Array<R>): this {
    this.spaces[this.currentSpace].everyone = rewards;
    return this;
  }

  public risingPlayer(...rewards: Array<R>): this {
    this.spaces[this.currentSpace].risingPlayer = rewards;
    return this;
  }

  public mostTags(...rewards: Array<R>): this {
    this.spaces[this.currentSpace].mostTags = rewards;
    return this;
  }

  public build(): PlanetaryTrack<R> {
    return {
      spaces: this.spaces,
    };
  }
}
