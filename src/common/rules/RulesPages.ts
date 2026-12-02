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
  {slug: 'mercury-vs-mars', title: 'Mercury vs Mars', icon: 'mercury'},
  {slug: 'french-open', title: 'French Open', icon: 'frenchopen'},
  {slug: 'postludes', title: 'Postludes', icon: 'postludes'},
  {slug: 'individual-tracks', title: 'Individual Tracks'},
  {slug: 'venus-phase-2', title: 'Venus Phase 2', icon: 'venusphase2'},
  {slug: 'nuclear', title: 'Nuclear', icon: 'nuclear'},
  {slug: 'high-orbit', title: 'High Orbit', icon: 'highorbit'},
  {slug: 'industries', title: 'Industries', icon: 'industries'},
  {slug: 'domes-wilderness', title: 'Domes and Wilderness', icon: 'domeswilderness'},
  {slug: 'merger-and-trade-fleet', title: 'Merger and Trade Fleet'},
];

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
