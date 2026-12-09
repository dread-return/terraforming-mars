<template>
  <div class="crises-in-play" data-test="crises-in-play">
    <div class="crises-in-play-title">
      <span v-i18n>Crises in play</span>&nbsp;<a :href="rulesUrl" class="tooltip" v-i18n data-tooltip="Crises rules. Link opens in a new tab/window" target="_blank">&#9432;</a>
    </div>
    <div class="crises-in-play-cards">
      <div v-for="crisis in crises" :key="crisis.name" class="crisis-card" :data-test="'crisis-' + crisis.name">
        <img class="crisis-card-image" :src="image(crisis.name)" :alt="crisis.name" :title="crisis.name">
        <div class="crisis-card-info">
          <div class="crisis-card-cubes" :title="$t('Cubes on this crisis; it is resolved when it holds one per player')">
            <div v-for="(color, i) in crisis.playerCubes" :key="'p' + i" :class="'board-cube board-cube--' + color"></div>
            <div v-for="i in crisis.silverCubes" :key="'s' + i" class="crisis-silver-cube"></div>
            <div v-for="i in emptySlots(crisis)" :key="'e' + i" class="crisis-empty-cube"></div>
          </div>
          <div class="crisis-card-cost">
            <span v-i18n>Next cube</span>: {{ crisis.cost }} M€, +1 TR
          </div>
          <div class="crisis-card-bans">{{ bans(crisis.name) }}</div>
          <div class="crisis-card-tradeins"><span v-i18n>Trade-ins</span>: {{ tradeIns(crisis.name) }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import {defineComponent} from 'vue';
import {CrisisModel, CrisisName, crisisImage, describeCrisisBans, describeCrisisTradeIns} from '@/common/turmoil/Crises';
import {rulesUrl} from '@/common/rules/RulesPages';

/** Crises (Turmoil add-on): the crises in play, their cubes and what the next cube costs. */
export default defineComponent({
  name: 'CrisesInPlay',
  props: {
    crises: {
      type: Array as () => ReadonlyArray<CrisisModel>,
      required: true,
    },
  },
  computed: {
    rulesUrl(): string {
      return rulesUrl('crises');
    },
  },
  methods: {
    image(name: CrisisName): string {
      return '/' + crisisImage(name);
    },
    bans(name: CrisisName): string {
      return describeCrisisBans(name);
    },
    tradeIns(name: CrisisName): string {
      return describeCrisisTradeIns(name);
    },
    emptySlots(crisis: CrisisModel): number {
      return Math.max(0, crisis.needed - crisis.playerCubes.length - crisis.silverCubes);
    },
  },
});
</script>
