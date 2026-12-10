<template>
  <div class="player-status">
    <div class="player-status-bottom">
      <div :class="getLabelAndTimerClasses()">
        <div :class="getActionStatusClasses()" :title="nextTurnOrderTitle"><span v-i18n>{{ actionLabel }}</span><span v-if="nextTurnOrderLabel !== ''" class="player-next-turn-order" data-test="next-turn-order"> · {{ $t(nextTurnOrderLabel) }}</span></div>
        <div class="player-status-timer" v-if="showTimer"><PlayerTimer :timer="timer" :live="liveTimer" /></div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">

import {defineComponent} from 'vue';
import {ActionLabel} from '@/client/components/overview/ActionLabel';
import PlayerTimer from '@/client/components/overview/PlayerTimer.vue';
import {TimerModel} from '@/common/models/TimerModel';

const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th', '6th'];

export default defineComponent({
  name: 'PlayerStatus',
  props: {
    timer: {
      type: Object as () => TimerModel,
      required: true,
    },
    actionLabel: {
      type: String as () => ActionLabel,
      required: true,
    },
    showTimer: {
      type: Boolean,
    },
    liveTimer: {
      type: Boolean,
    },
    // Players' order variant: this player's place in next generation's turn order (1 = first), 0 when not shown.
    nextTurnOrder: {
      type: Number,
      default: 0,
    },
  },
  computed: {
    nextTurnOrderLabel(): string {
      if (this.actionLabel !== 'passed' || this.nextTurnOrder <= 0) {
        return '';
      }
      return ORDINALS[this.nextTurnOrder - 1] ?? `${this.nextTurnOrder}th`;
    },
    nextTurnOrderTitle(): string | undefined {
      if (this.nextTurnOrderLabel === '') {
        return undefined;
      }
      return this.$t('Turn order next generation') + ': ' + this.$t(this.nextTurnOrderLabel);
    },
  },
  components: {
    PlayerTimer,
  },
  methods: {
    getLabelAndTimerClasses(): string {
      const classes = [];
      const baseClass = 'player-action-status-container';
      classes.push(baseClass);
      if (!this.showTimer) {
        classes.push('no-timer');
      }
      if (this.actionLabel === 'passed') {
        classes.push(`${baseClass}--passed`);
      } else if (this.actionLabel === 'active' || this.actionLabel === 'drafting' || this.actionLabel === 'researching') {
        classes.push(`${baseClass}--active`);
      }
      return classes.join(' ');
    },
    getActionStatusClasses(): string {
      const classes: Array<string> = ['player-action-status'];
      if (this.actionLabel === 'none') {
        classes.push('visibility-hidden');
      }
      return classes.join(' ');
    },
  },
});

</script>

