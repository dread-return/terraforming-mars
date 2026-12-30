import {mount, shallowMount} from '@vue/test-utils';
import {globalConfig} from '../getLocalVue';
import {expect} from 'chai';
import CreateGameForm from '@/client/components/create/CreateGameForm.vue';
import {createGameSettingsStorage} from '@/client/components/create/createGameSettingsStorage';
import {useFakeLocalStorage} from '../FakeLocalStorage';
import {BoardName} from '@/common/boards/BoardName';
import {DEFAULT_EXPANSIONS} from '@/common/cards/GameModule';
import {JSONObject} from '@/common/Types';
import {defineComponent} from 'vue';
import {NewGameConfig} from '@/common/game/NewGameConfig';
import {CardName} from '@/common/cards/CardName';
import {CreateGameModel} from '@/client/components/create/CreateGameModel';
import {ValidationErrors} from '@/common/game/validateNewGameConfig';
import {ColonyName} from '@/common/colonies/ColonyName';
import {RandomMAOptionType} from '@/common/ma/RandomMAOptionType';
import {PreferencesManager} from '@/client/utils/PreferencesManager';

// Minimal serialized Create Game payload used by settings restore tests.
function createNewGameConfig(overrides: JSONObject = {}): NewGameConfig & JSONObject {
  // Not ideal but is fine for the tests.
  const config: Partial<NewGameConfig> = {
    players: [
      {name: 'Alice', color: 'red', beginner: false, handicap: 0, first: false},
      {name: 'Bob', color: 'blue', beginner: false, handicap: 0, first: true},
    ],
    expansions: DEFAULT_EXPANSIONS,
    boards: [BoardName.HELLAS],
    draftVariant: false,
    solarPhaseOption: true,
    ...overrides,
  };
  return config as NewGameConfig & JSONObject;
}

/*
 * Returns `count` distinct card names of any type.
 *
 * Suitable only for checks that count a list's cards.
 */
function cardNames(count: number): Array<CardName> {
  return Object.values(CardName).slice(0, count);
}

/*
 * Returns the validation errors for a two-player game after `setup` adjusts the form.
 */
function validateTwoPlayerGame(setup: (model: CreateGameModel) => void): ValidationErrors {
  const wrapper = shallowMount(CreateGameForm, {
    ...globalConfig,
  });
  const model = wrapper.vm as unknown as CreateGameModel;
  model.playersCount = 2;
  setup(model);
  return wrapper.vm.validationErrors;
}

describe('CreateGameForm', () => {
  useFakeLocalStorage();
  beforeEach(() => {
    PreferencesManager.resetForTest();
  });

  it('mounts without errors', () => {
    const wrapper = shallowMount(CreateGameForm, {
      ...globalConfig,
    });
    expect(wrapper.exists()).to.be.true;
  });

  it('sends the selected player as first player', async () => {
    const wrapper = shallowMount(CreateGameForm, {
      ...globalConfig,
    });

    wrapper.vm.playersCount = 3;
    wrapper.vm.randomFirstPlayer = false;
    wrapper.vm.firstIndex = 2;

    const config = await wrapper.vm.serializeSettings();

    expect(config?.players.map((player) => player.first)).deep.eq([false, true, false]);
  });

  it('restores the last saved game settings on load', async () => {
    PreferencesManager.INSTANCE.set('remember_create_game_settings', true);
    createGameSettingsStorage.save(createNewGameConfig({
      expansions: {...DEFAULT_EXPANSIONS, venus: true},
    }));

    const wrapper = shallowMount(CreateGameForm, {
      ...globalConfig,
    });
    await wrapper.vm.$nextTick();

    expect(wrapper.vm.playersCount).eq(2);
    expect(wrapper.vm.players[0].name).eq('Alice');
    expect(wrapper.vm.players[1].name).eq('Bob');
    expect(wrapper.vm.boards).deep.eq([BoardName.HELLAS]);
    expect(wrapper.vm.draftVariant).eq(false);
    expect(wrapper.vm.expansions.venus).eq(true);
    expect(wrapper.vm.solarPhaseOption).eq(true);
  });

  for (const run of [
    {
      title: 'Merger+2P, which is saved with Merger on',
      saved: {twoCorpsVariant: true, mergerPlus2P: true},
      expected: {twoCorpsVariant: false, mergerPlus2P: true},
    },
    {
      title: 'Merger',
      saved: {twoCorpsVariant: true, mergerPlus2P: false},
      expected: {twoCorpsVariant: true, mergerPlus2P: false},
    },
    {
      title: 'Postludes without individual tracks',
      saved: {expansions: {...DEFAULT_EXPANSIONS, postludes: true}, individualTracks: false},
      expected: {individualTracks: false},
    },
  ]) {
    it('restores linked options as saved: ' + run.title, async () => {
      PreferencesManager.INSTANCE.set('remember_create_game_settings', true);
      createGameSettingsStorage.save(createNewGameConfig(run.saved));

      const wrapper = shallowMount(CreateGameForm, {
        ...globalConfig,
      });
      await wrapper.vm.$nextTick();

      expect(wrapper.vm).to.include(run.expected);
    });
  }

  it('ticks a recommended setup in one click, and highlights it', async () => {
    const wrapper = mount(CreateGameForm, {...globalConfig});
    await wrapper.find('[data-test=setup-politics]').trigger('click');
    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();
    expect(wrapper.vm.expansions.turmoil).is.true;
    expect(wrapper.vm.expansions.mercury).is.true;
    expect(wrapper.vm.expansions.venus).is.false;
    expect(wrapper.vm.gigaTurmoil).is.true;
    expect(wrapper.vm.crises).is.true;
    expect(wrapper.vm.politicalAgendasExtension).eq('Chairman');
    expect(wrapper.find('[data-test=setup-politics]').classes()).includes('recommended-setups__setup--active');

    await wrapper.find('[data-test=setup-giga]').trigger('click');
    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();
    expect(wrapper.vm.boards).deep.eq([BoardName.GIGA]);
    expect(wrapper.vm.expansions.postludes).is.true;
    expect(wrapper.vm.individualTracks).is.true;
    expect(wrapper.vm.crises).is.false;
    expect(wrapper.find('[data-test=setup-giga]').classes()).includes('recommended-setups__setup--active');
  });

  it('offers a Bot checkbox per player that picks Easy or Medium', async () => {
    const wrapper = mount(CreateGameForm, {...globalConfig});
    wrapper.vm.playersCount = 2;
    await wrapper.vm.$nextTick();
    expect(wrapper.vm.players[0].botDifficulty).is.undefined;
    expect(wrapper.find('#bot-difficulty-1').exists()).is.false;

    await wrapper.find('#bot-checkbox-1').setValue(true);
    expect(wrapper.vm.players[0].botDifficulty).eq('easy');
    const select = wrapper.find('#bot-difficulty-1');
    expect(select.exists()).is.true;
    expect(select.findAll('option').map((o) => o.element.value)).deep.eq(['easy', 'medium']);

    await select.setValue('medium');
    expect(wrapper.vm.players[0].botDifficulty).eq('medium');
    expect(wrapper.vm.players[1].botDifficulty).is.undefined;

    await wrapper.find('#bot-checkbox-1').setValue(false);
    expect(wrapper.vm.players[0].botDifficulty).is.undefined;
    expect(wrapper.find('#bot-difficulty-1').exists()).is.false;

    // A solo game needs a human.
    wrapper.vm.playersCount = 1;
    await wrapper.vm.$nextTick();
    expect(wrapper.find('#bot-checkbox-1').exists()).is.false;
  });

  it('shows warnings when restoring saved settings', async () => {
    PreferencesManager.INSTANCE.set('remember_create_game_settings', true);
    const alerts: Array<{title: string, message: string}> = [];
    const Root = defineComponent({
      components: {
        CreateGameForm,
      },
      template: '<CreateGameForm ref="form" />',
    });
    const wrapper = mount(Root, {
      ...globalConfig,
      global: {
        ...globalConfig.global,
        mocks: {
          showAlert(title: string, message: string) {
            alerts.push({title, message});
          },
        },
      },
    });
    const form = wrapper.findComponent(CreateGameForm);

    createGameSettingsStorage.save(createNewGameConfig({
      customPreludes: ['Bad Prelude Name'],
    }));

    form.vm.restoreLastSettings();
    await form.vm.$nextTick();

    expect(alerts).deep.eq([{
      title: 'Restore settings',
      message: "Settings loaded with these warnings: \nUnknown card name 'Bad Prelude Name' in customPreludes",
    }]);
  });

  it('resets the form and clears saved settings', async () => {
    PreferencesManager.INSTANCE.set('remember_create_game_settings', true);
    createGameSettingsStorage.save(createNewGameConfig());

    const wrapper = shallowMount(CreateGameForm, {
      ...globalConfig,
    });
    await wrapper.vm.$nextTick();

    expect(wrapper.vm.boards).deep.eq([BoardName.HELLAS]);

    wrapper.vm.resetSettings();
    await wrapper.vm.$nextTick();

    expect(wrapper.vm.boards).deep.eq([BoardName.THARSIS]);
    expect(wrapper.vm.draftVariant).eq(true);
    expect(createGameSettingsStorage.load()).eq(undefined);
    expect(wrapper.findAllComponents({name: 'AppButton'}).map((button) => button.props('title'))).includes('Reset');
  });

  it('clears uploading when applying settings throws', () => {
    const wrapper = shallowMount(CreateGameForm, {
      ...globalConfig,
    });

    expect(() => wrapper.vm.applySettings(createNewGameConfig({
      players: [
        {name: 'Alice', color: 'red', beginner: false, handicap: 0},
        {name: 'Bob', color: 'red', beginner: false, handicap: 0},
      ],
    }))).throws('Colors are duplicated');
    expect(wrapper.vm.uploading).eq(false);
  });

  it('saves current settings before creating a game', async () => {
    PreferencesManager.INSTANCE.set('remember_create_game_settings', true);
    const originalFetch = global.fetch;
    const originalAlert = global.alert;
    global.fetch = (() => Promise.reject(new Error('stop after saving'))) as typeof fetch;
    global.alert = (() => {}) as typeof alert;

    try {
      const wrapper = shallowMount(CreateGameForm, {
        ...globalConfig,
      });
      wrapper.vm.playersCount = 2;
      wrapper.vm.randomFirstPlayer = false;
      wrapper.vm.players[0].name = 'Alice';
      wrapper.vm.players[1].name = 'Bob';
      wrapper.vm.boards = [BoardName.ELYSIUM];

      await wrapper.vm.createGame();

      const savedSettings = createGameSettingsStorage.load();
      expect(savedSettings?.boards).deep.eq([BoardName.ELYSIUM]);
      expect((savedSettings?.players as Array<{name: string}>).map((player) => player.name)).deep.eq(['Alice', 'Bob']);
    } finally {
      global.fetch = originalFetch;
      global.alert = originalAlert;
    }
  });
  it('does not restore saved settings when remember is off', async () => {
    createGameSettingsStorage.save(createNewGameConfig());

    const wrapper = shallowMount(CreateGameForm, {
      ...globalConfig,
    });
    await wrapper.vm.$nextTick();

    expect(wrapper.vm.boards).deep.eq([BoardName.THARSIS]);
  });

  it('Venus Phase 2 replaces the Alt. Venus board option', async () => {
    const wrapper = shallowMount(CreateGameForm, {
      ...globalConfig,
    });
    const model = wrapper.vm as unknown as CreateGameModel;
    model.expansions.venus = true;
    model.altVenusBoard = true;
    await wrapper.vm.$nextTick();
    expect(wrapper.find('#altVenusBoard-checkbox').exists()).is.true;

    model.expansions.venusphase2 = true;
    await wrapper.vm.$nextTick();
    expect(wrapper.find('#altVenusBoard-checkbox').exists()).is.false;
    expect(model.altVenusBoard).is.false;
  });

  it('Giga Turmoil and Agendas sit under Turmoil, and Giga Turmoil turns the agendas on', async () => {
    const wrapper = shallowMount(CreateGameForm, {
      ...globalConfig,
    });
    const model = wrapper.vm as unknown as CreateGameModel;
    model.expansions.turmoil = false;
    await wrapper.vm.$nextTick();
    expect(wrapper.find('#gigaTurmoil-checkbox').exists()).is.false;
    expect(wrapper.find('#politicalAgendas-checkbox').exists()).is.false;

    model.expansions.turmoil = true;
    await wrapper.vm.$nextTick();
    const agendas = wrapper.find('#politicalAgendas-checkbox');
    expect(agendas.exists()).is.true;
    expect((agendas.element as HTMLInputElement).checked).is.false;
    expect((agendas.element as HTMLInputElement).disabled).is.false;

    model.gigaTurmoil = true;
    await wrapper.vm.$nextTick();
    expect(model.politicalAgendasExtension).eq('Chairman');
    expect((agendas.element as HTMLInputElement).checked).is.true;
    expect((agendas.element as HTMLInputElement).disabled).is.true;
  });

  it('Industries, Domes and Wilderness and Postludes are in the options column, in that order, under the board', () => {
    const wrapper = shallowMount(CreateGameForm, {
      ...globalConfig,
    });
    const columns = wrapper.findAll('.create-game-page-column');
    const options = columns.find((column) => column.find('h4').text() === 'Options')!;
    const ids = options.findAll('input[type="checkbox"]').map((input) => input.attributes('id'));
    expect(ids.slice(0, 3)).deep.eq(['industries-checkbox', 'domesWilderness-checkbox', 'postludes-checkbox']);
  });

  it('"Expansions" and "Fan Expansions" head their columns, each starting with an All button', async () => {
    const wrapper = shallowMount(CreateGameForm, {
      ...globalConfig,
    });
    await wrapper.vm.$nextTick();
    const grid = wrapper.find('.create-game-expansions-grid');
    const children = Array.from(grid.element.children).filter((child) => child.tagName !== 'INPUT');
    expect(children[0].tagName).eq('H4');
    expect(children[0].textContent).eq('Expansions');
    expect(children[1].classList.contains('create-game-expansions-official')).is.true;
    expect(children[2].tagName).eq('H4');
    expect(children[2].textContent).eq('Fan Expansions');
    expect(children[3].getAttribute('for')).eq('allFanExpansions-checkbox');
  });

  it('the fan All button ticks and unticks every fan-made expansion in the list', async () => {
    const wrapper = shallowMount(CreateGameForm, {
      ...globalConfig,
    });
    const model = wrapper.vm as unknown as CreateGameModel;
    const all = wrapper.find('#allFanExpansions-checkbox');
    await all.setValue(true);
    expect(model.expansions.ares).is.true;
    expect(model.expansions.eternity).is.true;
    expect(model.expansions.mercury).is.true;
    // Options-column modules are left alone.
    expect(model.expansions.industries).is.false;
    expect((all.element as HTMLInputElement).checked).is.true;

    await all.setValue(false);
    expect(model.expansions.ares).is.false;
    expect(model.expansions.mercury).is.false;
    // The official expansions that fan ones turned on stay on.
    expect(model.expansions.colonies).is.true;
  });

  it('the expansions list wraps into columns of the size set by expansionRows', async () => {
    const wrapper = shallowMount(CreateGameForm, {
      ...globalConfig,
    });
    await wrapper.vm.$nextTick();
    const grid = wrapper.find('.create-game-expansions-grid');
    expect(grid.exists()).is.true;
    expect(wrapper.vm.expansionRows).is.at.least(6);
    expect(grid.attributes('style')).includes(`--expansion-rows: ${wrapper.vm.expansionRows}`);
  });

  it('solo games ignore the milestone and award settings', async () => {
    const wrapper = shallowMount(CreateGameForm, {
      ...globalConfig,
    });
    const model = wrapper.vm as unknown as CreateGameModel;
    model.playersCount = 1;
    model.goals = {...model.goals, type: 'manual', selected: {milestones: ['Terraformer'], awards: []}};
    expect(wrapper.vm.hasBlockingValidationErrors).is.false;
    const config: NewGameConfig | undefined = await wrapper.vm.serializeSettings();
    expect(config?.randomMA).eq(RandomMAOptionType.NONE);
    expect(config?.customMA).is.undefined;
  });

  it('validates the form settings', () => {
    expect(validateTwoPlayerGame((model) => model.customCorporations = cardNames(3)).notEnoughCorporations).eq(4);
    expect(validateTwoPlayerGame((model) => model.customCorporations = cardNames(4)).notEnoughCorporations).eq(0);
  });

  it('ignores unknown colony names when validating', () => {
    const errors = validateTwoPlayerGame((model) => model.customColonies = ['Unknown Colony' as ColonyName]);
    expect(errors.coloniesMissingExpansions).deep.eq([]);
  });

  it('validates hand-picked milestones and awards against the expansions', () => {
    const errors = validateTwoPlayerGame((model) => {
      model.expansions.turmoil = false;
      model.goals = {...model.goals, type: 'manual', selected: {milestones: ['Terraformer'], awards: ['Banker', 'Politician']}};
    });
    expect(errors.milestonesMissingExpansions).is.false;
    expect(errors.awardsMissingExpansions).is.true;
  });

  it('disables Create game when there is a blocking error', async () => {
    const wrapper = shallowMount(CreateGameForm, {
      ...globalConfig,
    });
    const createGameButton = () => wrapper.findAllComponents({name: 'AppButton'}).find((button) => button.props('title') === 'Create game');
    expect(createGameButton()?.props('disabled')).is.false;
    expect(wrapper.find('.create-game-custom-preludes-warning').exists()).is.false;

    wrapper.vm.playersCount = 2;
    wrapper.vm.customCorporations = cardNames(3);
    await wrapper.vm.$nextTick();

    expect(createGameButton()?.props('disabled')).is.true;
    expect(wrapper.find('.create-game-custom-preludes-warning').exists()).is.true;
  });

  for (const run of [
    {expansion: 'deltaProject', expected: false},
    {expansion: 'prelude2', expected: true},
  ]) {
    it('updates the Prelude checkbox when enabling an expansion ' + JSON.stringify(run), async () => {
      const wrapper = shallowMount(CreateGameForm, {
        ...globalConfig,
      });
      const prelude = wrapper.get<HTMLInputElement>('#prelude-checkbox');
      expect(prelude.element.checked).eq(false);

      const expansion = wrapper.get<HTMLInputElement>(`#${run.expansion}-checkbox`);
      await expansion.setValue(true);

      expect(expansion.element.checked).eq(true);
      expect(prelude.element.checked).eq(run.expected);
    });
  }

  it('replaces a cleared escape velocity field with its default', async () => {
    const wrapper = shallowMount(CreateGameForm, {
      ...globalConfig,
    });
    const model = wrapper.vm as unknown as CreateGameModel;
    model.playersCount = 2;
    model.escapeVelocityMode = true;
    model.escapeVelocityThreshold = 35;
    // A cleared number input binds as an empty string.
    model.escapeVelocityPeriod = '' as unknown as number;
    const config: NewGameConfig | undefined = await wrapper.vm.serializeSettings();
    expect(config?.escapeVelocity).deep.eq({
      thresholdMinutes: 35,
      bonusSectionsPerAction: 2,
      penaltyPeriodMinutes: 2,
      penaltyVPPerPeriod: 1,
    });
  });
});
