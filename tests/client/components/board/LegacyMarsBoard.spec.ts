import {shallowMount} from '@vue/test-utils';
import {globalConfig} from '../getLocalVue';
import {expect} from 'chai';
import Board from '@/client/components/Board.vue';
import BoardSpace from '@/client/components/BoardSpace.vue';
import {SpaceModel} from '@/common/models/SpaceModel';
import {SpaceType} from '@/common/boards/SpaceType';
import {SpaceBonus} from '@/common/boards/SpaceBonus';
import {DEFAULT_EXPANSIONS} from '@/common/cards/GameModule';
import {BoardName} from '@/common/boards/BoardName';
import {SpaceId} from '@/common/Types';

const spaces: Array<SpaceModel> = [
  {id: 'c01', bonus: [SpaceBonus.STANDARD_RESOURCE], spaceType: SpaceType.COLONY},
  {id: 'c02', bonus: [SpaceBonus.TITANIUM, SpaceBonus.TITANIUM], spaceType: SpaceType.COLONY},
];
for (let id = 3; id <= 63; id++) {
  spaces.push({id: String(id).padStart(2, '0') as SpaceId, bonus: id === 4 ? [SpaceBonus.OCEAN] : [], spaceType: SpaceType.LAND});
}

describe('Board, Legacy of Mars Mission 1', () => {
  const props = {boardName: BoardName.LEGACY_MARS, spaces, expansions: DEFAULT_EXPANSIONS, venusScaleLevel: 0, temperature: -12, oxygen_level: 5, oceans_count: 4};

  it('uses the standard layout with its own planet and dial', () => {
    const wrapper = shallowMount(Board, {...globalConfig, props});
    expect(wrapper.classes()).contains('board-cont--legacy-mars');
    expect(wrapper.classes()).contains('board-without-venus');
    // Space 04 is a north pole ocean space costing 10 M€.
    const space04 = wrapper.findAllComponents(BoardSpace).find((w) => w.props('space').id === '04');
    expect(space04?.classes()).contains('legacy-ocean-cost-10');
  });

  it('starts the oxygen track at 2%', () => {
    const wrapper = shallowMount(Board, {...globalConfig, props});
    const oxygen = wrapper.find('.global-numbers-oxygen').findAll('.global-numbers-value');
    expect(oxygen).has.length(13);
    expect(oxygen[oxygen.length - 1].text()).eq('2');
    expect(wrapper.find('.global-numbers-oxygen .val-is-active').text()).eq('5');
    expect(wrapper.find('.global-numbers-oceans').text()).eq('4/15');
  });
});

describe('Board, Legacy of Mars Mission 2 (Ganymede)', () => {
  const props = {boardName: BoardName.LEGACY_GANYMEDE, spaces, expansions: DEFAULT_EXPANSIONS, venusScaleLevel: 0, temperature: -57, oxygen_level: 3, oceans_count: 0};

  it('draws its uneven temperature track and no ocean count', () => {
    const wrapper = shallowMount(Board, {...globalConfig, props});
    expect(wrapper.classes()).contains('board-cont--legacy-ganymede');
    const temperature = wrapper.find('.global-numbers-temperature').findAll('.global-numbers-value');
    expect(temperature).has.length(47);
    expect(temperature[0].text()).eq('+2');
    expect(temperature[46].text()).eq('-150');
    expect(wrapper.find('.global-numbers-temperature .val-is-active').text()).eq('-57');
    expect(wrapper.find('.global-numbers-oceans').exists()).is.false;
  });
});

describe('Board, Legacy of Mars Mission 3 (Medea)', () => {
  const props = {boardName: BoardName.LEGACY_MEDEA, spaces, expansions: DEFAULT_EXPANSIONS, venusScaleLevel: 0, temperature: -14, oxygen_level: 9, oceans_count: 0, radiation: 18};

  it('draws its oxygen, temperature and radiation tracks', () => {
    const wrapper = shallowMount(Board, {...globalConfig, props});
    expect(wrapper.classes()).contains('board-cont--legacy-medea');
    const oxygen = wrapper.find('.global-numbers-oxygen').findAll('.global-numbers-value');
    expect(oxygen).has.length(17);
    expect(oxygen[0].text()).eq('23');
    const temperature = wrapper.find('.global-numbers-temperature').findAll('.global-numbers-value');
    expect(temperature).has.length(15);
    expect(temperature[14].text()).eq('-20');
    const radiation = wrapper.find('.global-numbers-radiation').findAll('.global-numbers-value');
    expect(radiation).has.length(14);
    expect(radiation[0].text()).eq('36');
    expect(radiation[13].text()).eq('10');
    expect(wrapper.find('.global-numbers-radiation .val-is-active').text()).eq('18');
    expect(wrapper.find('.global-numbers-oceans').exists()).is.false;
  });

  it('has the glacier rules tile', () => {
    const wrapper = shallowMount(Board, {...globalConfig, props});
    expect(wrapper.findComponent({name: 'GlacierInfo'}).exists()).is.true;
  });

  it('has no radiation track on the other boards', () => {
    const wrapper = shallowMount(Board, {...globalConfig, props: {...props, boardName: BoardName.LEGACY_GANYMEDE}});
    expect(wrapper.find('.global-numbers-radiation').exists()).is.false;
  });
});

describe('Board, Legacy of Mars Mission 4 (Proxima)', () => {
  const proximaSpaces: Array<SpaceModel> = [
    {id: '03', spaceType: SpaceType.LAND, bonus: []},
    {id: '40', spaceType: SpaceType.LAND, bonus: []},
    {id: '60', spaceType: SpaceType.OCEAN, bonus: []},
  ];
  const props = {boardName: BoardName.LEGACY_PROXIMA, spaces: proximaSpaces, expansions: DEFAULT_EXPANSIONS, venusScaleLevel: 0, temperature: 8, oxygen_level: 6, oceans_count: 2, radiation: 4};

  it('uses the large map with radiation instead of temperature', () => {
    const wrapper = shallowMount(Board, {...globalConfig, props});
    expect(wrapper.classes()).contains('board-cont--legacy-proxima');
    expect(wrapper.classes()).contains('board-cont--large');
    expect(wrapper.find('.global-numbers-temperature').exists()).is.false;
    expect(wrapper.find('.global-numbers-oxygen').findAll('.global-numbers-value')).has.length(15);
    const radiation = wrapper.find('.global-numbers-radiation').findAll('.global-numbers-value');
    expect(radiation).has.length(17);
    expect(wrapper.find('.global-numbers-radiation .val-is-active').text()).eq('4');
    expect(wrapper.find('.global-numbers-oceans').text()).contains('2/11');
  });

  it('tints the spaces by zone', () => {
    const wrapper = shallowMount(Board, {...globalConfig, props});
    const classes = wrapper.findAll('[data-test="board-space"]').map((s) => s.classes());
    expect(classes[0]).contains('legacy-zone--furnace');
    expect(classes[1]).contains('legacy-zone--twilight');
    expect(classes[2]).contains('legacy-zone--frozen');
  });
});
