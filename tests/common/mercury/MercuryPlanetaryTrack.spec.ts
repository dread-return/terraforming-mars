import {expect} from 'chai';
import {MERCURY_PLANETARY_TRACK} from '../../../src/common/mercury/MercuryPlanetaryTrack';
import {MERCURY_TRACK_MAX} from '../../../src/common/mercury/Mercury';

describe('MercuryPlanetaryTrack', () => {
  it('matches the Mercury board, as a planetary track row', () => {
    const spaces = MERCURY_PLANETARY_TRACK.spaces;
    expect(spaces).has.length(MERCURY_TRACK_MAX + 1);
    expect(spaces[3]).deep.eq({everyone: ['card'], risingPlayer: ['standard_resource'], mostTags: []});
    expect(spaces[7]).deep.eq({everyone: ['act', 'asset'], risingPlayer: ['asset'], mostTags: []});
    expect(spaces[13]).deep.eq({everyone: ['asset'], risingPlayer: [], mostTags: ['2vp']});
    expect(spaces[4]).deep.eq({everyone: [], risingPlayer: [], mostTags: []});
  });
});
