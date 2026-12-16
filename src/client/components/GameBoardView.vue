<!-- Common widgets between player and spectator views -->
<template>
  <!--
    Top to bottom: milestones and awards, the Delta Project, Mars (with the contamination track at its side)
    and the other planets next to it (Venus, the Moon), Mercury and its Acts, Turmoil, the planetary tracks
    and the individual global parameter tracks. Colonies come after this component, in the home views.
    Everything but the maps can be folded away (BoardSection.vue) and opened from the section dock.

    When the planets fit beside Mars, they float to its right ('game-board-view--side'), and what comes after
    Mars (Mercury, Turmoil, the tracks) fills the space under Mars wherever it fits, instead of leaving it empty
    until the planets end. Otherwise the planets go under Mars, as one more row.
  -->
  <div class="game-board-view" :class="{'game-board-view--side': side}">
    <BoardSection v-if="players.length > 1" sectionKey="milestones-awards">
      <SectionContent sectionKey="milestones-awards" :game="game" :players="players" />
    </BoardSection>

    <BoardSection v-if="game.gameOptions.expansions.deltaProject" sectionKey="delta">
      <SectionContent sectionKey="delta" :game="game" :players="players" />
    </BoardSection>

    <div ref="flow" class="boards-flow" :style="flowStyle">
      <div v-if="hasPlanets" ref="planets" class="boards-row__planets" data-test="planets">
        <template v-if="game.venusMap">
          <a class="hotkey-target"></a>
          <VenusMapBoard :model="game.venusMap" :tileView="tileView" :venusScaleLevel="game.venusScaleLevel" :boardName="game.gameOptions.boardName" :venusPhase2Track="game.gameOptions.expansions.venusphase2 && game.gameOptions.expansions.venus" :altVenusBoard="game.gameOptions.altVenusBoard" id="shortkey-venusMapBoard" />
        </template>
        <template v-if="game.moon">
          <a class="hotkey-target"></a>
          <MoonBoard :model="game.moon" :tileView="tileView" id="shortkey-moonBoard" />
        </template>
        <template v-if="game.mercury !== undefined && !mercuryUnderMars">
          <MercuryBoard :model="game.mercury" :spaces="game.spaces" :hideTrack="mercuryTrackOnPathfinders" id="shortkey-mercury" />
          <MercuryActs :model="game.mercury" :players="players" id="shortkey-acts" />
        </template>
      </div>

      <div ref="mars" class="boards-row__mars">
        <a name="board" class="player_home_anchor hotkey-target"></a>
        <Board
          :spaces="game.spaces"
          :expansions="game.gameOptions.expansions"
          :venusScaleLevel="game.venusScaleLevel"
          :boardName="game.gameOptions.boardName"
          :oceans_count="game.oceans"
          :oxygen_level="game.oxygenLevel"
          :temperature="game.temperature"
          :radiation="game.radiation"
          :altVenusBoard="game.gameOptions.altVenusBoard"
          :venusPhase2Track="game.gameOptions.expansions.venusphase2 && game.gameOptions.expansions.venus"
          :hideVenusTrack="game.venusMap !== undefined"
          :aresData="game.aresData"
          :tileView="tileView"
          :adjacencyView="adjacencyView"
          :toolsInDock="toolsInDock"
          @toggleTileView="$emit('toggleTileView')"
          @toggleAdjacencyView="$emit('toggleAdjacencyView')"
          id="shortkey-board"
        />
        <ContaminationTrack v-if="game.contamination !== undefined" :level="game.contamination" :alt="game.gameOptions.altContaminationTrack" :foldable="true" id="shortkey-contamination" />
        <OrbitPanel v-if="game.orbit !== undefined" :model="game.orbit" />
      </div>

      <!--
        Mercury goes under Mars, with what comes after Mars, when there are other planets beside Mars: you don't place
        tiles on it the way you do on the other maps, and it would make the column of planets much longer.
      -->
      <div v-if="game.mercury !== undefined && mercuryUnderMars" class="boards-flow__mercury" data-test="mercury-under-mars">
        <MercuryBoard :model="game.mercury" :spaces="game.spaces" :hideTrack="mercuryTrackOnPathfinders" id="shortkey-mercury" />
        <MercuryActs :model="game.mercury" :players="players" id="shortkey-acts" />
      </div>

      <!-- Turmoil and the planetary tracks: side by side when there is room, else one under the other. -->
      <div class="boards-row boards-row--lower">
        <BoardSection v-if="game.turmoil" sectionKey="turmoil">
          <template #folded><TurmoilSummary :turmoil="game.turmoil" /></template>
          <SectionContent sectionKey="turmoil" :game="game" :players="players" />
        </BoardSection>
        <BoardSection v-if="game.gameOptions.expansions.pathfinders" sectionKey="pathfinders">
          <SectionContent sectionKey="pathfinders" :game="game" :players="players" />
        </BoardSection>
      </div>

      <BoardSection v-if="game.gameOptions.individualTracks" sectionKey="individual-tracks">
        <SectionContent sectionKey="individual-tracks" :game="game" :players="players" />
      </BoardSection>
    </div>
  </div>
</template>

<script lang="ts">
import {defineComponent, PropType} from 'vue';

import {GameModel} from '@/common/models/GameModel';
import {PublicPlayerModel} from '@/common/models/PlayerModel';
import {SpaceId} from '@/common/Types';
import Board from '@/client/components/Board.vue';
import MercuryBoard from '@/client/components/mercury/MercuryBoard.vue';
import MercuryActs from '@/client/components/mercury/MercuryActs.vue';
import ContaminationTrack from '@/client/components/nuclear/ContaminationTrack.vue';
import OrbitPanel from '@/client/components/legacy/OrbitPanel.vue';
import MoonBoard from '@/client/components/moon/MoonBoard.vue';
import VenusMapBoard from '@/client/components/venus2/VenusMapBoard.vue';
import BoardSection from '@/client/components/sections/BoardSection.vue';
import TurmoilSummary from '@/client/components/turmoil/TurmoilSummary.vue';
import SectionContent from '@/client/components/sections/SectionContent.vue';
import {isCollapsed, SECTION_KEYS} from '@/client/components/sections/boardSections';
import {TileView} from './board/TileView';
import {AdjacencyView} from './board/AdjacencyView';
import {scrollToSpace} from '@/client/utils/boardScroll';

// The space between Mars and the planets beside it.
const MARS_PLANETS_GAP = 30;
const SIDE_SLACK = 20;
// How much wider than Mars a section may be and still widen the column under Mars to fit.
const UNDER_MARS_TOLERANCE = 130;

/** The narrowest the element can be without its content overflowing. */
function minContentWidth(el: HTMLElement): number {
  const before = el.style.width;
  el.style.width = 'min-content';
  const width = el.offsetWidth;
  el.style.width = before;
  return width;
}

type DataModel = {
  side: boolean,
  planetsWidth: number,
};

// Kept out of the component's data, so Vue doesn't wrap them.
const observers = new WeakMap<object, ResizeObserver>();

export default defineComponent({
  name: 'GameBoardView',
  props: {
    game: {
      type: Object as () => GameModel,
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
    players: {
      type: Array as PropType<ReadonlyArray<PublicPlayerModel>>,
      required: true,
    },
    /** The board's own controls (show tiles, adjacency, rules tiles) are in the section dock, not on the board. */
    toolsInDock: {
      type: Boolean,
      default: false,
    },
  },
  emits: ['toggleTileView', 'toggleAdjacencyView'],
  data(): DataModel {
    return {
      side: false,
      planetsWidth: 0,
    };
  },
  computed: {
    hasPlanets(): boolean {
      return this.game.venusMap !== undefined || this.game.moon !== undefined || (this.game.mercury !== undefined && !this.mercuryUnderMars);
    },
    /** Mercury sits under Mars rather than with the planets beside it, unless it's the only other planet. */
    mercuryUnderMars(): boolean {
      return this.game.venusMap !== undefined || this.game.moon !== undefined;
    },
    /** With Pathfinders, the Mercury track is drawn on the planetary tracks board. */
    mercuryTrackOnPathfinders(): boolean {
      return this.game.gameOptions.expansions.pathfinders === true;
    },
    /** Which sections are folded away; folding or opening one changes the room under Mars. */
    foldedSections(): string {
      return SECTION_KEYS.filter((key) => isCollapsed(key)).join(',');
    },
    flowStyle(): Record<string, string> {
      return this.side ? {'--planets-width': `${this.planetsWidth}px`} : {};
    },
  },
  components: {
    TurmoilSummary,
    Board,
    BoardSection,
    ContaminationTrack,
    OrbitPanel,
    MercuryBoard,
    MercuryActs,
    MoonBoard,
    SectionContent,
    VenusMapBoard,
  },
  watch: {
    foldedSections() {
      this.$nextTick(() => this.layoutPlanets());
    },
  },
  mounted() {
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => this.layoutPlanets());
      observer.observe(this.$refs.flow as HTMLElement);
      const mars = this.$refs.mars as HTMLElement | undefined;
      if (mars !== undefined) {
        observer.observe(mars);
      }
      observers.set(this, observer);
    }
    this.layoutPlanets();
  },
  beforeUnmount() {
    observers.get(this)?.disconnect();
    observers.delete(this);
  },
  methods: {
    /**
     * Puts the planets beside Mars when the widest of them fits there, and makes them as wide as the room
     * beside Mars, so they line up side by side when they can.
     *
     * The column under Mars is as wide as Mars, or a little wider when a section after Mars (Turmoil, usually)
     * is only a little wider than Mars, so that it still fits under Mars rather than going below the planets.
     */
    layoutPlanets(): void {
      const flow = this.$refs.flow as HTMLElement | undefined;
      const mars = this.$refs.mars as HTMLElement | undefined;
      const planets = this.$refs.planets as HTMLElement | undefined;
      if (flow === undefined || mars === undefined || planets === undefined) {
        this.side = false;
        return;
      }
      const marsWidth = mars.offsetWidth;
      // Widths the column under Mars could have: Mars's own, or that of a section only a little wider. Only the
      // sections right after Mars count: the first one too wide goes below the planets, and so does all after it.
      const columns = [marsWidth];
      for (const section of Array.from(flow.querySelectorAll<HTMLElement>('.boards-flow__mercury, .board-section:not(.board-section--collapsed)'))) {
        const width = minContentWidth(section);
        if (width > marsWidth + UNDER_MARS_TOLERANCE) {
          break;
        }
        if (width > marsWidth) {
          columns.push(width);
        }
      }
      columns.sort((a, b) => b - a);
      let widest = 0;
      for (const child of Array.from(planets.children)) {
        if (child instanceof HTMLElement && child.tagName !== 'A' && !child.classList.contains('mercury-acts')) {
          widest = Math.max(widest, child.offsetWidth);
        }
      }
      // A little slack once beside Mars, so a scroll bar coming or going doesn't flip the layout back and forth.
      const needed = widest - (this.side ? SIDE_SLACK : 0);
      const roomBeside = (left: number) => flow.clientWidth - left - MARS_PLANETS_GAP - 2;
      // The widest column the planets still fit beside.
      const left = columns.find((width) => roomBeside(width) >= needed);
      this.side = widest > 0 && left !== undefined;
      this.planetsWidth = Math.floor(roomBeside(left ?? marsWidth));
    },
    highlightSpace(spaceId: SpaceId) {
      scrollToSpace(spaceId);

      const regions = ['main_board', 'moon_board', 'moon_board_outer_spaces', 'venus_map_board'];
      for (const region of regions) {
        const board = document.getElementById(region);
        if (board !== null) {
          const array = board.getElementsByClassName('board-log-highlight');
          for (let i = 0, length = array.length; i < length; i++) {
            const element = array[i] as HTMLElement;
            if (element.getAttribute('data_log_highlight_id') === spaceId) {
              element.classList.add('highlight');
              setTimeout(() => {
                element.classList.remove('highlight');
              }, 3000);
              return;
            }
          }
        }
      }
    },
  },
});
</script>
