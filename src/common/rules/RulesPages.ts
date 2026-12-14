import {BoardName} from '../boards/BoardName';

/**
 * The fan expansion rules pages shown at /rules?page=<slug>. /rules itself is the "What's new" landing
 * page: these pages by group, then assets/rules/whats-new.md (the changes that have no page of their own). Each page is the markdown file
 * assets/rules/<slug>.md. They follow the layout of the official project's wiki pages
 * (e.g. https://github.com/terraforming-mars/terraforming-mars/wiki/Pathfinders), and say how
 * each expansion is played in this fork where it differs from the printed rules.
 */
export type RulesPage = {
  readonly slug: string;
  /** Page title, shown in the sidebar and the Help page. */
  readonly title: string;
  /** Suffix of the expansion icon class, `expansion-icon-<icon>`. Options without an icon of their own leave it out. */
  readonly icon?: string;
  /** Where the page is listed on the "What's new" landing page (/rules). */
  readonly group: RulesGroup;
  /** One line for the landing page. */
  readonly summary: string;
};

export type RulesGroup = 'expansion' | 'cards' | 'option' | 'board';

/** The landing page's sections, in order. */
export const RULES_GROUPS: ReadonlyArray<{readonly group: RulesGroup, readonly title: string}> = [
  {group: 'expansion', title: 'New expansions'},
  {group: 'cards', title: 'New card packs'},
  {group: 'option', title: 'New options and variants'},
  {group: 'board', title: 'New boards'},
];

export const RULES_PAGES: ReadonlyArray<RulesPage> = [
  {slug: 'giga-turmoil', title: 'Giga Turmoil', icon: 'turmoil', group: 'expansion',
    summary: 'Six new parties, a choice of bonuses and policies, and chairman rewards; the parties are drafted each game.'},
  {slug: 'crises', title: 'Crises', icon: 'turmoil', group: 'option',
    summary: 'A Turmoil add-on: 12 crisis cards hidden in the global events that block things until the players fight them off.'},
  {slug: 'mercury-vs-mars', title: 'Mercury vs Mars', icon: 'mercury', group: 'expansion',
    summary: 'Acts that players build together or race for, assets, and Mercury\'s own track, board, colonies and cards.'},
  {slug: 'french-open', title: 'French Open', icon: 'frenchopen', group: 'cards',
    summary: 'Cards designed by winners of the French championship.'},
  {slug: 'postludes', title: 'Postludes', icon: 'postludes', group: 'expansion',
    summary: 'Upgrades for your cities, greeneries and oceans, earned by terraforming.'},
  {slug: 'individual-tracks', title: 'Individual Tracks', group: 'option',
    summary: 'Your own oxygen, temperature, ocean and city tracks, with rewards along the way and VP for the leaders.'},
  {slug: 'epic-corporations', title: 'Epic Corporations', icon: 'epic', group: 'cards',
    summary: '233 fan corporations, each with its own twist.'},
  {slug: 'corporate-betterments', title: 'Corporate Betterments', icon: 'betterments', group: 'cards',
    summary: '50 project cards, many of which share their payouts with your opponents.'},
  {slug: 'rob-antilles', title: 'Rob Antilles', icon: 'robantilles', group: 'cards',
    summary: '67 project cards with 8 special tiles and Martian landmarks.'},
  {slug: 'solaris', title: 'Solaris', icon: 'solaris', group: 'cards',
    summary: 'The Galactic tag, huge Galactic action cards, fighters and the Omegalaxy corporation.'},
  {slug: 'ides-of-mars', title: 'Ides of Mars', icon: 'idesofmars', group: 'cards',
    summary: '61 project cards of business and intrigue: budgets, spies, pirates and takeovers.'},
  {slug: 'venus-phase-2', title: 'Venus Phase 2', icon: 'venusphase2', group: 'expansion',
    summary: 'A Venus map to build on, three new standard projects and 44 Venus cards.'},
  {slug: 'nuclear', title: 'Nuclear', icon: 'nuclear', group: 'expansion',
    summary: 'The radioactive tag, radiation and a shared contamination track.'},
  {slug: 'eternity', title: 'Eternity', icon: 'eternity', group: 'cards',
    summary: 'A big fan set of project cards, preludes (some count as two) and corporations.'},
  {slug: 'high-orbit', title: 'High Orbit', icon: 'highorbit', group: 'expansion',
    summary: 'Satellites, stations and habitats built in orbit, bought with titanium from a shared market.'},
  {slug: 'industries', title: 'Industries', icon: 'industries', group: 'expansion',
    summary: 'Seven new standard projects that build industry tiles and spread resources around them.'},
  {slug: 'domes-wilderness', title: 'Domes and Wilderness', icon: 'domeswilderness', group: 'option',
    summary: 'Upgrade your cities with domes and your greeneries with wilderness.'},
  {slug: 'merger-and-trade-fleet', title: 'Merger and Trade Fleet', group: 'option',
    summary: 'Merger and Merger+2P give everyone a second corporation; a standard project buys extra trade fleets.'},
  {slug: 'epic-variants', title: 'Epic Variants', group: 'option',
    summary: 'Small rules from the Epic rulebook: extra oceans, heat as M€, turn order by passing and glaciers.'},
  {slug: 'giga-board', title: 'GIGA Board', group: 'board',
    summary: 'A huge Mars with twice the steps on every global parameter, 21 oceans and 10 milestones and awards.'},
  {slug: 'legacy-of-mars', title: 'Legacy of Mars Boards', group: 'board',
    summary: 'The four mission boards from The Legacy of Mars: Mars, Ganymede, Medea and Proxima.'},
];

/** The rules page (and section) for a board that has one of our pages, else undefined. */
export function boardRulesUrl(boardName: BoardName): string | undefined {
  switch (boardName) {
  case BoardName.GIGA:
    return rulesUrl('giga-board');
  case BoardName.LEGACY_MARS:
    return rulesUrl('legacy-of-mars') + '#mission-1-mars';
  case BoardName.LEGACY_GANYMEDE:
    return rulesUrl('legacy-of-mars') + '#mission-2-ganymede';
  case BoardName.LEGACY_MEDEA:
    return rulesUrl('legacy-of-mars') + '#mission-3-medea';
  case BoardName.LEGACY_PROXIMA:
    return rulesUrl('legacy-of-mars') + '#mission-4-proxima';
  default:
    return undefined;
  }
}

export function rulesUrl(slug: string): string {
  return `/rules?page=${slug}`;
}

export function rulesPage(slug: string | null | undefined): RulesPage | undefined {
  return RULES_PAGES.find((p) => p.slug === slug);
}

/** Lowercase words joined by dashes, like GitHub's heading anchors. */
export function headingId(text: string): string {
  return text.toLowerCase().trim().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s+/g, '-');
}
