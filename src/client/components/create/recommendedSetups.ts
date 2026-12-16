import {GoalSettings} from './goals/types';
import {BoardName} from '@/common/boards/BoardName';
import {Expansion} from '@/common/cards/GameModule';
import {AgendaStyle} from '@/common/turmoil/Types';

/**
 * Recommended setups for the create-game form (Leo, 2026-12-16): with everything on, the game is overwhelming, so
 * these tick a sensible group of expansions and options in one click. Every expansion is in at least one of them,
 * alongside others. They can be changed by hand afterwards like any other choice.
 */
export type SetupOptions = {
  gigaTurmoil: boolean,
  crises: boolean,
  politicalAgendasExtension: AgendaStyle,
  aresExtremeVariant: boolean,
  domesWilderness: boolean,
  individualTracks: boolean,
  extraOceans: boolean,
  heatAtMaxTemperature: boolean,
  passOrder: boolean,
  epicGlaciers: boolean,
  mergerPlus2P: boolean,
  twoCorpsVariant: boolean,
  includeFanMA: boolean,
};

export type RecommendedSetup = {
  id: string,
  name: string,
  /** One or two plain sentences: what playing with it is like. */
  description: string,
  expansions: ReadonlyArray<Expansion>,
  options: Partial<SetupOptions>,
  /** Only the GIGA setup picks a board. The others keep the board chosen, unless it's the GIGA board. */
  board?: BoardName,
};

/** What a setup turns off unless it says otherwise. */
export const SETUP_OPTION_DEFAULTS: SetupOptions = {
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
  includeFanMA: false,
};

const OFFICIAL: ReadonlyArray<Expansion> = ['corpera', 'prelude', 'prelude2', 'venus', 'colonies', 'turmoil', 'promo'];

export const RECOMMENDED_SETUPS: ReadonlyArray<RecommendedSetup> = [
  {
    id: 'classic',
    name: 'Classic',
    description: 'Every official expansion, as printed. The best place to start.',
    expansions: OFFICIAL,
    options: {},
  },
  {
    id: 'more-cards',
    name: 'More cards, same rules',
    description: 'Hundreds of fan-made cards and corporations on top of the core game, with no new rules to learn.',
    expansions: ['corpera', 'prelude', 'venus', 'colonies', 'promo', 'extras', 'community', 'starwars', 'betterments', 'robantilles', 'solaris', 'idesofmars', 'eternity', 'frenchopen'],
    options: {},
  },
  {
    id: 'space-race',
    name: 'Space race',
    description: 'Build on Venus, the Moon and in orbit, and race along the planetary tracks. Lots of places to build; a longer game.',
    expansions: ['corpera', 'prelude', 'promo', 'venus', 'venusphase2', 'moon', 'colonies', 'pathfinders', 'highorbit', 'ceo'],
    options: {},
  },
  {
    id: 'politics',
    name: 'Politics',
    description: 'Twelve parties, crises, Mercury\'s Acts and the Delta Project: deals and rivalries with the other players.',
    expansions: ['corpera', 'prelude', 'prelude2', 'colonies', 'turmoil', 'mercury', 'deltaProject', 'ceo', 'promo'],
    options: {gigaTurmoil: true, crises: true, politicalAgendasExtension: 'Chairman'},
  },
  {
    id: 'rough-planet',
    name: 'Rough planet',
    description: 'Hazards, radiation, digging under the surface and heavy industry. Mars fights back.',
    expansions: ['corpera', 'prelude', 'venus', 'ares', 'nuclear', 'underworld', 'industries'],
    options: {aresExtremeVariant: true, domesWilderness: true},
  },
  {
    id: 'giga',
    name: 'GIGA',
    description: 'The big GIGA board with its own tracks, industries and postludes, the GIGA card packs and Giga Turmoil.',
    expansions: ['corpera', 'prelude', 'venus', 'venusphase2', 'colonies', 'turmoil', 'betterments', 'robantilles', 'solaris', 'idesofmars', 'nuclear', 'industries', 'postludes', 'highorbit'],
    options: {gigaTurmoil: true, politicalAgendasExtension: 'Chairman', individualTracks: true, includeFanMA: true},
    board: BoardName.GIGA,
  },
  {
    id: 'epic',
    name: 'Epic',
    description: 'Epic Corporations with the Epic rulebook\'s variants: extra oceans, heat as M€, passing order and glaciers.',
    expansions: ['corpera', 'epic', 'prelude', 'venus', 'colonies', 'turmoil', 'pathfinders'],
    options: {extraOceans: true, heatAtMaxTemperature: true, passOrder: true, epicGlaciers: true, domesWilderness: true, individualTracks: true, mergerPlus2P: true},
  },
  {
    id: 'everything',
    name: 'Everything (experts)',
    description: 'All of it but Underworld. For players who know every expansion already.',
    expansions: ['corpera', 'prelude', 'prelude2', 'venus', 'colonies', 'turmoil', 'promo', 'community', 'ares', 'moon', 'pathfinders', 'ceo', 'starwars',
      'deltaProject', 'extras', 'betterments', 'robantilles', 'solaris', 'idesofmars', 'nuclear', 'venusphase2', 'eternity', 'industries', 'postludes', 'highorbit',
      'mercury', 'epic', 'frenchopen'],
    options: {gigaTurmoil: true, crises: true, politicalAgendasExtension: 'Chairman', aresExtremeVariant: true, domesWilderness: true, individualTracks: true,
      mergerPlus2P: true, includeFanMA: true},
  },
];

/**
 * A random setup (Leo, 2026-12-16): the core (Corporate Era, Prelude) plus each other expansion with a 1-in-3 chance,
 * and a coin flip for the options of the expansions drawn. Everything can still be changed before starting.
 */
export function randomSetup(random: () => number = Math.random): RecommendedSetup {
  const core: Array<Expansion> = ['corpera', 'prelude'];
  const others = (Object.keys(EXPANSION_ORDER) as Array<Expansion>).filter((e) => !core.includes(e));
  const expansions = [...core, ...others.filter(() => random() < 1 / 3)];
  const has = (e: Expansion) => expansions.includes(e);
  const coin = () => random() < 0.5;
  const options: Partial<SetupOptions> = {};
  if (has('turmoil') && coin()) {
    options.gigaTurmoil = true;
    options.politicalAgendasExtension = 'Chairman';
  }
  if (has('turmoil') && coin()) {
    options.crises = true;
  }
  if (has('ares') && coin()) {
    options.aresExtremeVariant = true;
  }
  // Postludes need the individual tracks (the form ticks them too).
  options.individualTracks = has('postludes') || random() < 0.25;
  options.domesWilderness = random() < 0.25;
  return {
    id: 'random',
    name: 'Random',
    description: 'A random mix of expansions.',
    expansions,
    options,
  };
}

/** Every expansion, for the random setup (a Record so a new expansion can't be forgotten). */
const EXPANSION_ORDER: Record<Expansion, true> = {
  corpera: true, promo: true, venus: true, colonies: true, prelude: true, prelude2: true, turmoil: true, community: true,
  ares: true, moon: true, pathfinders: true, ceo: true, starwars: true, underworld: true, deltaProject: true, extras: true,
  betterments: true, robantilles: true, solaris: true, idesofmars: true, nuclear: true, venusphase2: true, eternity: true,
  industries: true, postludes: true, highorbit: true, mercury: true, epic: true, frenchopen: true,
};

/** The form's options the setups set. `includeFanMA` is not a form field: it is read from and written to `goals`. */
export type SetupTarget = Omit<SetupOptions, 'includeFanMA'> & {
  goals: GoalSettings,
  expansions: Record<Expansion, boolean>,
  boards: Array<BoardName>,
  draftVariant: boolean,
  initialDraft: boolean,
  preludeDraftVariant: boolean | undefined,
  ceosDraftVariant: boolean | undefined,
};

/** Sets `form`'s expansions, options and (for GIGA) board to `setup`. Every setup drafts everything. */
export function applySetup(setup: RecommendedSetup, form: SetupTarget): void {
  for (const key of Object.keys(form.expansions) as Array<Expansion>) {
    form.expansions[key] = setup.expansions.includes(key);
  }
  const {includeFanMA, ...options} = {...SETUP_OPTION_DEFAULTS, ...setup.options};
  for (const key of Object.keys(options) as Array<keyof typeof options>) {
    (form as Record<keyof typeof options, unknown>)[key] = options[key];
  }
  // Fan milestones and awards: random goals drawn from the official and fan maps' goals.
  if (includeFanMA) {
    form.goals = {...form.goals, type: 'random', random: {pool: 'maps-fan', randomness: 'limited'}};
  } else if (usesFanGoals(form)) {
    form.goals = {...form.goals, random: {...form.goals.random, pool: 'maps'}};
  }
  if (setup.board !== undefined) {
    form.boards = [setup.board];
  } else if (form.boards.includes(BoardName.GIGA)) {
    form.boards = [BoardName.THARSIS];
  }
  form.draftVariant = true;
  form.initialDraft = true;
  form.preludeDraftVariant = true;
  form.ceosDraftVariant = true;
}

/** True when `form` draws random milestones and awards that include the fan maps'. */
function usesFanGoals(form: SetupTarget): boolean {
  return form.goals.type === 'random' && form.goals.random.pool === 'maps-fan';
}

/** The setup `form` matches exactly, if any (to highlight it). */
export function matchingSetup(form: SetupTarget): RecommendedSetup | undefined {
  return RECOMMENDED_SETUPS.find((setup) => {
    const expansions = (Object.keys(form.expansions) as Array<Expansion>).every((key) => form.expansions[key] === setup.expansions.includes(key));
    const {includeFanMA, ...options} = {...SETUP_OPTION_DEFAULTS, ...setup.options};
    return expansions && includeFanMA === usesFanGoals(form) &&
      (Object.keys(options) as Array<keyof typeof options>).every((key) => form[key] === options[key]);
  });
}
