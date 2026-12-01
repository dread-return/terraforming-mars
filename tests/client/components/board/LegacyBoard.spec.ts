import {shallowMount} from '@vue/test-utils';
import {globalConfig} from '../getLocalVue';
import {expect} from 'chai';
import LegacyBoard from '@/client/components/board/LegacyBoard.vue';
import Board from '@/client/components/Board.vue';
import BoardSpace from '@/client/components/BoardSpace.vue';
import {SpaceModel} from '@/common/models/SpaceModel';
import {SpaceType} from '@/common/boards/SpaceType';
import {SpaceBonus} from '@/common/boards/SpaceBonus';
import {DEFAULT_EXPANSIONS} from '@/common/cards/GameModule';
import {BoardName} from '@/common/boards/BoardName';
import {SpaceId} from '@/common/Types';

const marsSpaces: Array<SpaceModel> = [];
for (let id = 3; id <= 63; id++) {
  marsSpaces.push({id: String(id).padStart(2, '0') as SpaceId, bonus: id === 4 ? [SpaceBonus.OCEAN] : [], spaceType: SpaceType.LAND});
}
const spaces: Array<SpaceModel> = [
  {id: 'c01', bonus: [SpaceBonus.STANDARD_RESOURCE], spaceType: SpaceType.COLONY},
  {id: 'c02', bonus: [SpaceBonus.TITANIUM, SpaceBonus.TITANIUM], spaceType: SpaceType.COLONY},
  ...marsSpaces,
];

describe('LegacyBoard', () => {
  const props = {boardName: BoardName.LEGACY_MARS, spaces, expansions: DEFAULT_EXPANSIONS, venusScaleLevel: 0, temperature: -12, oxygen_level: 5, oceans_count: 4};

  it('places every Mars space and the off-Mars spaces on the space areas', () => {
    const wrapper = shallowMount(LegacyBoard, {...globalConfig, props});
    const mars = wrapper.findAllComponents(BoardSpace).filter((w) => w.attributes('data-test') === 'board-space');
    expect(mars).has.length(61);
    const offPlanet = wrapper.findAllComponents(BoardSpace).filter((w) => w.attributes('data-test') === 'off-mars-space');
    expect(offPlanet).has.length(2);
    // The six unused space areas are drawn empty.
    expect(wrapper.findAll('.legacy-empty-slot')).has.length(6);
    expect(wrapper.find('#colony_spaces').exists()).is.false;
    // Space 04 is a north pole ocean space costing 10 M€.
    expect(mars[1].classes()).contains('legacy-ocean-cost-10');
  });

  it('shows the tracks from where they start', () => {
    const wrapper = shallowMount(LegacyBoard, {...globalConfig, props});
    const oxygen = wrapper.find('[data-test="legacy-track-oxygen"]').findAll('.legacy-track-value');
    expect(oxygen).has.length(13);
    expect(oxygen[0].text()).eq('2');
    expect(wrapper.find('[data-test="legacy-track-oxygen"] .val-is-active').text()).eq('5');
    expect(wrapper.find('[data-test="legacy-track-temperature"] .val-is-active').text()).eq('-12');
    expect(wrapper.find('[data-test="legacy-track-venus"]').exists()).is.false;
    expect(wrapper.find('[data-test="legacy-oceans"]').text()).eq('4/15');
  });

  it('is what Board shows for a Legacy of Mars board', () => {
    const wrapper = shallowMount(Board, {...globalConfig, props});
    expect(wrapper.findComponent(LegacyBoard).exists()).is.true;
  });
});
