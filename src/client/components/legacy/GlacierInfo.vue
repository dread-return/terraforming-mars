<template>
  <div class="glacier-info" :class="{'glacier-info--open': open}" @mouseenter="hover = true" @mouseleave="hover = false">
    <button class="glacier-info-tile" type="button" :title="$t(heading)" @click="pinned = !pinned" data-test="glacier-info-tile">
      <span class="glacier-info-mark">?</span>
    </button>
    <div v-if="open" class="glacier-info-panel" data-test="glacier-info-panel">
      <div class="glacier-info-title" v-i18n>{{ heading }}</div>
      <ul>
        <li v-for="rule in rules" :key="rule" v-i18n>{{ rule }}</li>
      </ul>
      <div v-if="pinned" class="glacier-info-hint" v-i18n>Click the tile again to close this.</div>
      <div v-else class="glacier-info-hint" v-i18n>Click the tile to keep this open.</div>
    </div>
  </div>
</template>

<script lang="ts">
import {defineComponent} from 'vue';
import {BoardName} from '@/common/boards/BoardName';

// The rules every glacier board shares.
const GLACIERS_ARE_OCEANS = 'A glacier is an ocean in every way: it counts for ocean requirements, the 2 M€ ocean adjacency bonus and city points (Capital…). Tiles that go on oceans (Ocean City…) can cover it, and then it no longer melts.';
const MELT_TIMING = 'From 0 °C, the temperature raise that reaches it melts a glacier, then every second raise after that. This goes on once the temperature is maxed: converting heat or a card that raises it still counts, with no TR.';
const MELTING = 'Melting: whoever raised the temperature picks the glacier and gains 1 plant, and each tile next to it gives its owner 1 plant. No TR, no placement bonus.';
const MELT_IS_PLACING = 'A melt counts as placing an ocean, for the cards and corporations that react to one (Arctic Algae, Lakefront Resorts…).';

/**
 * Legacy of Mars: a frosted ocean tile beside the board that explains glaciers, since players expect
 * plain oceans. Hover over it to read the rules; click it to keep them open (and on touch screens).
 */
export default defineComponent({
  name: 'GlacierInfo',
  props: {
    boardName: {
      type: String as () => BoardName,
      required: true,
    },
  },
  data() {
    return {
      hover: false,
      pinned: false,
    };
  },
  computed: {
    open(): boolean {
      return this.hover || this.pinned;
    },
    heading(): string {
      return this.boardName === BoardName.LEGACY_GANYMEDE ? 'Ice and melting' : 'Glaciers';
    },
    rules(): Array<string> {
      switch (this.boardName) {
      case BoardName.LEGACY_GANYMEDE:
        return [
          'Ganymede is ice all over: there are no ocean areas and no ocean track. Ocean requirements count as met.',
          'Placing an ocean melts an empty land space of your choice into water instead: you gain 1 plant, and each tile next to it gives its owner 1 plant. No TR, no placement bonus.',
          'From 0 °C, the temperature raise that reaches it melts a space, then every second raise after that, also once the temperature is maxed.',
          'Water is an ocean in every way (requirements, the 2 M€ adjacency bonus, city points, tiles that go on oceans).',
          MELT_IS_PLACING,
        ];
      case BoardName.LEGACY_MEDEA:
        return [
          'Medea has no ocean track: ocean requirements count as met. 11 glaciers start on the planet.',
          'Placing an ocean puts it on any empty land space: you get the space\'s placement bonus, but no TR. Below 0 °C it goes down as a glacier.',
          GLACIERS_ARE_OCEANS,
          MELT_TIMING,
          MELTING,
          MELT_IS_PLACING,
        ];
      default:
        return [
          'An ocean placed below 0 °C goes down as a glacier. Oceans give TR as usual, up to 15.',
          GLACIERS_ARE_OCEANS,
          MELT_TIMING,
          MELTING,
          MELT_IS_PLACING,
        ];
      }
    },
  },
});
</script>
