<!--
  The section dock: a second, narrow sidebar next to the main one.
  - Top: a button for each foldable section in the game (milestones and awards, Delta Project, Turmoil, the
    planetary and individual tracks, colonies). A click opens that section over the page, wherever you have
    scrolled to (say, down at your actions); another click, its ×, or Esc closes it. One at a time.
    Folding a section on the page (its header bar) doesn't take it out of the dock.
  - Bottom: the board's own controls, which used to sit in the corner of the Mars board over the space areas:
    "show tiles", the adjacency bonus button, and the rules tiles (Legacy of Mars glaciers, Industries).
  On phones held upright it's a bar along the bottom of the screen instead (sections.less).
-->
<template>
  <nav ref="dock" class="section-dock" data-test="section-dock">
    <div ref="inner" class="section-dock__inner">
      <!-- Fold every section on the page away at once (or open them all again). Bright, so players notice they can. -->
      <button
        v-if="sections.length > 0"
        type="button"
        class="section-dock__fold-all"
        :class="{'section-dock__fold-all--folded': allFolded}"
        :title="$t(allFolded ? 'Show every section on the page again' : 'Fold every section on the page away')"
        data-test="section-dock-fold-all"
        @click="toggleAll()">
        <span class="section-dock__fold-all-icon">{{ allFolded ? '⊞' : '⊟' }}</span>
        <span class="section-dock__fold-all-label" v-i18n>{{ allFolded ? 'Show all' : 'Fold all' }}</span>
      </button>

      <button
        v-for="key in sections"
        :key="key"
        type="button"
        class="section-dock__button"
        :class="{'section-dock__button--active': popped === key, 'section-dock__button--folded': isCollapsed(key)}"
        :title="buttonTitle(key)"
        :data-test="'section-dock-' + key"
        @click="togglePopped(key)">
        <i class="section-icon" :class="'section-icon--' + SECTIONS[key].icon"></i>
      </button>

      <div v-if="sections.length > 0" class="section-dock__divider"></div>

      <div class="section-dock__tools" data-test="section-dock-tools">
        <GlacierInfo v-if="hasGlaciers" :boardName="game.gameOptions.boardName" :epicVariant="game.gameOptions.epicGlaciers === true" />
        <IndustryInfo v-if="game.gameOptions.expansions.industries" :max="maxIndustries" />
        <AdjacencyViewButton :adjacencyView="adjacencyView" @toggleAdjacencyView="emit('toggleAdjacencyView')" />
        <div class="hide-tile-button" :title="$t('Show, fade or hide the tiles on the boards')" @click="emit('toggleTileView')" data-test="hide-tiles-button" v-i18n>
          {{ tileView }} tiles
        </div>
      </div>
    </div>

    <!-- In <body>, so it sits over the whole page. -->
    <Teleport to="body">
      <div v-if="popped !== undefined && sections.includes(popped)" class="section-dock__panel" role="dialog" :aria-label="$t(SECTIONS[popped].label)" data-test="section-dock-panel">
        <div class="section-dock__panel-header">
          <i class="section-icon" :class="'section-icon--' + SECTIONS[popped].icon"></i>
          <span class="section-dock__panel-title" v-i18n>{{ SECTIONS[popped].label }}</span>
          <button type="button" class="section-dock__close" :title="$t('Close')" data-test="section-dock-close" @click="closePopped()">×</button>
        </div>
        <div class="section-dock__panel-body">
          <SectionContent :sectionKey="popped" :game="game" :players="players" />
        </div>
      </div>
    </Teleport>
  </nav>
</template>

<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, onUpdated, ref} from 'vue';
import {GameModel} from '@/common/models/GameModel';
import {PublicPlayerModel} from '@/common/models/PlayerModel';
import {BoardName} from '@/common/boards/BoardName';
import {GLACIER_BOARDS} from '@/common/boards/legacyMaps';
import {GIGA_BOARD_MAX_INDUSTRIES, MAX_INDUSTRIES} from '@/common/industries/Industries';
import {TileView} from '@/client/components/board/TileView';
import {AdjacencyView} from '@/client/components/board/AdjacencyView';
import AdjacencyViewButton from '@/client/components/board/AdjacencyViewButton.vue';
import GlacierInfo from '@/client/components/legacy/GlacierInfo.vue';
import IndustryInfo from '@/client/components/industries/IndustryInfo.vue';
import SectionContent from '@/client/components/sections/SectionContent.vue';
import {closePopped, isCollapsed, poppedSection, SECTIONS, SectionKey, sectionsInGame, setAllCollapsed, togglePopped} from '@/client/components/sections/boardSections';
import {translateText} from '@/client/directives/i18n';

const props = defineProps<{
  game: GameModel,
  players: ReadonlyArray<PublicPlayerModel>,
  tileView: TileView,
  adjacencyView: AdjacencyView,
}>();

const emit = defineEmits<{
  (e: 'toggleTileView'): void;
  (e: 'toggleAdjacencyView'): void;
}>();

// The dock shrinks (down to this) rather than run off a short window.
const MIN_ZOOM = 0.6;

const dock = ref<HTMLElement>();
const inner = ref<HTMLElement>();

const sections = computed(() => sectionsInGame(props.game, props.players.length));
const popped = computed(() => poppedSection());
const hasGlaciers = computed(() => GLACIER_BOARDS.includes(props.game.gameOptions.boardName) || props.game.gameOptions.epicGlaciers === true);
const maxIndustries = computed(() => props.game.gameOptions.boardName === BoardName.GIGA ? GIGA_BOARD_MAX_INDUSTRIES : MAX_INDUSTRIES);

const allFolded = computed(() => sections.value.length > 0 && sections.value.every((key) => isCollapsed(key)));

function toggleAll() {
  setAllCollapsed(sections.value, !allFolded.value);
}

function buttonTitle(key: SectionKey): string {
  const name = translateText(SECTIONS[key].label);
  if (popped.value === key) {
    return name + ' — ' + translateText('click to close');
  }
  return name + ' — ' + translateText(isCollapsed(key) ? 'folded on the page; click to open it here' : 'click to open it here');
}

function fit() {
  const el = inner.value;
  const outer = dock.value;
  if (el === undefined || outer === undefined) {
    return;
  }
  el.style.removeProperty('zoom');
  // A column beside the sidebar, or (phones held upright) a bar along the bottom of the screen.
  const across = getComputedStyle(outer).flexDirection === 'row';
  const room = across ? outer.clientWidth - 16 : outer.clientHeight - 16;
  const size = across ? el.scrollWidth : el.scrollHeight;
  if (size > room && room > 0) {
    el.style.setProperty('zoom', String(Math.max(MIN_ZOOM, room / size)));
  }
}

function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape' && popped.value !== undefined) {
    closePopped();
  }
}

onMounted(() => {
  window.addEventListener('resize', fit);
  window.addEventListener('keydown', onKey);
  fit();
});
onUpdated(fit);
onBeforeUnmount(() => {
  window.removeEventListener('resize', fit);
  window.removeEventListener('keydown', onKey);
  closePopped();
});
</script>
