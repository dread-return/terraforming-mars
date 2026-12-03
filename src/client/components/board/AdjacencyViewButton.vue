<template>
  <div
    class="hide-tile-button adjacency-view-button"
    :class="'adjacency-view-button--' + adjacencyView"
    :title="$t(TITLES[adjacencyView])"
    data-test="adjacency-view-button"
    @click="emit('toggleAdjacencyView')">
    <span v-i18n>{{ adjacencyView }}</span>
    <!-- A small adjacency bonus box, like the ones on the tiles. -->
    <span class="adjacency-view-button-icon"></span>
  </div>
</template>

<script setup lang="ts">
import {AdjacencyView} from '@/client/components/board/AdjacencyView';

/**
 * The hexagonal button above "show tiles" that cycles how the board's adjacency bonuses show:
 * fully, faded so the tile art shows through, or hidden. Its label is the current setting.
 */
defineProps<{
  adjacencyView: AdjacencyView;
}>();

const emit = defineEmits<{
  (e: 'toggleAdjacencyView'): void;
}>();

const TITLES: Record<AdjacencyView, string> = {
  show: 'Adjacency bonuses shown. Click to fade them.',
  fade: 'Adjacency bonuses faded. Click to hide them.',
  hide: 'Adjacency bonuses hidden. Click to show them.',
};
</script>
