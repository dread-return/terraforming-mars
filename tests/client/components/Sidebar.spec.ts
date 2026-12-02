import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from './getLocalVue';
import Sidebar from '@/client/components/Sidebar.vue';
import {fakeGameOptionsModel} from './testHelpers';
import {useFakeLocalStorage} from './FakeLocalStorage';
import {BoardName} from '@/common/boards/BoardName';

describe('Sidebar', () => {
  useFakeLocalStorage();

  const props = {
    playerNumber: 2,
    gameOptions: fakeGameOptionsModel(),
    actingPlayer: true,
    playerColor: 'blue' as const,
    generation: 1,
    coloniesCount: 0,
    temperature: -30,
    oxygen: 0,
    oceans: 0,
    venus: 0,
    turmoil: undefined,
    lastSoloGeneration: 14,
    deckSize: 100,
    discardPileSize: 0,
    otherDeckSizes: {corporations: {drawPile: 0, discardPile: 0}, preludes: undefined, ceos: undefined, globalEvents: undefined},
  };

  it('shows the oceans and no radiation on a standard board', () => {
    const wrapper = shallowMount(Sidebar, {...globalConfig, props});
    expect(wrapper.find('[data-test="radiation"]').exists()).is.false;
    expect(wrapper.findAllComponents({name: 'GlobalParameterValue'}).map((c) => c.props('param'))).includes('oceans');
  });

  it('shows radiation and no oceans on Medea (Legacy of Mars)', () => {
    const wrapper = shallowMount(Sidebar, {
      ...globalConfig,
      props: {...props, radiation: 14, oceans: 11, gameOptions: {...fakeGameOptionsModel(), boardName: BoardName.LEGACY_MEDEA}},
    });
    expect(wrapper.find('[data-test="radiation"]').text()).eq('14');
    expect(wrapper.findAllComponents({name: 'GlobalParameterValue'}).map((c) => c.props('param'))).not.includes('oceans');
  });

  it('mounts without errors', () => {
    const wrapper = shallowMount(Sidebar, {
      ...globalConfig,
      props: {
        playerNumber: 2,
        gameOptions: fakeGameOptionsModel(),
        actingPlayer: true,
        playerColor: 'blue',
        generation: 1,
        coloniesCount: 0,
        temperature: -30,
        oxygen: 0,
        oceans: 0,
        venus: 0,
        moonData: {habitatRate: 0, miningRate: 0, logisticRate: 0, spaces: []},
        turmoil: undefined,
        lastSoloGeneration: 14,
        deckSize: 100,
        discardPileSize: 0,
        otherDeckSizes: {corporations: {drawPile: 0, discardPile: 0}, preludes: undefined, ceos: undefined, globalEvents: undefined},
      },
    });
    expect(wrapper.exists()).to.be.true;
  });
});
