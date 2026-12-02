<template>
  <div class="industry-info" :class="{'industry-info--open': open, 'industry-info--shifted': shifted}" @mouseenter="hover = true" @mouseleave="hover = false">
    <button class="industry-info-tile" type="button" :title="$t('Industries')" @click="pinned = !pinned" data-test="industry-info-tile"></button>
    <div v-if="open" class="industry-info-panel" data-test="industry-info-panel">
      <div class="industry-info-title" v-i18n>Industries</div>
      <div class="industry-info-limit">{{ limitText }}</div>
      <ul>
        <li v-i18n>Building one needs more power tags than the industries you own.</li>
        <li v-i18n>Your 4th industry draws a project card.</li>
      </ul>
      <a :href="rulesUrl" target="_blank" class="industry-info-link" v-i18n>Industries rules</a>
    </div>
  </div>
</template>

<script lang="ts">
import {defineComponent} from 'vue';
import {translateTextWithParams} from '@/client/directives/i18n';
import {rulesUrl} from '@/common/rules/RulesPages';

/**
 * Industries: the random industry tile beside the "show tiles" button. Hover over it (or click it, which
 * keeps it open) to see the most industries each player may own.
 */
export default defineComponent({
  name: 'IndustryInfo',
  props: {
    /** The most industries one player may own on this board. */
    max: {
      type: Number,
      required: true,
    },
    /** Moves the tile one place right, when the glacier tile already sits beside the button. */
    shifted: {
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
    limitText(): string {
      return translateTextWithParams('Max. ${0} industries per player', [String(this.max)]);
    },
    rulesUrl(): string {
      return rulesUrl('industries');
    },
  },
});
</script>
