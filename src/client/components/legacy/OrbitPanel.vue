<!-- Legacy of Mars: the planets in orbit, next to the board, and who visited each this generation. -->
<template>
  <div class="orbit-panel" data-test="orbit-panel">
    <div class="orbit-panel-title" v-i18n>Orbit</div>
    <div class="orbit-panel-help" v-i18n>Once per generation, visit one planet as an action. Each planet takes one visitor a generation.</div>
    <template v-if="model.trackSteps !== undefined">
      <div class="orbit-panel-help" v-i18n>Your ship must first fly to orbit: one step per action.</div>
      <div class="orbit-track" data-test="orbit-track">
        <div v-for="step in trackCells" :key="step" class="orbit-track-cell" :class="{'orbit-track-cell--orbit': step === model.trackSteps}" :data-test="'orbit-step-' + step">
          <span v-if="step === model.trackSteps" class="orbit-track-label" v-i18n>Orbit</span>
          <span v-else class="orbit-track-label">{{ step }}</span>
          <span v-for="ship in shipsAt(step)" :key="ship.color" class="orbit-ship" :class="'player_bg_color_' + ship.color" :data-test="'orbit-ship-' + ship.color"></span>
        </div>
      </div>
    </template>
    <div v-for="entry in model.planets" :key="entry.planet" class="orbit-planet" :class="'orbit-planet--' + entry.planet" :data-test="'orbit-' + entry.planet">
      <div class="orbit-planet-header">
        <span class="orbit-planet-name" v-i18n>{{ name(entry.planet) }}</span>
        <span v-if="entry.visitedBy !== undefined" class="orbit-planet-visitor" :class="'player_bg_color_' + entry.visitedBy" :title="$t('Visited this generation')"></span>
      </div>
      <div class="orbit-planet-trade" v-i18n>{{ trade(entry.planet) }}</div>
    </div>
  </div>
</template>

<script lang="ts">
import {defineComponent, PropType} from 'vue';
import {Color} from '@/common/Color';
import {ORBIT_PLANET_NAMES, ORBIT_TRADES, OrbitModel, OrbitPlanet} from '@/common/boards/orbit';

export default defineComponent({
  name: 'OrbitPanel',
  props: {
    model: {
      type: Object as PropType<OrbitModel>,
      required: true,
    },
  },
  computed: {
    trackCells(): Array<number> {
      const steps = this.model.trackSteps ?? 0;
      return Array.from({length: steps + 1}, (_, i) => i);
    },
  },
  methods: {
    shipsAt(step: number): Array<{color: Color, position: number}> {
      return (this.model.ships ?? []).filter((ship) => ship.position === step);
    },
    name(planet: OrbitPlanet): string {
      return ORBIT_PLANET_NAMES[planet];
    },
    trade(planet: OrbitPlanet): string {
      return ORBIT_TRADES[planet];
    },
  },
});
</script>
