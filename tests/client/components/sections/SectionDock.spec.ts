import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {fakeGameModel, fakeGameOptionsModel, fakePublicPlayerModel} from '../testHelpers';
import {DEFAULT_EXPANSIONS} from '@/common/cards/GameModule';
import SectionDock from '@/client/components/sections/SectionDock.vue';
import {isCollapsed, poppedSection, resetSectionStateForTest, setCollapsed} from '@/client/components/sections/boardSections';
import {BoardName} from '@/common/boards/BoardName';
import {GameModel} from '@/common/models/GameModel';

describe('SectionDock', () => {
  useFakeLocalStorage();
  beforeEach(() => resetSectionStateForTest());

  const players = [fakePublicPlayerModel({color: 'red'}), fakePublicPlayerModel({color: 'blue'})];
  const mountDock = (game: GameModel = fakeGameModel()) => mount(SectionDock, {
    ...globalConfig,
    props: {game, players, tileView: 'show', adjacencyView: 'show'},
    attachTo: document.body,
    global: {
      ...globalConfig.global,
      // Only the dock itself is under test here.
      stubs: {SectionContent: true, GlacierInfo: true, IndustryInfo: true},
    },
  });

  it('has a button for each section in the game', () => {
    const wrapper = mountDock(fakeGameModel({gameOptions: fakeGameOptionsModel({expansions: {...DEFAULT_EXPANSIONS, deltaProject: true}})}));
    const buttons = wrapper.findAll('.section-dock__button').map((b) => b.attributes('data-test'));
    expect(buttons).deep.eq(['section-dock-milestones-awards', 'section-dock-delta']);
    wrapper.unmount();
  });

  it('folds every section away at once, and shows them all again', async () => {
    const wrapper = mountDock(fakeGameModel({gameOptions: fakeGameOptionsModel({expansions: {...DEFAULT_EXPANSIONS, deltaProject: true}})}));
    const button = wrapper.find('[data-test=section-dock-fold-all]');
    expect(button.text()).contains('Fold all');
    await button.trigger('click');
    expect(isCollapsed('milestones-awards')).is.true;
    expect(isCollapsed('delta')).is.true;
    expect(button.text()).contains('Show all');
    await button.trigger('click');
    expect(isCollapsed('milestones-awards')).is.false;
    expect(isCollapsed('delta')).is.false;
    wrapper.unmount();
  });

  it('opens a section over the page, and closes it again', async () => {
    const wrapper = mountDock();
    const button = wrapper.find('[data-test=section-dock-milestones-awards]');

    await button.trigger('click');
    expect(poppedSection()).eq('milestones-awards');
    expect(button.classes()).to.include('section-dock__button--active');
    const panel = document.querySelector('[data-test=section-dock-panel]');
    expect(panel?.textContent).to.include('Milestones and awards');

    (document.querySelector('[data-test=section-dock-close]') as HTMLElement).click();
    await wrapper.vm.$nextTick();
    expect(document.querySelector('[data-test=section-dock-panel]')).is.null;

    await button.trigger('click');
    window.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}));
    await wrapper.vm.$nextTick();
    expect(poppedSection()).is.undefined;
    wrapper.unmount();
  });

  it('marks sections folded on the page', () => {
    setCollapsed('milestones-awards', true);
    const wrapper = mountDock();
    expect(wrapper.find('[data-test=section-dock-milestones-awards]').classes()).to.include('section-dock__button--folded');
    wrapper.unmount();
  });

  it('holds the board\'s controls', async () => {
    const wrapper = mountDock(fakeGameModel({gameOptions: fakeGameOptionsModel({boardName: BoardName.LEGACY_MARS, expansions: {...DEFAULT_EXPANSIONS, industries: true}})}));
    expect(wrapper.find('glacier-info-stub').exists()).is.true;
    expect(wrapper.find('industry-info-stub').exists()).is.true;

    await wrapper.find('[data-test=hide-tiles-button]').trigger('click');
    expect(wrapper.emitted('toggleTileView')?.length).eq(1);
    await wrapper.find('[data-test=adjacency-view-button]').trigger('click');
    expect(wrapper.emitted('toggleAdjacencyView')?.length).eq(1);
    wrapper.unmount();
  });

  it('shows no rules tiles on a plain board', () => {
    const wrapper = mountDock();
    expect(wrapper.find('glacier-info-stub').exists()).is.false;
    expect(wrapper.find('industry-info-stub').exists()).is.false;
    wrapper.unmount();
  });
});
