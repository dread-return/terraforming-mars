import {BoardName} from '../boards/BoardName';

/**
 * The fan expansion rules pages shown at /rules?page=<slug>. Each page is the markdown file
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
};

export const RULES_PAGES: ReadonlyArray<RulesPage> = [
  {slug: 'giga-turmoil', title: 'Giga Turmoil', icon: 'turmoil'},
  {slug: 'crises', title: 'Crises', icon: 'turmoil'},
  {slug: 'mercury-vs-mars', title: 'Mercury vs Mars', icon: 'mercury'},
  {slug: 'french-open', title: 'French Open', icon: 'frenchopen'},
  {slug: 'postludes', title: 'Postludes', icon: 'postludes'},
  {slug: 'individual-tracks', title: 'Individual Tracks'},
  {slug: 'epic-corporations', title: 'Epic Corporations', icon: 'epic'},
  {slug: 'corporate-betterments', title: 'Corporate Betterments', icon: 'betterments'},
  {slug: 'rob-antilles', title: 'Rob Antilles', icon: 'robantilles'},
  {slug: 'solaris', title: 'Solaris', icon: 'solaris'},
  {slug: 'ides-of-mars', title: 'Ides of Mars', icon: 'idesofmars'},
  {slug: 'venus-phase-2', title: 'Venus Phase 2', icon: 'venusphase2'},
  {slug: 'nuclear', title: 'Nuclear', icon: 'nuclear'},
  {slug: 'eternity', title: 'Eternity', icon: 'eternity'},
  {slug: 'high-orbit', title: 'High Orbit', icon: 'highorbit'},
  {slug: 'industries', title: 'Industries', icon: 'industries'},
  {slug: 'domes-wilderness', title: 'Domes and Wilderness', icon: 'domeswilderness'},
  {slug: 'merger-and-trade-fleet', title: 'Merger and Trade Fleet'},
  {slug: 'epic-variants', title: 'Epic Variants'},
  {slug: 'giga-board', title: 'GIGA Board'},
  {slug: 'legacy-of-mars', title: 'Legacy of Mars Boards'},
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
