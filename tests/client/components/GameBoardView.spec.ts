import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from './getLocalVue';
import {useFakeLocalStorage} from './FakeLocalStorage';
import GameBoardView from '@/client/components/GameBoardView.vue';
import {fakeGameModel, fakeGameOptionsModel, fakePublicPlayerModel} from './testHelpers';
import {DEFAULT_EXPANSIONS} from '@/common/cards/GameModule';
import {GameModel} from '@/common/models/GameModel';
import {MoonModel} from '@/common/models/MoonModel';
import {TurmoilModel} from '@/common/models/TurmoilModel';
import {resetSectionStateForTest} from '@/client/components/sections/boardSections';

function setWidth(el: Element | null, property: 'offsetWidth' | 'clientWidth', width: number | (() => number)) {
  if (el === null) {
    throw new Error('no element');
  }
  Object.defineProperty(el, property, {configurable: true, get: typeof width === 'number' ? () => width : width});
}

describe('GameBoardView', () => {
  useFakeLocalStorage();
  beforeEach(() => resetSectionStateForTest());

  const players = [fakePublicPlayerModel({color: 'red'}), fakePublicPlayerModel({color: 'blue'})];
  const render = (game: GameModel) => shallowMount(GameBoardView, {
    ...globalConfig,
    props: {game, tileView: 'show', adjacencyView: 'show', players},
    global: {...globalConfig.global, stubs: {BoardSection: false}},
  });
  const withMoon: GameModel = {...fakeGameModel(), moon: {} as MoonModel};

  it('mounts without errors', () => {
    const wrapper = shallowMount(GameBoardView, {
      ...globalConfig,
      props: {
        game: fakeGameModel(),
        tileView: 'show',
        adjacencyView: 'show',
        players: [],
      },
    });
    expect(wrapper.exists()).to.be.true;
  });

  it('puts each section after the maps in a foldable section', () => {
    const game: GameModel = {
      ...fakeGameModel({gameOptions: fakeGameOptionsModel({expansions: {...DEFAULT_EXPANSIONS, deltaProject: true, pathfinders: true}, individualTracks: true})}),
      turmoil: {} as TurmoilModel,
    };
    const sections = render(game).findAll('.board-section').map((s) => s.attributes('data-test'));
    expect(sections).deep.eq([
      'board-section-milestones-awards',
      'board-section-delta',
      'board-section-turmoil',
      'board-section-pathfinders',
      'board-section-individual-tracks',
    ]);
  });

  it('floats the planets beside Mars when there is room, as wide as the room', async () => {
    const wrapper = render(withMoon);
    setWidth(wrapper.find('.boards-flow').element, 'clientWidth', 2000);
    setWidth(wrapper.find('.boards-row__mars').element, 'offsetWidth', 840);
    setWidth(wrapper.find('moon-board-stub').element, 'offsetWidth', 570);
    (wrapper.vm as unknown as {layoutPlanets(): void}).layoutPlanets();
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.game-board-view').classes()).to.include('game-board-view--side');
    expect(wrapper.find('.boards-flow').attributes('style')).to.include('--planets-width: 1128px');
  });

  it('puts the planets under Mars when they don\'t fit beside it', async () => {
    const wrapper = render(withMoon);
    setWidth(wrapper.find('.boards-flow').element, 'clientWidth', 1200);
    setWidth(wrapper.find('.boards-row__mars').element, 'offsetWidth', 840);
    setWidth(wrapper.find('moon-board-stub').element, 'offsetWidth', 570);
    (wrapper.vm as unknown as {layoutPlanets(): void}).layoutPlanets();
    await wrapper.vm.$nextTick();

    expect(wrapper.find('.game-board-view').classes()).not.to.include('game-board-view--side');
  });

  it('widens the column under Mars for a section a little wider than Mars, if the planets still fit', async () => {
    const wrapper = render({...withMoon, turmoil: {} as TurmoilModel});
    const turmoil = wrapper.find('.board-section--turmoil').element as HTMLElement;
    setWidth(turmoil, 'offsetWidth', () => turmoil.style.width === 'min-content' ? 890 : 2000);
    setWidth(wrapper.find('.boards-row__mars').element, 'offsetWidth', 840);
    setWidth(wrapper.find('moon-board-stub').element, 'offsetWidth', 570);
    const vm = wrapper.vm as unknown as {layoutPlanets(): void};

    setWidth(wrapper.find('.boards-flow').element, 'clientWidth', 2000);
    vm.layoutPlanets();
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.boards-flow').attributes('style')).to.include('--planets-width: 1078px');

    // Not enough room for the planets beside the wider column: back to Mars's width.
    setWidth(wrapper.find('.boards-flow').element, 'clientWidth', 1470);
    vm.layoutPlanets();
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.game-board-view').classes()).to.include('game-board-view--side');
    expect(wrapper.find('.boards-flow').attributes('style')).to.include('--planets-width: 598px');
  });
});
