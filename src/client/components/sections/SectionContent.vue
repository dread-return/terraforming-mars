<!--
  What's inside each foldable section of the game page (boardSections.ts). Used on the page (inside a BoardSection)
  and over it, by the section dock.
-->
<template>
  <div v-if="sectionKey === 'milestones-awards'" class="player_home_block--milestones-and-awards">
    <Milestones :milestones="game.milestones" :boardName="game.gameOptions.boardName" />
    <Awards :awards="game.awards" :boardName="game.gameOptions.boardName" />
  </div>
  <DeltaProjectBoard v-else-if="sectionKey === 'delta'" :players="players" :showTitle="false" />
  <ContaminationTrack v-else-if="sectionKey === 'contamination' && game.contamination !== undefined" :level="game.contamination" :alt="game.gameOptions.altContaminationTrack" />
  <div v-else-if="sectionKey === 'turmoil' && game.turmoil" class="game-board-view__turmoil">
    <Turmoil :turmoil="game.turmoil" />
    <ChairmanWheel v-if="game.gameOptions.gigaTurmoil" :generation="game.generation" :pathfinders="game.gameOptions.expansions.pathfinders" />
  </div>
  <PlanetaryTracks v-else-if="sectionKey === 'pathfinders'" :tracks="game.pathfinders" :gameOptions="game.gameOptions" :mercury="game.mercury?.track" />
  <IndividualTracksBoard v-else-if="sectionKey === 'individual-tracks'" :players="players" :showTitle="false" />
  <ColoniesSection v-else-if="sectionKey === 'colonies'" :colonies="game.colonies" :players="players" :market="game.mercury?.market" />
</template>

<script setup lang="ts">
import {GameModel} from '@/common/models/GameModel';
import {PublicPlayerModel} from '@/common/models/PlayerModel';
import {SectionKey} from '@/client/components/sections/boardSections';
import Milestones from '@/client/components/Milestones.vue';
import Awards from '@/client/components/Awards.vue';
import DeltaProjectBoard from '@/client/components/delta/DeltaProjectBoard.vue';
import ContaminationTrack from '@/client/components/nuclear/ContaminationTrack.vue';
import Turmoil from '@/client/components/turmoil/Turmoil.vue';
import ChairmanWheel from '@/client/components/turmoil/ChairmanWheel.vue';
import PlanetaryTracks from '@/client/components/pathfinders/PlanetaryTracks.vue';
import IndividualTracksBoard from '@/client/components/individualTracks/IndividualTracksBoard.vue';
import ColoniesSection from '@/client/components/colonies/ColoniesSection.vue';

defineProps<{
  sectionKey: SectionKey,
  game: GameModel,
  players: ReadonlyArray<PublicPlayerModel>,
}>();
</script>
