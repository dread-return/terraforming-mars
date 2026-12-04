<!--
  The colonies part of the game page: each player's free trade fleets, then the colony tiles. Shared by the player
  and spectator views and the section dock (SectionDock.vue); the section header supplies the title.
-->
<template>
  <div class="colonies-section" data-test="colonies-section">
    <div class="colonies-section__fleets">
      <div class="colonies-player-fleets" v-for="player in players" :key="player.color">
        <div :class="'colonies-fleet colonies-fleet-' + player.color" v-for="idx in freeFleets(player)" :key="idx"></div>
      </div>
    </div>
    <div class="player_home_colony_cont">
      <div class="player_home_colony" v-for="colony in colonies" :key="colony.name">
        <Colony :colony="colony" :active="colony.isActive" :market="market" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import Colony from '@/client/components/colonies/Colony.vue';
import {ColonyModel} from '@/common/models/ColonyModel';
import {PublicPlayerModel} from '@/common/models/PlayerModel';
import {MarketResource} from '@/common/mercury/Mercury';

defineProps<{
  colonies: ReadonlyArray<ColonyModel>,
  players: ReadonlyArray<PublicPlayerModel>,
  /** Mercury vs Mars: the Market Colonies tile shows what's in the market. */
  market?: Record<MarketResource, number>,
}>();

/** One entry per trade fleet the player hasn't used this generation. */
function freeFleets(player: PublicPlayerModel): number {
  return Math.max(0, player.fleetSize - player.tradesThisGeneration);
}
</script>
