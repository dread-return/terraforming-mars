<template>
  <div v-if="icons !== undefined" :class="boxClass" data-test="adjacency-bonus">
    <i v-for="(icon, idx) in icons.icons" :key="idx" :class="['adjacency-bonus', 'adjacency-bonus--' + icon]"></i>
  </div>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {TileType} from '@/common/TileType';
import {AdjacencyIcons, postludeAdjacencyIcons, tileAdjacencyIcons} from '@/common/boards/AdjacencyIcons';

/**
 * A tile's adjacency bonus (yellow) or adjacency cost (red), drawn small at the bottom of the hex
 * the way the Ares tiles print it. Used on cards and on the board, for every tile that has one.
 */
const props = defineProps<{
  tileType?: TileType;
  /** A postlude's card name or slug: its own bonus replaces the tile's. */
  postlude?: string;
}>();

const icons = computed((): AdjacencyIcons | undefined => {
  if (props.postlude !== undefined) {
    return postludeAdjacencyIcons(props.postlude);
  }
  return props.tileType === undefined ? undefined : tileAdjacencyIcons(props.tileType);
});

const boxClass = computed(() => {
  const classes = ['adjacency-bonuses'];
  if (icons.value?.cost === true) {
    classes.push('adjacency-bonuses--cost');
  }
  return classes;
});
</script>

<style scoped lang="less">
@icon: 11px;

.adjacency-bonuses {
  position: absolute;
  left: 50%;
  bottom: 9px;
  transform: translateX(-50%);
  display: flex;
  gap: 1px;
  padding: 1px;
  border: 1px solid @adjacency-bonus;
  border-radius: 2px;
  background: rgba(0, 0, 0, 0.45);
  pointer-events: none;
  z-index: 1;

  &--cost {
    border-color: @adjacency-cost;
  }
}

.adjacency-bonus {
  display: block;
  width: @icon;
  height: @icon;
  background-repeat: no-repeat;
  background-position: center;
  background-size: @icon;

  &--megacredit { background-image: url(./assets/misc/1mc.png); }
  &--2mc { background-image: url(./assets/misc/2mc.png); }
  &--lose2mc { background-image: url(./assets/misc/lose2mc.png); }
  &--steel { background-image: url(./assets/resources/steel.png); }
  &--titanium { background-image: url(./assets/resources/titanium.png); }
  &--plant { background-image: url(./assets/resources/plant.png); }
  &--energy { background-image: url(./assets/resources/power.png); }
  &--heat { background-image: url(./assets/resources/heat.png); }
  &--animal { background-image: url(./assets/resources/animal.png); }
  &--microbe { background-image: url(./assets/resources/microbe.png); }
  &--science { background-image: url(./assets/resources/science.png); }
  &--data { background-image: url(./assets/resources/data.png); }
  &--floater { background-image: url(./assets/resources/floater.png); }
  &--ore { background-image: url(./assets/resources/ore.png); }
  &--asteroid { background-image: url(./assets/resources/asteroid.png); }
  &--asset { background-image: url(./assets/mercury/asset.png); }
  &--standard-resource { background-image: url(./assets/resources/wild.png); }
  // A card is portrait: as tall as the other icons, but narrower.
  &--card {
    width: 8px;
    background-image: url(./assets/resources/card.png);
    background-size: auto @icon;
  }
}
</style>
