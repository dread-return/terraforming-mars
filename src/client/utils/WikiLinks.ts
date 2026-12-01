import {GameModule} from '@/common/cards/GameModule';
import {rulesUrl} from '@/common/rules/RulesPages';

export const WIKI = 'https://github.com/terraforming-mars/terraforming-mars/wiki';

export const RULEBOOK_URLS: Record<GameModule, string> = {
  base: `${WIKI}/Rulebooks`,
  corpera: `${WIKI}/Rulebooks`,
  venus: `${WIKI}/Rulebooks`,
  prelude: `${WIKI}/Rulebooks`,
  colonies: `${WIKI}/Rulebooks`,
  turmoil: `${WIKI}/Rulebooks`,
  promo: `${WIKI}/Variants#promo-cards`,
  prelude2: `${WIKI}/Rulebooks`,
  ares: `${WIKI}/Ares`,
  community: `${WIKI}/Community`,
  moon: `${WIKI}/The-Moon`,
  pathfinders: `${WIKI}/Pathfinders`,
  ceo: `${WIKI}/CEOs`,
  starwars: `${WIKI}/StarWars`,
  underworld: `${WIKI}/Underworld`,
  deltaProject: `${WIKI}/Delta-Project`,
  betterments: 'https://boardgamegeek.com/thread/2293920/terraforming-mars-giga-expansion-ares-pathfinder-b',
  robantilles: 'https://boardgamegeek.com/thread/2293920/terraforming-mars-giga-expansion-ares-pathfinder-b',
  solaris: 'https://boardgamegeek.com/thread/2293920/terraforming-mars-giga-expansion-ares-pathfinder-b',
  idesofmars: 'https://boardgamegeek.com/thread/2293920/terraforming-mars-giga-expansion-ares-pathfinder-b',
  nuclear: 'https://boardgamegeek.com/thread/2293920/terraforming-mars-giga-expansion-ares-pathfinder-b',
  venusphase2: 'https://boardgamegeek.com/thread/2293920/terraforming-mars-giga-expansion-ares-pathfinder-b',
  eternity: 'https://boardgamegeek.com/thread/2680823/tm-eternity-cards-expansion',
  industries: 'https://boardgamegeek.com/thread/2293920/terraforming-mars-giga-expansion-ares-pathfinder-b',
  highorbit: 'https://boardgamegeek.com/thread/2067254/high-orbit-space-infrastructure-fan-full-deck-expa',
  mercury: 'https://boardgamegeek.com/thread/2293920/terraforming-mars-giga-expansion',
  epic: 'https://boardgamegeek.com/thread/2293920/terraforming-mars-giga-expansion-ares-pathfinder-b',
  postludes: 'https://boardgamegeek.com/thread/2297598/postlude-new-standard-projects-or-special-projects',
  // French Open: this fork's rules page (assets/rules/french-open.md).
  frenchopen: rulesUrl('french-open'),
};

export const WIKI_URLS = {
  changelog: `${WIKI}/Changelog`,
  aresExtreme: `${WIKI}/Ares-Extreme`,
  alternativeVenusBoard: `${WIKI}/Alternative-Venus-Board`,
  moonStandardProjectVariant: `${WIKI}/Variants#moon-standard-project-variant`,
  escapeVelocity: `${WIKI}/Escape-Velocity`,
  worldGovernmentTerraforming: `${WIKI}/Variants#world-government-terraforming`,
  trSoloMode: `${WIKI}/Variants#tr-solo-mode`,
  allowUndo: `${WIKI}/Variants#allow-undo`,
  merger: `${WIKI}/Variants#Merger`,
  randomizeBoardTiles: `${WIKI}/Variants#randomize-board-tiles`,
  setPredefinedGame: `${WIKI}/Variants#set-predefined-game`,
  removeNegativeGlobalEvents: `${WIKI}/Variants#remove-negative-global-events`,
  initialDraft: `${WIKI}/Variants#initial-draft`,
  randomMilestonesAndAwards: `${WIKI}/Variants#random-milestones-and-awards`,
  venusTerraforming: `${WIKI}/Variants#venus-terraforming`,
  showRealtimeVP: `${WIKI}/Variants#show-real-time-vp`,
  fastMode: `${WIKI}/Variants#fast-mode`,
  beginnerCorporation: `${WIKI}/Variants#beginner-corporation`,
  trBoost: `${WIKI}/Variants#tr-boost`,
  customPreludes: `${WIKI}/FAQ#custom-prelude-lists`,
  // Fan expansion rules pages of this fork (assets/rules).
  gigaTurmoil: rulesUrl('giga-turmoil'),
  frenchOpen: rulesUrl('french-open'),
} as const;
