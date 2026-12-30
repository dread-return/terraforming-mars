import {GameOptionsModel} from '@/common/models/GameOptionsModel';
import {BoardName, LEGACY_BOARDS} from '@/common/boards/BoardName';
import {Expansion} from '@/common/cards/GameModule';
import {EXPANSION_ICONS} from '@/client/utils/expansionIcons';
import {GLACIER_BOARDS} from '@/common/boards/legacyMaps';
import {rulesUrl} from '@/common/rules/RulesPages';

/**
 * The quick reference (the "?" at the bottom right of the game page): a few plain reminders for every expansion and
 * option in this game, so a player new to one can follow it (Leo, 2026-12-16). Longer rules are on the help pages.
 */
export type QuickReferenceEntry = {
  id: string,
  title: string,
  /** Icon class(es) for the symbol shown beside the title, if the entry has one. */
  icon?: string,
  /** Short, plain sentences. */
  reminders: ReadonlyArray<string>,
  /** The full rules, if this game has a page for them. */
  rules?: string,
  /** Whether the entry applies to a game with these options. */
  inGame: (options: GameOptionsModel) => boolean,
};

function expansion(id: Expansion, title: string, reminders: ReadonlyArray<string>, rules?: string): QuickReferenceEntry {
  return {id, title, icon: EXPANSION_ICONS[id], reminders, rules, inGame: (o) => o.expansions[id] === true};
}

export const QUICK_REFERENCE: ReadonlyArray<QuickReferenceEntry> = [
  expansion('corpera', 'Corporate Era', [
    'More corporations and cards. Nobody starts with production: you build your economy from your cards.',
  ]),
  expansion('prelude', 'Prelude', [
    'Everyone starts with 2 preludes: free cards played before the first generation to get going faster.',
  ]),
  expansion('prelude2', 'Prelude 2', [
    'More preludes, corporations and project cards, including ones that work with other players.',
  ]),
  expansion('venus', 'Venus Next', [
    'A fourth global parameter: Venus, raised by Venus cards and floaters. Each raise gives 1 TR.',
    'Venus has to be finished too before the game can end.',
    'Floaters (on cards) can often pay for raising Venus.',
  ]),
  expansion('colonies', 'Colonies', [
    'Build colonies on moons around the board, and send trade fleets to collect from them each generation.',
    'Trading: 9 M€, 3 energy or 3 titanium. Each colony owner on that moon gets a bonus when anyone trades there.',
  ]),
  expansion('turmoil', 'Turmoil', [
    'Parties vote each generation; the ruling party gives a bonus at the change of government and a policy that lasts all generation.',
    'Send delegates (Lobby once free, then 5 M€) to influence who rules. The chairman gets 1 TR.',
    'Everyone loses 1 TR at the end of each generation, then a global event happens.',
    'The ruling party, its bonus and its policy are repeated in the log at the start of each generation.',
  ]),
  {
    id: 'giga-turmoil', title: 'Giga Turmoil', icon: EXPANSION_ICONS.turmoil, rules: rulesUrl('giga-turmoil'),
    inGame: (o) => o.gigaTurmoil === true,
    reminders: [
      '12 parties exist; 6 were drafted at the start. Only those can rule.',
      'The new chairman picks the ruling party\'s bonus and policy, and takes a reward from the chairman wheel instead of 1 TR.',
      'Hover over a party\'s bonus or policy symbol to read it.',
    ],
  },
  {
    id: 'crises', title: 'Crises', icon: EXPANSION_ICONS.turmoil, rules: rulesUrl('crises'),
    inGame: (o) => o.crises === true,
    reminders: [
      'Crisis cards are hidden among the global events. When one comes up it blocks something (a tile, a tag, a parameter) until it is gone.',
      'Fight a crisis as an action: pay its cost to put a cube on it and gain 1 TR. Each generation it also gets a silver cube.',
      'It goes away once it holds one cube per player.',
    ],
  },
  {
    id: 'draft', title: 'Drafting',
    inGame: (o) => o.draftVariant === true || o.initialDraftVariant === true,
    reminders: ['When cards are dealt, keep 1 and pass the rest to the next player, until all are picked. Then buy the ones you want.'],
  },
  {
    id: 'wgt', title: 'World Government Terraforming',
    inGame: (o) => o.solarPhaseOption === true,
    reminders: ['After each production phase, the first player raises a global parameter of their choice for free (nobody gets TR for it).'],
  },
  expansion('promo', 'Promos', ['Extra cards and corporations from the official promo packs.']),
  expansion('ares', 'Ares', [
    'Every tile shows an adjacency bonus: build next to it to collect, and its owner gets 1 M€.',
    'Hazards (dust storms, erosions) cost you to build next to and can get worse as the game goes on.',
  ]),
  expansion('community', 'Community', ['Fan-made corporations and cards from the official project\'s community.']),
  expansion('moon', 'The Moon', [
    'Build habitats, mines and roads on the Moon. Each raises one of its three rates (habitat, mining, logistics).',
    'The Moon has to be finished too before the game can end.',
    'Its standard projects are under "The Moon" in the standard projects.',
  ]),
  expansion('pathfinders', 'Pathfinders', [
    'Planetary tracks: playing a Venus, Earth, Mars, Jovian or Moon tag moves that track; reaching a reward spot pays you (and sometimes everyone).',
  ]),
  expansion('ceo', 'CEOs', ['Everyone has a CEO card: an ability or a one-time action you choose when to use.']),
  expansion('starwars', 'Star Wars', ['A handful of fan cards themed on Star Wars.']),
  expansion('underworld', 'Underworld', [
    'Excavate under Mars to claim underground resource tokens. Some actions add corruption, which costs you VP.',
  ]),
  expansion('deltaProject', 'Delta Project', [
    'Everyone has the Delta Project card. Spend energy to move up its track; each step needs the matching tags. You gain what\'s next to your position.',
  ]),
  expansion('extras', 'Extras', ['The Dutch Open cards (Floyd Continuum, New Holland, Polder Tech Dutch, Quantum Research), which the official game moved out of Promos.']),
  expansion('betterments', 'Corporate Betterments', ['A card pack: many cards reward one kind of tag, and some share their payout with the other players.'], rulesUrl('corporate-betterments')),
  expansion('robantilles', 'Rob Antilles', ['A card pack with special tiles: build next to one to collect its bonus, and its owner gets 1 M€.'], rulesUrl('rob-antilles')),
  expansion('solaris', 'Solaris', [
    'The Galactic tag. Huge Galactic cards terraform Mars from space every generation and score 3 VP per Galactic tag.',
  ], rulesUrl('solaris')),
  expansion('idesofmars', 'Ides of Mars', ['A card pack of business and intrigue: spies, pirates, takeovers, extra or skipped turns.'], rulesUrl('ides-of-mars')),
  expansion('nuclear', 'Nuclear', [
    'Every radioactive tag played moves the shared contamination track up. Some steps make that player place a Nuclear Zone or give radiation.',
    'Radiation is a card resource.',
  ], rulesUrl('nuclear')),
  expansion('venusphase2', 'Venus Phase 2', [
    'Venus is a map you build on. Every Venus tile raises Venus 1 step.',
    'Its 3 standard projects are under "Venus" in the standard projects; floaters pay 3 M€ each for them. No Air Scrapping.',
  ], rulesUrl('venus-phase-2')),
  expansion('eternity', 'Eternity', [
    'A big card set. Some preludes count as two: playing one makes you give up another prelude.',
    'Some cards pay with energy, play after passing, or copy other cards.',
  ], rulesUrl('eternity')),
  expansion('industries', 'Industries', [
    'Seven extra standard projects (under "Industries" at the bottom of the standard projects) build industry tiles and raise one production.',
    'You need more power tags than industries you own.',
  ], rulesUrl('industries')),
  {
    id: 'domes-wilderness', title: 'Domes and Wilderness', icon: 'expansion-icon-domeswilderness', rules: rulesUrl('domes-wilderness'),
    inGame: (o) => o.domesWilderness === true,
    reminders: [
      'Two standard projects upgrade one of your plain cities to a dome or a plain greenery to a wilderness.',
      'An upgraded tile counts twice for cards and effects, but once for scoring.',
    ],
  },
  {
    id: 'individual-tracks', title: 'Individual tracks', rules: rulesUrl('individual-tracks'),
    inGame: (o) => o.individualTracks === true,
    reminders: [
      'Each player has their own oxygen, temperature, ocean and city track. You move when you raise a parameter or place a city.',
      'Reward spots pay once; the leader of each track gets a resource every generation and 3 VP at the end.',
    ],
  },
  expansion('postludes', 'Postludes', [
    'Earned from the individual tracks, 25 and 35 TR, generation 7 and funding awards: keep 1 of 4.',
    'Play one on top of a tile to upgrade it: any city of yours without a dome, your own plain greenery, or a plain ocean.',
  ], rulesUrl('postludes')),
  expansion('highorbit', 'High Orbit', [
    'The Infrastructures action buys silver cards with titanium only. You need more space tags than infrastructure tags.',
    'Only one player can buy from each section per generation, and buying ends your turn.',
  ], rulesUrl('high-orbit')),
  expansion('mercury', 'Mercury vs Mars', [
    'Acts: Treaties you build with a partner (they must agree) and Rivalries you race another player to finish.',
    'Assets go straight into your Acts. You\'re asked to start an Act before your first action each generation.',
  ], rulesUrl('mercury-vs-mars')),
  expansion('epic', 'Epic Corporations', ['233 fan corporations, each with its own twist. Read yours carefully.'], rulesUrl('epic-corporations')),
  expansion('frenchopen', 'French Open', ['Cards designed by winners of the French championship.'], rulesUrl('french-open')),
  {
    id: 'merger', title: 'Merger', rules: rulesUrl('merger-and-trade-fleet'),
    inGame: (o) => o.twoCorpsVariant === true || o.mergerPlus2P === true,
    reminders: [
      'Everyone gets the Merger prelude: play it to add a second corporation.',
      'Play Merger before a prelude that counts as two, or that prelude may make you give Merger up.',
    ],
  },
  {
    id: 'trade-fleet', title: 'Trade Fleet standard project', icon: EXPANSION_ICONS.colonies, rules: rulesUrl('merger-and-trade-fleet'),
    inGame: (o) => o.coloniesTradeFleetProject === true && o.expansions.colonies === true,
    reminders: ['A standard project buys an extra trade fleet: 20, 25, then 30 M€.'],
  },
  {
    id: 'extra-oceans', title: 'Extra oceans', rules: rulesUrl('epic-variants'),
    inGame: (o) => o.extraOceans === true,
    reminders: ['Oceans can still be placed after the last one, for their bonuses, but give no TR.'],
  },
  {
    id: 'heat-max', title: 'Heat as M€ at max temperature', rules: rulesUrl('epic-variants'),
    inGame: (o) => o.heatAtMaxTemperature === true,
    reminders: ['Once the temperature is maxed, everyone can spend heat as M€.'],
  },
  {
    id: 'pass-order', title: 'Turn order by passing', rules: rulesUrl('epic-variants'),
    inGame: (o) => o.passOrder === true,
    reminders: ['From generation 2, the first to pass plays first next generation, and so on.'],
  },
  {
    id: 'glaciers', title: 'Glaciers', rules: rulesUrl('epic-variants'),
    inGame: (o) => o.epicGlaciers === true || GLACIER_BOARDS.includes(o.boardName),
    reminders: [
      'Oceans placed below 0 °C are glaciers. A glacier is an ocean in every way.',
      'Raising the temperature to 0 °C or more melts glaciers.',
    ],
  },
  {
    id: 'giga-board', title: 'GIGA board', rules: rulesUrl('giga-board'),
    inGame: (o) => o.boardName === BoardName.GIGA,
    reminders: ['A huge Mars: every global parameter has twice the steps, 21 oceans, and 10 milestones and 10 awards.'],
  },
  {
    id: 'legacy', title: 'Legacy of Mars board', rules: rulesUrl('legacy-of-mars'),
    inGame: (o) => LEGACY_BOARDS.includes(o.boardName),
    reminders: ['A mission board from The Legacy of Mars with its own twist (glaciers, radiation, orbits...). See its rules page.'],
  },
];

/** The reminders for this game, in the order above. */
export function quickReferenceFor(options: GameOptionsModel): Array<QuickReferenceEntry> {
  return QUICK_REFERENCE.filter((entry) => entry.inGame(options));
}
