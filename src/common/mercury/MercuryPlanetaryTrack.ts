import {PlanetaryTrack, TrackBuilder} from '../pathfinders/PlanetaryTrack';
import {TrackReward} from '../pathfinders/Reward';
import {MERCURY_TRACK, MERCURY_TRACK_FINISH_VP, MERCURY_TRACK_MAX, MercuryTrackReward} from './Mercury';

const TRACK_REWARD: Record<MercuryTrackReward, TrackReward> = {
  asset: 'asset',
  card: 'card',
  standardResource: 'standard_resource',
  act: 'act',
};

/**
 * The Mercury track as a Pathfinders planetary track row: it works the same way (everyone's reward, the rising
 * player's reward, and VP for the most Mercury tags once it's finished), so with Pathfinders in the game it's
 * drawn on the planetary tracks board, under the Moon. Display only: MERCURY_TRACK drives the game.
 */
export function mercuryPlanetaryTrack(): PlanetaryTrack<TrackReward> {
  const builder = new TrackBuilder<TrackReward>(MERCURY_TRACK_MAX);
  for (let step = 0; step <= MERCURY_TRACK_MAX; step++) {
    const space = MERCURY_TRACK[step];
    if (space !== undefined) {
      builder.at(step)
        .everyone(...space.everyone.map((r) => TRACK_REWARD[r]))
        .risingPlayer(...space.risingPlayer.map((r) => TRACK_REWARD[r]));
    }
  }
  builder.at(MERCURY_TRACK_MAX).mostTags(MERCURY_TRACK_FINISH_VP === 2 ? '2vp' : '1vp');
  return builder.build();
}

export const MERCURY_PLANETARY_TRACK = mercuryPlanetaryTrack();
