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
import {GLACIER_BOARDS} from '@/common/boards/legacyMaps';
import {BoardName} from '@/common/boards/BoardName';

// The rules every glacier board shares.
const GLACIERS_ARE_OCEANS = 'A glacier is an ocean in every way: it counts for ocean requirements, the 2 M€ ocean adjacency bonus and city points (Capital…). Tiles that go on oceans (Ocean City…) can cover it, and then it no longer melts.';
const MELT_TIMING = 'Every temperature raise that reaches 0 °C or higher melts a glacier. This goes on once the temperature is maxed: converting heat or a card that raises it still counts, with no TR.';
const MELTING = 'Melting: whoever raised the temperature picks the glacier and gains 1 plant, and each tile next to it gives its owner 1 plant. No TR, no placement bonus.';
const MELT_INSTEAD = 'While the temperature is below 0 °C, whenever you would raise it you may melt a glacier instead (no raise, no TR).';
const MELT_IS_NOT_PLACING = 'A melt is not an ocean placement: cards and corporations that react to placing an ocean (Arctic Algae, Lakefront Resorts…) don\'t trigger on it.';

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
    // Glaciers on every map (Epic variant): the Epic rules on other boards, and melting instead of raising.
    epicVariant: {
      type: Boolean,
      default: false,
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
      switch (this.boardName) {
      case BoardName.LEGACY_GANYMEDE:
        return 'Ice and melting';
      case BoardName.LEGACY_PROXIMA:
        return 'Proxima\'s zones';
      default:
        return 'Glaciers';
      }
    },
    rules(): Array<string> {
      if (!this.epicVariant) {
        return this.boardRules;
      }
      if (!GLACIER_BOARDS.includes(this.boardName)) {
        return [
          'Glaciers on every map: an ocean placed below 0 °C goes down as a glacier.',
          GLACIERS_ARE_OCEANS,
          'Every temperature raise that ends above 0 °C melts a glacier. This goes on once the temperature is maxed: converting heat or a card that raises it still counts, with no TR.',
          MELTING,
          MELT_INSTEAD,
          MELT_IS_NOT_PLACING,
        ];
      }
      if (this.boardName === BoardName.LEGACY_MARS || this.boardName === BoardName.LEGACY_MEDEA) {
        return [...this.boardRules, MELT_INSTEAD];
      }
      return this.boardRules;
    },
    boardRules(): Array<string> {
      switch (this.boardName) {
      case BoardName.LEGACY_GANYMEDE:
        return [
          'Ganymede is ice all over: there are no ocean areas and no ocean track. Ocean requirements count as met.',
          'Placing an ocean melts an empty land space of your choice into water instead: you gain 1 plant, and each tile next to it gives its owner 1 plant. No TR, no placement bonus.',
          'Every temperature raise that reaches 0 °C or higher melts a space too, also once the temperature is maxed.',
          'Water is an ocean in every way (requirements, the 2 M€ adjacency bonus, city points, tiles that go on oceans).',
          'Placing an ocean (which melts a space) triggers cards that react to placing an ocean, as usual. A melt from raising the temperature doesn\'t.',
        ];
      case BoardName.LEGACY_PROXIMA:
        return [
          'Furnace Zone (orange, top two rows): you can only build on a space you have reserved.',
          'Protection (standard project, 5 M€ and 1 energy): reserve 1 area outside the Twilight Zone. Only you can build there.',
          'Desert Zone (rows 3-4) and Frozen Zone (bottom three rows): no greenery.',
          'Twilight Zone (green, rows 5-6): the only place for greenery. Next to one of your tiles there if you can, otherwise anywhere in it.',
          'Cities score 1 VP for each adjacent ocean as well as each adjacent greenery.',
          'There is no temperature track: temperature requirements count as met and raising the temperature does nothing. Twilight farming (4 heat for 2 plants) replaces converting heat.',
          'Oceans in the Frozen Zone are ice and oceans elsewhere are water. They work the same and never melt: both are oceans, with TR as usual, up to 11.',
        ];
      case BoardName.LEGACY_MEDEA:
        return [
          'Medea has no ocean track: ocean requirements count as met. 11 glaciers start on the planet.',
          'Placing an ocean puts it on any empty land space: you get the space\'s placement bonus, but no TR. Below 0 °C it goes down as a glacier.',
          GLACIERS_ARE_OCEANS,
          MELT_TIMING,
          MELTING,
          MELT_IS_NOT_PLACING,
        ];
      default:
        return [
          'An ocean placed below 0 °C goes down as a glacier. Oceans give TR as usual, up to 15.',
          GLACIERS_ARE_OCEANS,
          MELT_TIMING,
          MELTING,
          MELT_IS_NOT_PLACING,
        ];
      }
    },
  },
});
</script>
