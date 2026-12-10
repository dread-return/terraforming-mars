import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import PlayerStatus from '@/client/components/overview/PlayerStatus.vue';
import {fakeTimerModel} from '../testHelpers';

describe('PlayerStatus', () => {
  it('mounts without errors', () => {
    const wrapper = shallowMount(PlayerStatus, {
      ...globalConfig,
      props: {
        timer: fakeTimerModel(),
        actionLabel: 'none',
        showTimer: false,
        liveTimer: false,
      },
    });
    expect(wrapper.exists()).to.be.true;
  });

  it('shows the next generation turn order on the passed label', () => {
    const wrapper = shallowMount(PlayerStatus, {
      ...globalConfig,
      props: {
        timer: fakeTimerModel(),
        actionLabel: 'passed',
        showTimer: false,
        liveTimer: false,
        nextTurnOrder: 2,
      },
    });
    expect(wrapper.find('[data-test=next-turn-order]').text()).eq('· 2nd');
  });

  it('shows no turn order when not passed', () => {
    const wrapper = shallowMount(PlayerStatus, {
      ...globalConfig,
      props: {
        timer: fakeTimerModel(),
        actionLabel: 'active',
        showTimer: false,
        liveTimer: false,
        nextTurnOrder: 2,
      },
    });
    expect(wrapper.find('[data-test=next-turn-order]').exists()).is.false;
  });
});
