import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import TurmoilSummary from '@/client/components/turmoil/TurmoilSummary.vue';
import {PartyName} from '@/common/turmoil/PartyName';
import {fakePoliticalAgendasModel} from '../testHelpers';
import {TurmoilModel} from '@/common/models/TurmoilModel';
import {CrisisName} from '@/common/turmoil/Crises';
import {poppedSection, resetSectionStateForTest} from '@/client/components/sections/boardSections';
import {useFakeLocalStorage} from '../FakeLocalStorage';

function turmoil(overrides: Partial<TurmoilModel> = {}): TurmoilModel {
  return {
    dominant: PartyName.GREENS,
    ruling: PartyName.REDS,
    chairman: undefined,
    parties: [],
    lobby: [],
    reserve: [],
    distant: undefined,
    coming: undefined,
    current: undefined,
    politicalAgendas: fakePoliticalAgendasModel(),
    policyActionUsers: [],
    ...overrides,
  };
}

describe('TurmoilSummary', () => {
  useFakeLocalStorage();
  beforeEach(() => resetSectionStateForTest());

  it('shows the ruling party and its policy', () => {
    const wrapper = shallowMount(TurmoilSummary, {...globalConfig, props: {turmoil: turmoil()}});
    expect(wrapper.text()).contains(PartyName.REDS);
    const agenda = wrapper.findComponent({name: 'TurmoilAgenda'});
    expect(agenda.exists()).is.true;
    expect(agenda.props('id')).eq(fakePoliticalAgendasModel().reds?.policyId);
  });

  it('shows the crises in play, and a click opens Turmoil from the dock', async () => {
    const wrapper = shallowMount(TurmoilSummary, {...globalConfig, props: {turmoil: turmoil({
      crises: [{name: CrisisName.DUST_STORMS, playerCubes: [], silverCubes: 0, needed: 2, cost: 7}],
    })}});
    const crisis = wrapper.find(`[data-test="turmoil-summary-crisis-${CrisisName.DUST_STORMS}"]`);
    expect(crisis.exists()).is.true;
    expect(crisis.attributes('title')).contains(CrisisName.DUST_STORMS);
    await crisis.trigger('click');
    expect(poppedSection()).eq('turmoil');
  });
});
