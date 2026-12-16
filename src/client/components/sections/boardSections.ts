import {reactive} from 'vue';
import {GameModel} from '@/common/models/GameModel';
import {safeLocalStorage} from '@/client/utils/SafeLocalStorage';

/**
 * The parts of the game page that aren't maps: each can be folded away on the page (remembered between
 * visits) and opened over the page from the section dock (SectionDock.vue), wherever you have scrolled to.
 * In page order.
 */
export const SECTION_KEYS = ['milestones-awards', 'delta', 'contamination', 'turmoil', 'pathfinders', 'individual-tracks', 'colonies'] as const;
export type SectionKey = typeof SECTION_KEYS[number];

export type SectionInfo = {
  key: SectionKey,
  /** The section's name, in the header bar and the dock. */
  label: string,
  /** `section-icon--<icon>` in sections.less. */
  icon: string,
  /** The id of the section on the page, used by the jump menu and the keyboard shortcuts. */
  pageId: string,
};

export const SECTIONS: Record<SectionKey, SectionInfo> = {
  'milestones-awards': {key: 'milestones-awards', label: 'Milestones and awards', icon: 'milestones', pageId: 'shortkey-milestones-awards'},
  'delta': {key: 'delta', label: 'Delta Project', icon: 'delta', pageId: 'shortkey-deltaProject'},
  'contamination': {key: 'contamination', label: 'Contamination track', icon: 'contamination', pageId: 'shortkey-contamination'},
  'turmoil': {key: 'turmoil', label: 'Turmoil', icon: 'turmoil', pageId: 'shortkey-turmoil'},
  'pathfinders': {key: 'pathfinders', label: 'Planetary tracks', icon: 'pathfinders', pageId: 'shortkey-planetaryTracks'},
  'individual-tracks': {key: 'individual-tracks', label: 'Individual global parameter tracks', icon: 'individual', pageId: 'shortkey-individualTracks'},
  'colonies': {key: 'colonies', label: 'Colonies', icon: 'colonies', pageId: 'shortkey-colonies'},
};

/** Which of the sections this game shows, in page order. */
export function sectionsInGame(game: GameModel, playerCount: number): Array<SectionKey> {
  const present: Record<SectionKey, boolean> = {
    'milestones-awards': playerCount > 1,
    'delta': game.gameOptions.expansions.deltaProject === true,
    'contamination': game.contamination !== undefined,
    'turmoil': game.turmoil !== undefined,
    'pathfinders': game.gameOptions.expansions.pathfinders === true && game.pathfinders !== undefined,
    'individual-tracks': game.gameOptions.individualTracks === true,
    'colonies': game.colonies.length > 0,
  };
  return SECTION_KEYS.filter((key) => present[key]);
}

/** The section whose page id this is, if any. */
export function sectionForPageId(id: string): SectionKey | undefined {
  return SECTION_KEYS.find((key) => SECTIONS[key].pageId === id);
}

const STORAGE_KEY = 'collapsed_sections';

function load(): Array<SectionKey> {
  const stored = safeLocalStorage.getItem(STORAGE_KEY) ?? '';
  return stored.split(',').filter((key): key is SectionKey => (SECTION_KEYS as ReadonlyArray<string>).includes(key));
}

type SectionState = {
  /** Sections folded away on the page. */
  collapsed: Array<SectionKey>,
  /** The section open over the page from the dock, if any. Not remembered. */
  popped: SectionKey | undefined,
};

const state: SectionState = reactive({collapsed: load(), popped: undefined});

export function isCollapsed(key: SectionKey): boolean {
  return state.collapsed.includes(key);
}

export function setCollapsed(key: SectionKey, collapsed: boolean): void {
  const others = state.collapsed.filter((k) => k !== key);
  state.collapsed = collapsed ? [...others, key] : others;
  safeLocalStorage.setItem(STORAGE_KEY, state.collapsed.join(','));
}

/** Folds away (or opens) all of `keys` at once: the dock's "Fold all" button. */
export function setAllCollapsed(keys: ReadonlyArray<SectionKey>, collapsed: boolean): void {
  const others = state.collapsed.filter((k) => !keys.includes(k));
  state.collapsed = collapsed ? [...others, ...keys] : others;
  safeLocalStorage.setItem(STORAGE_KEY, state.collapsed.join(','));
}

export function toggleCollapsed(key: SectionKey): void {
  setCollapsed(key, !isCollapsed(key));
}

export function poppedSection(): SectionKey | undefined {
  return state.popped;
}

/** Opens the section over the page, or closes it if it's already open. Only one at a time. */
export function togglePopped(key: SectionKey): void {
  state.popped = state.popped === key ? undefined : key;
}

export function closePopped(): void {
  state.popped = undefined;
}

export function resetSectionStateForTest(): void {
  state.collapsed = load();
  state.popped = undefined;
}
