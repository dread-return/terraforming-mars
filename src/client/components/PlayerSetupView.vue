<template>
  <div class="player_home_block player_home_block--setup nofloat">
    <template v-if="isInitialDraftingPhase">
      <div v-for="card in playerView.dealtCorporationCards" :key="card.name" class="cardbox">
        <Card :card="card" />
      </div>

      <div v-for="card in playerView.dealtPreludeCards" :key="card.name" class="cardbox">
        <Card :card="card" />
      </div>

      <div v-for="card in playerView.dealtCeoCards" :key="card.name" class="cardbox">
        <Card :card="card" />
      </div>

      <div v-for="card in playerView.dealtProjectCards" :key="card.name" class="cardbox">
        <Card :card="card" />
      </div>
    </template>
    <div class="player_home_block player_home_block--hand" v-if="playerView.draftedCards.length > 0">
      <DynamicTitle title="Drafted Cards" :color="thisPlayer.color" />
      <div v-for="card in playerView.draftedCards" :key="card.name" class="cardbox">
        <Card :card="card" />
      </div>
    </div>

    <template v-if="playerView.pickedCorporationCard.length === 1">
      <DynamicTitle title="Your selected cards:" :color="thisPlayer.color" />
      <div>
        <div class="cardbox">
          <Card :card="playerView.pickedCorporationCard[0]" />
        </div>
        <template v-if="game.gameOptions.expansions.prelude">
          <div v-for="card in playerView.preludeCardsInHand" :key="card.name" class="cardbox">
            <Card :card="card" />
          </div>
        </template>
        <template v-if="game.gameOptions.expansions.ceo">
          <div v-for="card in playerView.ceoCardsInHand" :key="card.name" class="cardbox">
            <Card :card="card" />
          </div>
        </template>
      </div>
      <div>
        <div v-for="card in playerView.cardsInHand" :key="card.name" class="cardbox">
          <Card :card="card" />
        </div>
      </div>
    </template>

    <DynamicTitle v-if="playerView.pickedCorporationCard.length === 0" title="Select initial cards:" :color="thisPlayer.color" />
    <WaitingFor v-if="game.phase !== 'end'" :playerView="playerView" :waitingfor="playerView.waitingFor" :requestId="playerView.requestId" />

    <DynamicTitle title="Game details" :color="thisPlayer.color" />

    <!-- The same foldable sections as during the game (BoardSection.vue), so they can be folded away while drafting. -->
    <div class="player_home_block" v-if="playerView.players.length > 1">
      <BoardSection sectionKey="milestones-awards">
        <Milestones :showScores="false" :milestones="game.milestones" :boardName="game.gameOptions.boardName" />
        <Awards :show-scores="false" :awards="game.awards" :boardName="game.gameOptions.boardName" />
      </BoardSection>
    </div>

    <div class="player_home_block player_home_block--turnorder nofloat" v-if="playerView.players.length>1">
      <DynamicTitle title="Turn order" :color="thisPlayer.color" />
      <div class="player_item" v-for="(p, idx) in playerView.players" :key="idx">
        <div class="player_name_cont" :class="getPlayerCssForTurnOrder(p, true)">
          <span class="player_number">{{ idx+1 }}.</span><span class="player_name" :class="getPlayerCssForTurnOrder(p, false)" href="#">{{ p.name }}</span>
        </div>
        <div class="player_separator" v-if="idx !== playerView.players.length - 1">⟶</div>
      </div>
    </div>

    <details class="accordion board-accordion" open>
      <summary class="accordion-header">
        <div class="is-action">
          <i class="icon icon-arrow-right mr-1"></i>
          <span v-i18n>Board</span>
        </div>
      </summary>
      <div class="accordion-body">
        <BoardSection v-if="game.gameOptions.expansions.deltaProject" sectionKey="delta">
          <DeltaProjectBoard :players="playerView.players" />
        </BoardSection>
        <div class="boards-row">
          <div class="boards-row__mars">
            <Board
              :spaces="game.spaces"
              :expansions="game.gameOptions.expansions"
              :venusScaleLevel="game.venusScaleLevel"
              :boardName="game.gameOptions.boardName"
              :aresData="game.aresData"
              :altVenusBoard="game.gameOptions.altVenusBoard"
              :venusPhase2Track="game.gameOptions.expansions.venusphase2 && game.gameOptions.expansions.venus"
              :hideVenusTrack="game.venusMap !== undefined"
              :tileView="tileView"
              :adjacencyView="adjacencyView"
              :toolsInDock="toolsInDock"
              @toggleTileView="$emit('toggleTileView')"
              @toggleAdjacencyView="$emit('toggleAdjacencyView')" />
            <ContaminationTrack v-if="game.contamination !== undefined" :level="game.contamination" :alt="game.gameOptions.altContaminationTrack" :foldable="true" id="shortkey-contamination" />
          </div>
          <div v-if="game.venusMap !== undefined || game.moon !== undefined || game.mercury !== undefined" class="boards-row__planets">
            <VenusMapBoard v-if="game.venusMap !== undefined" :model="game.venusMap" :tileView="tileView" :venusScaleLevel="game.venusScaleLevel" :boardName="game.gameOptions.boardName" :venusPhase2Track="game.gameOptions.expansions.venusphase2 && game.gameOptions.expansions.venus" :altVenusBoard="game.gameOptions.altVenusBoard" />
            <a name="moonBoard" class="player_home_anchor"></a>
            <MoonBoard v-if="game.moon !== undefined" :model="game.moon" :tileView="tileView" />
            <MercuryBoard v-if="game.mercury !== undefined" :model="game.mercury" :spaces="game.spaces" :hideTrack="game.gameOptions.expansions.pathfinders" />
          </div>
        </div>

        <div class="boards-row boards-row--lower">
          <BoardSection v-if="game.turmoil" sectionKey="turmoil">
            <template #folded><TurmoilSummary :turmoil="game.turmoil" /></template>
            <div class="game-board-view__turmoil">
              <Turmoil :turmoil="game.turmoil" />
              <ChairmanWheel v-if="game.gameOptions.gigaTurmoil" :generation="game.generation" :pathfinders="game.gameOptions.expansions.pathfinders" />
            </div>
          </BoardSection>
          <BoardSection v-if="game.gameOptions.expansions.pathfinders" sectionKey="pathfinders">
            <PlanetaryTracks :tracks="game.pathfinders" :gameOptions="game.gameOptions" :mercury="game.mercury?.track" />
          </BoardSection>
        </div>
      </div>
    </details>
  </div>
</template>

<script lang="ts">
import {defineComponent} from 'vue';

import Board from '@/client/components/Board.vue';
import ContaminationTrack from '@/client/components/nuclear/ContaminationTrack.vue';
import Card from '@/client/components/card/Card.vue';
import DeltaProjectBoard from '@/client/components/delta/DeltaProjectBoard.vue';
import MercuryBoard from '@/client/components/mercury/MercuryBoard.vue';
import DynamicTitle from '@/client/components/common/DynamicTitle.vue';
import Milestones from '@/client/components/Milestones.vue';
import Awards from '@/client/components/Awards.vue';
import WaitingFor from '@/client/components/WaitingFor.vue';
import Turmoil from '@/client/components/turmoil/Turmoil.vue';
import ChairmanWheel from '@/client/components/turmoil/ChairmanWheel.vue';
import MoonBoard from '@/client/components/moon/MoonBoard.vue';
import VenusMapBoard from '@/client/components/venus2/VenusMapBoard.vue';
import PlanetaryTracks from '@/client/components/pathfinders/PlanetaryTracks.vue';
import BoardSection from '@/client/components/sections/BoardSection.vue';
import TurmoilSummary from '@/client/components/turmoil/TurmoilSummary.vue';
import {playerColorClass} from '@/common/utils/utils';
import {Phase} from '@/common/Phase';
import {GameModel} from '@/common/models/GameModel';
import {PlayerViewModel, PublicPlayerModel} from '@/common/models/PlayerModel';
import {TileView} from './board/TileView';
import {AdjacencyView} from './board/AdjacencyView';

export default defineComponent({
  name: 'PlayerSetupView',
  props: {
    playerView: {
      type: Object as () => PlayerViewModel,
      required: true,
    },
    tileView: {
      type: String as () => TileView,
      required: true,
    },
    adjacencyView: {
      type: String as () => AdjacencyView,
      required: true,
    },
    /** The board's own controls are in the section dock, not on the board. */
    toolsInDock: {
      type: Boolean,
      default: false,
    },
  },
  emits: ['toggleTileView', 'toggleAdjacencyView'],
  computed: {
    thisPlayer(): PublicPlayerModel {
      return this.playerView.thisPlayer;
    },
    game(): GameModel {
      return this.playerView.game;
    },
    isInitialDraftingPhase(): boolean {
      return (this.game.phase === Phase.INITIALDRAFTING) && this.game.gameOptions.initialDraftVariant;
    },
  },
  components: {
    TurmoilSummary,
    BoardSection,
    Board,
    ContaminationTrack,
    Card,
    DeltaProjectBoard,
    MercuryBoard,
    DynamicTitle,
    WaitingFor,
    Milestones,
    Awards,
    Turmoil,
    ChairmanWheel,
    PlanetaryTracks,
    MoonBoard,
    VenusMapBoard,
  },
  methods: {
    getPlayerCssForTurnOrder: (
      player: PublicPlayerModel,
      highlightActive: boolean,
    ): string => {
      const classes = ['highlighter_box'];
      if (highlightActive) {
        if (player.needsToDraft || (player.needsToDraft === undefined && player.isActive)) {
          classes.push('player_is_active');
        }
        classes.push(playerColorClass(player.color, 'bg'));
      }
      return classes.join(' ');
    },
  },
});
</script>
