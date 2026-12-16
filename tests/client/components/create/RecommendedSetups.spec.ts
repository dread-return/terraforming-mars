import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import RecommendedSetups from '@/client/components/create/RecommendedSetups.vue';
import {applySetup, matchingSetup, randomSetup, RECOMMENDED_SETUPS, SetupTarget} from '@/client/components/create/recommendedSetups';
import {DEFAULT_EXPANSIONS, Expansion} from '@/common/cards/GameModule';
import {BoardName} from '@/common/boards/BoardName';

function blankForm(): SetupTarget {
  return {
    expansions: {...DEFAULT_EXPANSIONS},
    boards: [BoardName.THARSIS],
    draftVariant: false,
    initialDraft: false,
    preludeDraftVariant: undefined,
    ceosDraftVariant: undefined,
    gigaTurmoil: false,
    crises: false,
    politicalAgendasExtension: 'Standard',
    aresExtremeVariant: false,
    domesWilderness: false,
    individualTracks: false,
    extraOceans: false,
    heatAtMaxTemperature: false,
    passOrder: false,
    epicGlaciers: false,
    mergerPlus2P: false,
    twoCorpsVariant: false,
    goals: {type: 'board', random: {pool: 'maps', randomness: 'limited'}, selected: {milestones: [], awards: []}},
  };
}

describe('Recommended setups', () => {
  it('put every expansion in at least one setup, alongside others', () => {
    for (const expansion of Object.keys(DEFAULT_EXPANSIONS) as Array<Expansion>) {
      const setups = RECOMMENDED_SETUPS.filter((s) => s.expansions.includes(expansion));
      expect(setups.length, expansion).gte(1);
      expect(setups.some((s) => s.expansions.length > 1), expansion).is.true;
    }
  });

  it('tick exactly their expansions and options, and draft everything', () => {
    const form = blankForm();
    form.expansions.ares = true;
    form.aresExtremeVariant = true;
    const politics = RECOMMENDED_SETUPS.find((s) => s.id === 'politics')!;
    applySetup(politics, form);
    expect(form.expansions.ares).is.false;
    expect(form.aresExtremeVariant).is.false;
    expect(form.expansions.mercury).is.true;
    expect(form.gigaTurmoil).is.true;
    expect(form.politicalAgendasExtension).eq('Chairman');
    expect(form.initialDraft).is.true;
    expect(form.preludeDraftVariant).is.true;
    expect(matchingSetup(form)?.id).eq('politics');
  });

  it('only the GIGA setup picks the GIGA board, and the others leave it', () => {
    const form = blankForm();
    applySetup(RECOMMENDED_SETUPS.find((s) => s.id === 'giga')!, form);
    expect(form.boards).deep.eq([BoardName.GIGA]);
    applySetup(RECOMMENDED_SETUPS.find((s) => s.id === 'classic')!, form);
    expect(form.boards).deep.eq([BoardName.THARSIS]);
  });

  it('shows a button per setup and highlights the one in use', async () => {
    const wrapper = mount(RecommendedSetups, {...globalConfig, props: {activeId: 'epic'}});
    // One per setup, plus Random.
    expect(wrapper.findAll('.recommended-setups__setup')).has.length(RECOMMENDED_SETUPS.length + 1);
    expect(wrapper.find('[data-test=setup-epic]').classes()).includes('recommended-setups__setup--active');
    await wrapper.find('[data-test=setup-classic]').trigger('click');
    expect(wrapper.emitted('apply')?.[0]?.[0]).eq(RECOMMENDED_SETUPS[0]);
  });

  it('starts folded', () => {
    const wrapper = mount(RecommendedSetups, {...globalConfig, props: {activeId: undefined}});
    expect(wrapper.find('details').attributes('open')).is.undefined;
  });

  it('a random setup always has the core, and differs from one draw to the next', async () => {
    let seed = 0.1;
    const random = () => {
      seed = (seed * 9301 + 0.49297) % 1;
      return seed;
    };
    const draws = [randomSetup(random), randomSetup(random), randomSetup(random)];
    for (const setup of draws) {
      expect(setup.expansions).includes('corpera');
      expect(setup.expansions).includes('prelude');
      for (const e of setup.expansions) {
        expect(Object.keys(DEFAULT_EXPANSIONS)).includes(e);
      }
      if (setup.options.gigaTurmoil === true) {
        expect(setup.expansions).includes('turmoil');
      }
    }
    expect(new Set(draws.map((d) => d.expansions.join(','))).size).gt(1);

    const wrapper = mount(RecommendedSetups, {...globalConfig, props: {activeId: undefined}});
    await wrapper.find('[data-test=setup-random]').trigger('click');
    expect((wrapper.emitted('apply')?.[0]?.[0] as {id: string}).id).eq('random');
  });
});
