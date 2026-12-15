import {expect} from 'chai';
import {
  ALT_CONTAMINATION_TRACK,
  CONTAMINATION_TRACK,
  contaminationTrack,
  describeContaminationReward,
  nextContaminationReward,
} from '../../../src/common/nuclear/Contamination';

describe('Contamination', () => {
  it('picks the track version', () => {
    expect(contaminationTrack(undefined)).eq(CONTAMINATION_TRACK);
    expect(contaminationTrack(false)).eq(CONTAMINATION_TRACK);
    expect(contaminationTrack(true)).eq(ALT_CONTAMINATION_TRACK);
  });

  it('describes every kind of reward', () => {
    expect(describeContaminationReward({nuclearZone: true})).eq('place a Nuclear Zone');
    expect(describeContaminationReward({radiation: 2})).eq('add 2 radiation to ANY card');
    expect(describeContaminationReward({heat: 1})).eq('gain 1 heat');
    expect(describeContaminationReward({energy: 1})).eq('gain 1 energy');
    expect(describeContaminationReward({data: 2})).eq('add 2 data to ANY card');
    expect(describeContaminationReward({science: 1})).eq('add 1 science resource to ANY card');
    expect(describeContaminationReward({science: 2})).eq('add 2 science resources to ANY card');
  });

  it('finds the next step with a reward', () => {
    expect(nextContaminationReward(CONTAMINATION_TRACK, 0)).deep.eq({step: 3, reward: {nuclearZone: true}});
    expect(nextContaminationReward(CONTAMINATION_TRACK, 3)).deep.eq({step: 5, reward: {radiation: 1}});
    expect(nextContaminationReward(ALT_CONTAMINATION_TRACK, 18)).deep.eq({step: 20, reward: {radiation: 2}});
  });

  it('has no next reward past the last one', () => {
    expect(nextContaminationReward(CONTAMINATION_TRACK, 19)).is.undefined;
    expect(nextContaminationReward(ALT_CONTAMINATION_TRACK, 20)).is.undefined;
  });

  it('every reward sits on a step of its track', () => {
    for (const track of [CONTAMINATION_TRACK, ALT_CONTAMINATION_TRACK]) {
      for (const step of Object.keys(track.rewards).map(Number)) {
        expect(step).within(1, track.max);
      }
    }
  });
});
