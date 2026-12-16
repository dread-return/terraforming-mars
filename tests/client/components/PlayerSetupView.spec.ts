import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from './getLocalVue';
import PlayerSetupView from '@/client/components/PlayerSetupView.vue';
import {fakePlayerViewModel} from './testHelpers';

describe('PlayerSetupView', () => {
  it('mounts without errors', () => {
    const wrapper = shallowMount(PlayerSetupView, {
      ...globalConfig,
      props: {
        playerView: fakePlayerViewModel(),
        tileView: 'show',
        adjacencyView: 'show',
      },
    });
    expect(wrapper.exists()).to.be.true;
  });
});

describe('PlayerSetupView sections', () => {
  it('puts milestones and awards in a foldable section while drafting', () => {
    const view = fakePlayerViewModel();
    const players = [view.thisPlayer, {...view.thisPlayer, color: 'blue' as const}];
    const wrapper = shallowMount(PlayerSetupView, {
      ...globalConfig,
      props: {
        playerView: {...view, players},
        tileView: 'show',
        adjacencyView: 'show',
      },
    });
    const section = wrapper.findComponent({name: 'BoardSection'});
    expect(section.exists()).is.true;
    expect(section.props('sectionKey')).eq('milestones-awards');
  });
});
