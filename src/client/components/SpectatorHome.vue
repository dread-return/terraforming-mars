<template>
  <div id="spectator-home" :class="(game.turmoil ? 'with-turmoil': '')">

    <div v-if="game.phase === 'end'">
      <div class="player-home-block">
        <DynamicTitle title="This game is over!" :color="spectator.color" />
        <a :href="'the-end?id='+ spectator.id" v-i18n>Go to game results</a>
      </div>
    </div>

    <Sidebar
      :actingPlayer="false"
      :playerColor="spectator.color"
      :generation="game.generation"
      :coloniesCount="game.colonies.length"
      :temperature="game.temperature"
      :radiation="game.radiation"
      :oxygen="game.oxygenLevel"
      :oceans="game.oceans"
      :venus="game.venusScaleLevel"
      :contamination="game.contamination"
      :turmoil="game.turmoil"
      :moonData="game.moon"
      :gameOptions="game.gameOptions"
      :playerNumber="spectator.players.length"
      :lastSoloGeneration="game.lastSoloGeneration"
      :deckSize="game.deckSize"
      :discardPileSize="game.discardPileSize"
      :otherDeckSizes="game.otherDeckSizes" />

    <SectionDock
      :game="game"
      :players="spectator.players"
      :tileView="tileView"
      :adjacencyView="adjacencyView"
      @toggleTileView="cycleTileView()"
      @toggleAdjacencyView="cycleAdjacencyView()" />

    <div class="player-home-block nofloat">
      <LogPanel :viewModel="spectator" :step="game.step" @spaceClicked="onSpaceClicked" />
    </div>

    <PlayersOverview class="player-home-block player-home-block--players nofloat" :playerView="spectator" id="shortkey-playersoverview" />

    <GameBoardView
      ref="gameBoardView"
      :game="game"
      :tileView="tileView"
      :adjacencyView="adjacencyView"
      :players="spectator.players"
      :toolsInDock="true"
      @toggleTileView="cycleTileView()"
      @toggleAdjacencyView="cycleAdjacencyView()"
    />

    <div v-if="game.colonies.length > 0" class="player-home-block" ref="colonies">
      <a name="colonies" class="player-home-anchor"></a>
      <BoardSection sectionKey="colonies">
        <ColoniesSection :colonies="game.colonies" :players="spectator.players" :market="game.mercury?.market" />
      </BoardSection>
    </div>
    <WaitingFor v-show="false" v-if="game.phase !== 'end'" :playerView="spectator" :waitingfor="undefined" />
    <div>
      <a :href="'/spectator?id=' +game.spectatorId" target="_blank" rel="noopener noreferrer" v-i18n>Spectator link</a>
    </div>
    <PurgeWarning :expectedPurgeTimeMs="game.expectedPurgeTimeMs" />
    <KeyboardShortcuts v-show="keyboardShortcutOpened" @close="keyboardShortcutOpened = false" />
  </div>
</template>

<script lang="ts">
import {defineComponent} from 'vue';

import {GameModel} from '@/common/models/GameModel';
import {SpectatorModel} from '@/common/models/SpectatorModel';
import ColoniesSection from '@/client/components/colonies/ColoniesSection.vue';
import BoardSection from '@/client/components/sections/BoardSection.vue';
import SectionDock from '@/client/components/sections/SectionDock.vue';
import DynamicTitle from '@/client/components/common/DynamicTitle.vue';
import GameBoardView from '@/client/components/GameBoardView.vue';
import LogPanel from '@/client/components/logpanel/LogPanel.vue';
import Sidebar from '@/client/components/Sidebar.vue';
import WaitingFor from '@/client/components/WaitingFor.vue';
import PlayersOverview from '@/client/components/overview/PlayersOverview.vue';
import PurgeWarning from '@/client/components/common/PurgeWarning.vue';
import KeyboardShortcuts from '@/client/components/KeyboardShortcuts.vue';
import {HomeMixin} from '@/client/mixins/HomeMixin';
import {setDocumentTitle} from '@/client/utils/documentTitle';

export default defineComponent({
  name: 'SpectatorHome',
  mixins: [HomeMixin],
  props: {
    spectator: {
      type: Object as () => SpectatorModel,
      required: true,
    },
  },
  computed: {
    game(): GameModel {
      return this.spectator.game;
    },
  },
  components: {
    BoardSection,
    ColoniesSection,
    SectionDock,
    DynamicTitle,
    GameBoardView,
    KeyboardShortcuts,
    LogPanel,
    PlayersOverview,
    PurgeWarning,
    Sidebar,
    WaitingFor,
  },
  mounted() {
    setDocumentTitle(this.game.name);
  },
});
</script>
