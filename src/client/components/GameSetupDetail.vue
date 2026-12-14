<template>
  <div id="game-setup-detail" class="game-setup-detail-container">
    <ul>
      <li><div class="setup-item" v-i18n>Expansion:</div>
        <a v-if="gameOptions.expansions.venus" :href="rulebookUrls.venus" class="tooltip" data-tooltip="Venus Next rulebook" target="_blank"><div class="create-game-expansion-icon expansion-icon-venus"></div></a>
        <a v-if="gameOptions.expansions.prelude" :href="rulebookUrls.prelude" class="tooltip" data-tooltip="Prelude rulebook" target="_blank"><div class="create-game-expansion-icon expansion-icon-prelude"></div></a>
        <a v-if="gameOptions.expansions.prelude2" :href="rulebookUrls.prelude2" class="tooltip" data-tooltip="Prelude 2 rules" target="_blank"><div class="create-game-expansion-icon expansion-icon-prelude2"></div></a>
        <a v-if="gameOptions.expansions.colonies" :href="rulebookUrls.colonies" class="tooltip" data-tooltip="Colonies rulebook" target="_blank"><div class="create-game-expansion-icon expansion-icon-colony"></div></a>
        <a v-if="gameOptions.expansions.turmoil" :href="rulebookUrls.turmoil" class="tooltip" data-tooltip="Turmoil rulebook" target="_blank"><div class="create-game-expansion-icon expansion-icon-turmoil"></div></a>
        <a v-if="gameOptions.expansions.promo" :href="rulebookUrls.promo" class="tooltip" data-tooltip="Promo cards rules" target="_blank"><div class="create-game-expansion-icon expansion-icon-promo"></div></a>
        <a v-if="gameOptions.expansions.ares" :href="rulebookUrls.ares" class="tooltip" data-tooltip="Ares rules" target="_blank"><div class="create-game-expansion-icon expansion-icon-ares"></div></a>
        <a v-if="gameOptions.expansions.moon" :href="rulebookUrls.moon" class="tooltip" data-tooltip="The Moon rules" target="_blank"><div class="create-game-expansion-icon expansion-icon-themoon"></div></a>
        <a v-if="gameOptions.expansions.pathfinders" :href="rulebookUrls.pathfinders" class="tooltip" data-tooltip="Pathfinders rules" target="_blank"><div class="create-game-expansion-icon expansion-icon-pathfinders"></div></a>
        <a v-if="gameOptions.expansions.community" :href="rulebookUrls.community" class="tooltip" data-tooltip="Community rules" target="_blank"><div class="create-game-expansion-icon expansion-icon-community"></div></a>
        <div v-if="isPoliticalAgendasOn" class="create-game-expansion-icon expansion-icon-agendas"></div>
        <a v-if="gameOptions.expansions.ceo" :href="rulebookUrls.ceo" class="tooltip" data-tooltip="CEOs rules" target="_blank"><div class="create-game-expansion-icon expansion-icon-ceo"></div></a>
        <a v-if="gameOptions.expansions.underworld" :href="rulebookUrls.underworld" class="tooltip" data-tooltip="Underworld rules" target="_blank"><div class="create-game-expansion-icon expansion-icon-underworld"></div></a>
        <a v-if="gameOptions.expansions.starwars" :href="rulebookUrls.starwars" class="tooltip" data-tooltip="Star Wars rules" target="_blank"><div class="create-game-expansion-icon expansion-icon-starwars"></div></a>
        <a v-if="gameOptions.expansions.deltaProject" :href="rulebookUrls.deltaProject" class="tooltip" data-tooltip="Delta Project rules" target="_blank"><div class="create-game-expansion-icon expansion-icon-deltaProject"></div></a>
        <a v-if="gameOptions.expansions.betterments" :href="rulebookUrls.betterments" class="tooltip" data-tooltip="Corporate Betterments rules" target="_blank"><div class="create-game-expansion-icon expansion-icon-betterments"></div></a>
        <a v-if="gameOptions.expansions.robantilles" :href="rulebookUrls.robantilles" class="tooltip" data-tooltip="Rob Antilles rules" target="_blank"><div class="create-game-expansion-icon expansion-icon-robantilles"></div></a>
        <a v-if="gameOptions.expansions.solaris" :href="rulebookUrls.solaris" class="tooltip" data-tooltip="Solaris rules" target="_blank"><div class="create-game-expansion-icon expansion-icon-solaris"></div></a>
        <a v-if="gameOptions.expansions.idesofmars" :href="rulebookUrls.idesofmars" class="tooltip" data-tooltip="Ides of Mars rules" target="_blank"><div class="create-game-expansion-icon expansion-icon-idesofmars"></div></a>
        <a v-if="gameOptions.expansions.nuclear" :href="rulebookUrls.nuclear" class="tooltip" data-tooltip="Nuclear rules" target="_blank"><div class="create-game-expansion-icon expansion-icon-nuclear"></div></a>
        <a v-if="gameOptions.expansions.venusphase2" :href="rulebookUrls.venusphase2" class="tooltip" data-tooltip="Venus Phase 2 rules" target="_blank"><div class="create-game-expansion-icon expansion-icon-venusphase2"></div></a>
        <a v-if="gameOptions.expansions.eternity" :href="rulebookUrls.eternity" class="tooltip" data-tooltip="Eternity rules" target="_blank"><div class="create-game-expansion-icon expansion-icon-eternity"></div></a>
        <a v-if="gameOptions.expansions.industries" :href="rulebookUrls.industries" class="tooltip" data-tooltip="Industries rules" target="_blank"><div class="create-game-expansion-icon expansion-icon-industries"></div></a>
        <a v-if="gameOptions.expansions.postludes" :href="rulebookUrls.postludes" class="tooltip" data-tooltip="Postludes rules" target="_blank"><div class="create-game-expansion-icon expansion-icon-postludes"></div></a>
        <a v-if="gameOptions.expansions.highorbit" :href="rulebookUrls.highorbit" class="tooltip" data-tooltip="High Orbit rules" target="_blank"><div class="create-game-expansion-icon expansion-icon-highorbit"></div></a>
        <a v-if="gameOptions.expansions.epic" :href="rulebookUrls.epic" class="tooltip" data-tooltip="Epic Corporations" target="_blank"><div class="create-game-expansion-icon expansion-icon-epic"></div></a>
        <a v-if="gameOptions.expansions.frenchopen" :href="rulebookUrls.frenchopen" class="tooltip" data-tooltip="French Open rules" target="_blank"><div class="create-game-expansion-icon expansion-icon-frenchopen"></div></a>
        <a v-if="gameOptions.expansions.mercury" :href="rulebookUrls.mercury" class="tooltip" data-tooltip="Mercury vs Mars rules" target="_blank"><div class="create-game-expansion-icon expansion-icon-mercury"></div></a>
      </li>

      <li><div class="setup-item" v-i18n>Board:</div>
        <span :class="boardColorClass" v-i18n>{{ gameOptions.boardName }}</span>
        <a v-if="boardRules !== undefined" :href="boardRules" class="tooltip" data-tooltip="Board rules" target="_blank">&nbsp;&#9432;</a>
        &nbsp;
        <span v-if="gameOptions.shuffleMapOption" class="game-config generic" v-i18n>(randomized tiles)</span>
      </li>

      <li><div class="setup-item" v-i18n>WGT:</div>
        <div v-if="gameOptions.solarPhaseOption" class="game-config generic" v-i18n>On</div>
        <div v-else class="game-config generic" v-i18n>Off</div>
      </li>
      <li v-if="gameOptions.expansions.turmoil && (gameOptions.gigaTurmoil || gameOptions.crises || isPoliticalAgendasOn)">
        <div class="setup-item" v-i18n>Turmoil:</div>
        <a v-if="gameOptions.gigaTurmoil" :href="gigaTurmoilRules" class="game-config generic tooltip" data-tooltip="Giga Turmoil rules" target="_blank" v-i18n>Giga Turmoil</a>
        <a v-if="gameOptions.crises" :href="crisesRules" class="game-config generic tooltip" data-tooltip="Crises rules" target="_blank" v-i18n>Crises</a>
        <div v-if="gameOptions.politicalAgendasExtension === 'Chairman'" class="game-config generic" v-i18n>Agendas: Chairman</div>
        <div v-else-if="gameOptions.politicalAgendasExtension === 'Random'" class="game-config generic" v-i18n>Agendas: Random</div>
      </li>
      <li v-if="gameOptions.domesWilderness"><a :href="domesWildernessRules" target="_blank" v-i18n>Domes and Wilderness</a></li>
      <li v-if="gameOptions.extraOceans"><a :href="extraOceansRules" target="_blank" v-i18n>Extra oceans</a></li>
      <li v-if="gameOptions.heatAtMaxTemperature"><a :href="heatAtMaxTemperatureRules" target="_blank" v-i18n>Heat as M€ at max temperature</a></li>
      <li v-if="gameOptions.passOrder"><a :href="passOrderRules" target="_blank" v-i18n>Players' order by passing</a></li>
      <li v-if="gameOptions.epicGlaciers"><a :href="epicGlacierRules" target="_blank" v-i18n>Glaciers</a></li>
      <li v-if="gameOptions.coloniesTradeFleetProject" v-i18n>Trade Fleet Standard Project</li>
      <li v-if="gameOptions.individualTracks"><a :href="individualTracksRules" target="_blank" v-i18n>Individual global parameter tracks</a></li>
      <li v-if="gameOptions.requiresVenusTrackCompletion" v-i18n>Require terraforming Venus to end the game</li>
      <li v-if="gameOptions.requiresMoonTrackCompletion" v-i18n>Require terraforming The Moon to end the game</li>
      <li v-if="gameOptions.expansions.nuclear && gameOptions.altContaminationTrack" v-i18n>Alt. Contamination track</li>

      <li v-if="playerNumber > 1">
        <div class="setup-item" v-i18n>Milestones and Awards:</div>

        <div v-if="gameOptions.randomMA === RandomMAOptionType.NONE" class="game-config generic" v-i18n>Board-defined</div>
        <div v-else-if="gameOptions.randomMA === RandomMAOptionType.MANUAL" class="game-config generic" v-i18n>Manually chosen</div>
        <template v-else>
          <div v-if="gameOptions.randomMA === RandomMAOptionType.LIMITED" class="game-config generic" v-i18n>Randomized with limited synergy</div>
          <div v-else class="game-config generic" v-i18n>Full randomized</div>
          <div v-if="gameOptions.includeFanMA" class="game-config generic" v-i18n>Include fan Milestones/Awards</div>
        </template>
      </li>

      <li v-if="playerNumber > 1">
        <div class="setup-item" v-i18n>Draft:</div>
        <div v-if="gameOptions.initialDraftVariant" class="game-config generic" v-i18n>Initial</div>
        <div v-if="gameOptions.draftVariant" class="game-config generic" v-i18n>Research phase</div>
        <div v-if="!gameOptions.initialDraftVariant && !gameOptions.draftVariant" class="game-config generic" v-i18n>Off</div>
        <div v-if="gameOptions.preludeDraftVariant">Prelude</div>
      </li>

      <li v-if="gameOptions.escapeVelocity !== undefined">
        <div class="create-game-expansion-icon expansion-icon-escape-velocity"></div>
        <span>{{ escapeVelocityDescription }}</span>
      </li>

      <li v-if="gameOptions.expansions.venus && gameOptions.removeNegativeGlobalEvents">
        <div class="setup-item" v-i18n>Turmoil:</div>
        <div class="game-config generic" v-i18n>No negative Turmoil event</div>
      </li>

      <li v-if="playerNumber === 1">
        <div class="setup-item" v-i18n>Solo:</div>
        <div class="game-config generic" v-i18n>{{ lastSoloGeneration }} Gens</div>
        <div v-if="gameOptions.soloTR" class="game-config generic" v-i18n>63 TR</div>
        <div v-else class="game-config generic" v-i18n>TR all</div>
      </li>

      <li><div class="setup-item" v-i18n>Game configs:</div>
        <div v-if="gameOptions.fastModeOption" class="game-config fastmode" v-i18n>fast mode</div>
        <div v-if="gameOptions.showTimers" class="game-config timer" v-i18n>timer</div>
        <div v-if="gameOptions.showOtherPlayersVP" class="game-config realtime-vp" v-i18n>real-time vp</div>
        <div v-if="gameOptions.undoOption" class="game-config undo" v-i18n>undo</div>
      </li>
      <li v-if="gameOptions.mergerPlus2P"><div class="setup-item" v-i18n>Merger+2P</div></li>
      <li v-else-if="gameOptions.twoCorpsVariant"><div class="setup-item" v-i18n>Merger</div></li>
      <li v-if="gameOptions.bannedCards.length > 0"><div class="setup-item" v-i18n>Banned cards:</div>{{ gameOptions.bannedCards.join(', ') }}</li>
    </ul>
  </div>
</template>

<script lang="ts">

import {defineComponent} from 'vue';
import {GameOptionsModel} from '@/common/models/GameOptionsModel';
import {BoardName} from '@/common/boards/BoardName';
import {boardRulesUrl} from '@/common/rules/RulesPages';
import {RandomMAOptionType} from '@/common/ma/RandomMAOptionType';
import {translateTextWithParams} from '@/client/directives/i18n';
import {RULEBOOK_URLS, WIKI_URLS} from '@/client/utils/WikiLinks';

const boardColorClass: Record<BoardName, string> = {
  [BoardName.THARSIS]: 'game-config board-tharsis map',
  [BoardName.HELLAS]: 'game-config board-hellas map',
  [BoardName.ELYSIUM]: 'game-config board-elysium map',
  [BoardName.UTOPIA_PLANITIA]: 'game-config board-utopia-planitia map',
  [BoardName.VASTITAS_BOREALIS_NOVA]: 'game-config board-vastitas_borealis_nova map',
  [BoardName.TERRA_CIMMERIA_NOVA]: 'game-config board-terra_cimmeria_nova map',
  [BoardName.AMAZONIS]: 'game-config board-amazonis map',
  [BoardName.ARABIA_TERRA]: 'game-config board-arabia_terra map',
  [BoardName.VASTITAS_BOREALIS]: 'game-config board-vastitas_borealis map',
  [BoardName.TERRA_CIMMERIA]: 'game-config board-terra_cimmeria map',
  [BoardName.HOLLANDIA]: 'game-config board-hollandia map',
  [BoardName.AMAZONIS_PLANITIA]: 'game-config board-amazonis_planitia map',
  [BoardName.GIGA]: 'game-config board-giga map',
  [BoardName.LEGACY_MARS]: 'game-config board-legacy-mars map',
  [BoardName.LEGACY_GANYMEDE]: 'game-config board-legacy-ganymede map',
  [BoardName.LEGACY_MEDEA]: 'game-config board-legacy-medea map',
  [BoardName.LEGACY_PROXIMA]: 'game-config board-legacy-proxima map',
};

export default defineComponent({
  name: 'GameSetupDetail',
  props: {
    playerNumber: {
      type: Number,
      required: true,
    },
    gameOptions: {
      type: Object as () => GameOptionsModel,
      required: true,
    },
    lastSoloGeneration: {
      type: Number,
      required: true,
    },
  },
  computed: {
    boardRules(): string | undefined {
      return boardRulesUrl(this.gameOptions.boardName);
    },
    rulebookUrls(): typeof RULEBOOK_URLS {
      return RULEBOOK_URLS;
    },
    gigaTurmoilRules(): string {
      return WIKI_URLS.gigaTurmoil;
    },
    crisesRules(): string {
      return WIKI_URLS.crises;
    },
    domesWildernessRules(): string {
      return WIKI_URLS.domesWilderness;
    },
    extraOceansRules(): string {
      return WIKI_URLS.extraOceans;
    },
    heatAtMaxTemperatureRules(): string {
      return WIKI_URLS.heatAtMaxTemperature;
    },
    passOrderRules(): string {
      return WIKI_URLS.passOrder;
    },
    epicGlacierRules(): string {
      return WIKI_URLS.epicGlaciers;
    },
    individualTracksRules(): string {
      return WIKI_URLS.individualTracks;
    },
    isPoliticalAgendasOn(): boolean {
      return (this.gameOptions.politicalAgendasExtension !== 'Standard');
    },
    boardColorClass(): string {
      return boardColorClass[this.gameOptions.boardName];
    },
    escapeVelocityDescription(): string {
      if (this.gameOptions.escapeVelocity === undefined) {
        return '';
      }
      const ev = this.gameOptions.escapeVelocity;
      return translateTextWithParams(
        'After ${0} min, reduce ${1} VP every ${2} min. (${3} bonus sec. per action.)',
        [
          ev.thresholdMinutes.toString(),
          ev.penaltyVPPerPeriod.toString(),
          ev.penaltyPeriodMinutes.toString(),
          ev.bonusSectionsPerAction.toString(),
        ]);
    },
    RandomMAOptionType(): typeof RandomMAOptionType {
      return RandomMAOptionType;
    },
  },
});

</script>
