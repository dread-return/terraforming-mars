<!-- Legacy of Mars: the planets in orbit, next to the board, and who visited each this generation. -->
<template>
  <div class="orbit-panel" data-test="orbit-panel">
    <div class="orbit-panel-title" v-i18n>Orbit</div>
    <div class="orbit-panel-help" v-i18n>Once per generation, visit one planet as an action. Each planet takes one visitor a generation.</div>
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
import {ORBIT_PLANET_NAMES, ORBIT_TRADES, OrbitModel, OrbitPlanet} from '@/common/boards/orbit';

export default defineComponent({
  name: 'OrbitPanel',
  props: {
    model: {
      type: Object as PropType<OrbitModel>,
      required: true,
    },
  },
  methods: {
    name(planet: OrbitPlanet): string {
      return ORBIT_PLANET_NAMES[planet];
    },
    trade(planet: OrbitPlanet): string {
      return ORBIT_TRADES[planet];
    },
  },
});
</script>
