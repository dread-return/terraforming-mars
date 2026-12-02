<template>
  <div class="chairman-wheel" data-test="chairman-wheel">
    <div class="chairman-wheel-title" v-i18n>Chairman rewards</div>
    <div class="chairman-wheel-note">{{ note }}</div>
    <table class="chairman-wheel-table">
      <thead>
        <tr>
          <th colspan="2"></th>
          <th class="chairman-wheel-open" v-i18n>Tier 1</th>
          <th :class="{'chairman-wheel-open': outerOpen, 'chairman-wheel-closed': !outerOpen}">{{ outerHeading }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.label" :title="row.label">
          <td class="chairman-wheel-icon" v-html="icon(row.icon)"></td>
          <td class="chairman-wheel-label" v-i18n>{{ row.label }}</td>
          <td class="chairman-wheel-open">{{ row.inner }}</td>
          <td :class="{'chairman-wheel-open': outerOpen, 'chairman-wheel-closed': !outerOpen}">{{ row.outer }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script lang="ts">
import {defineComponent} from 'vue';
import {CHAIRMAN_WHEEL_ROWS, ChairmanWheelRow, OUTER_RING_GENERATION} from '@/common/turmoil/ChairmanWheel';
import {renderIcons} from '@/client/markdown/markdown';
import {translateText} from '@/client/directives/i18n';

/** The Giga Turmoil chairman wheel as a table: what a new chairman can choose, tier 1 and tier 2 (the printed wheel's inner and outer ring). */
export default defineComponent({
  name: 'ChairmanWheel',
  props: {
    generation: {
      type: Number,
      required: true,
    },
    pathfinders: {
      type: Boolean,
      default: false,
    },
  },
  computed: {
    rows(): ReadonlyArray<ChairmanWheelRow> {
      return CHAIRMAN_WHEEL_ROWS.filter((row) => row.pathfinders !== true || this.pathfinders);
    },
    outerOpen(): boolean {
      return this.generation >= OUTER_RING_GENERATION;
    },
    outerHeading(): string {
      return translateText('Tier 2') + (this.outerOpen ? '' : ` (${translateText('gen')} ${OUTER_RING_GENERATION}+)`);
    },
    note(): string {
      return translateText('A new chairman picks one reward.');
    },
  },
  methods: {
    icon(shortcode: string): string {
      return renderIcons(shortcode);
    },
  },
});
</script>
