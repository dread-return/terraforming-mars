<!--
  The Legacy of Mars boards: the planet, its hex map, the global parameter tracks as arcs around it,
  and the eight space areas holding the off-Mars spaces. Layout in legacyLayout.ts.
-->
<template>
  <div class="board-cont board-cont--legacy" :class="'board-cont--legacy-' + slug">
    <div class="hide-tile-button-container">
      <div class="hide-tile-button" @click="$emit('toggleTileView')" data-test="hide-tiles-button" v-i18n>
        {{ tileView }} tiles
      </div>
    </div>

    <div class="board board--legacy" id="main_board" :style="boardStyle">
      <div class="legacy-planet" :style="planetStyle"></div>

      <svg class="legacy-track-bands" :width="LEGACY_BOARD_WIDTH" :height="LEGACY_BOARD_HEIGHT">
        <path v-for="track in tracks" :key="track.name" :d="track.band" :class="'legacy-track-band legacy-track-band--' + track.name" />
      </svg>

      <div class="global-numbers legacy-tracks">
        <div v-for="track in tracks" :key="track.name" :data-test="'legacy-track-' + track.name">
          <div v-for="cell in track.cells" :key="cell.value" :class="cell.css" :style="cell.style">{{ cell.label }}</div>
        </div>
        <div v-for="bonus in bonuses" :key="bonus.key" class="giga-dial-bonus legacy-track-bonus" :class="'giga-dial-bonus--' + bonus.icon" :style="bonus.style" :title="$t(bonus.title)"></div>
        <div v-for="label in labels" :key="label.key" class="legacy-track-label" :class="label.css" :style="label.style" v-html="label.html"></div>

        <div class="legacy-oceans" data-test="legacy-oceans">
          <div class="legacy-oceans-icon"></div>
          <img v-if="oceans_count === maximums.oceans" width="26" src="assets/misc/circle-checkmark.png" class="board-ocean-checkmark" :alt="$t('Completed!')">
          <span v-else>{{ oceans_count }}/{{ maximums.oceans }}</span>
        </div>
      </div>

      <div class="legacy-board-name">{{ title }}</div>

      <BoardSpace
        v-for="space in marsSpaces"
        :key="space.id"
        :space="space"
        :class="spaceClass(space)"
        :style="positionStyle(space)"
        :aresExtension="expansions.ares"
        :nuclearExpansion="expansions.nuclear"
        :tileView="tileView"
        data-test="board-space"
      />

      <!-- Inside #main_board, which SelectSpace already searches, so no #colony_spaces id here. -->
      <BoardSpace
        v-for="space in slottedSpaces"
        :key="space.id"
        :space="space"
        :text="spaceName(space)"
        class="legacy-off-planet"
        :style="slotStyle(space)"
        :tileView="tileView"
        data-test="off-mars-space"
      />
      <div v-for="slot in emptySlots" :key="'slot-' + slot.index" class="legacy-empty-slot" :style="slot.style">
        <Bonus :bonus="slot.bonus" />
      </div>
    </div>

    <div v-if="otherOffPlanetSpaces.length > 0" class="giga-outer-spaces legacy-outer-spaces" id="colony_spaces">
      <div v-for="space in otherOffPlanetSpaces" :key="space.id" class="giga-outer-space">
        <BoardSpace :space="space" :text="spaceName(space)" :tileView="tileView" style="margin: 0" />
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import {defineComponent} from 'vue';
import * as constants from '@/common/constants';
import BoardSpace from '@/client/components/BoardSpace.vue';
import Bonus from '@/client/components/Bonus.vue';
import {SpaceModel} from '@/common/models/SpaceModel';
import {SpaceType} from '@/common/boards/SpaceType';
import {SpaceId} from '@/common/Types';
import {TileView} from '@/client/components/board/TileView';
import {BoardName} from '@/common/boards/BoardName';
import {Expansion} from '@/common/cards/GameModule';
import {SpaceName} from '@/common/boards/SpaceName';
import {SpaceBonus} from '@/common/boards/SpaceBonus';
import {getGlobalParameterMaximums} from '@/common/boards/GlobalParameterMaximums';
import {GLACIER_MELT_TEMPERATURE, LEGACY_MARS_OCEAN_BONUS_COSTS, LEGACY_SLOTS, legacySlotAssignment} from '@/common/boards/legacyMaps';
import {venusThresholds} from '@/common/venusNext/VenusTrack';
import {STANDARD_TILES_PER_ROW} from '@/common/boards/standardTiles';
import {
  LEGACY_BOARD_HEIGHT, LEGACY_BOARD_WIDTH, LEGACY_BONUS_RADIUS, LEGACY_CENTER_X, LEGACY_CENTER_Y, LEGACY_PLANET_RADIUS,
  LEGACY_TRACK_RADIUS, arcPath, hexPositions, polar, slotPosition,
} from '@/client/components/board/legacyLayout';

type TrackName = 'oxygen' | 'temperature' | 'venus';
type TrackBonusIcon = 'heat-production' | 'temperature' | 'card' | 'tr' | 'colony';

/** A track drawn as an arc from `start` to `end` degrees, its first value at `start`. */
type TrackSpec = {
  name: TrackName,
  values: ReadonlyArray<number>,
  start: number,
  end: number,
  current: number,
  /** Which end of the track its label goes past. */
  labelAt: 'start' | 'end',
  bonuses: ReadonlyArray<{value: number, icon: TrackBonusIcon, title: string}>,
};

type BoardSpec = {
  title: string,
  slug: string,
  planet: string,
  tilesPerRow: ReadonlyArray<number>,
};

const BOARD_SPECS: Partial<Record<BoardName, BoardSpec>> = {
  [BoardName.LEGACY_MARS]: {title: 'Mission 1: Mars', slug: 'mars', planet: 'assets/board/legacy-mars.png', tilesPerRow: STANDARD_TILES_PER_ROW},
};

const OFF_PLANET_NAMES: Partial<Record<SpaceId, string>> = {
  [SpaceName.GANYMEDE_COLONY]: 'Ganymede Colony',
  [SpaceName.PHOBOS_SPACE_HAVEN]: 'Phobos Space Haven',
  [SpaceName.STANFORD_TORUS]: 'Stanford Torus',
  [SpaceName.LUNA_METROPOLIS]: 'Luna Metropolis',
  [SpaceName.DAWN_CITY]: 'Dawn City',
  [SpaceName.STRATOPOLIS]: 'Stratopolis',
  [SpaceName.MAXWELL_BASE]: 'Maxwell Base',
  [SpaceName.CERES_SPACEPORT]: 'Ceres Spaceport',
  [SpaceName.DYSON_SCREENS]: 'Dyson Screens',
  [SpaceName.LUNAR_EMBASSY]: 'Lunar Embassy',
  [SpaceName.VENERA_BASE]: 'Venera Base',
  [SpaceName.SIDERALIS]: 'Sideralis',
  [SpaceName.MAIN_DOCKING_STATION]: 'Main Docking Station',
  [SpaceName.FLYING_GARDEN]: 'Flying Garden',
  [SpaceName.SPACE_SOLARIUM]: 'Space Solarium',
  [SpaceName.NEITH_HQ]: 'Neith HQ',
};

/** Spaces drawn elsewhere: Mercury's two spaces are on its own panel. */
const NOT_ON_BOARD: ReadonlyArray<string> = [SpaceName.NEW_POMPEII, SpaceName.SHADOW_FOREST];

function range(from: number, to: number, step: number): Array<number> {
  const values: Array<number> = [];
  for (let v = from; v <= to + 1e-9; v += step) {
    values.push(Math.round(v * 10) / 10);
  }
  return values;
}

/** Centres an element on (x, y). */
function placeAt(x: number, y: number): Record<string, string> {
  return {left: `${x.toFixed(1)}px`, top: `${y.toFixed(1)}px`, transform: 'translate(-50%, -50%)'};
}

export default defineComponent({
  name: 'LegacyBoard',
  emits: ['toggleTileView'],
  components: {
    BoardSpace,
    Bonus,
  },
  props: {
    boardName: {
      type: String as () => BoardName,
      required: true,
    },
    spaces: {
      type: Array as () => ReadonlyArray<SpaceModel>,
      required: true,
    },
    venusScaleLevel: {
      type: Number,
      required: true,
    },
    venusPhase2Track: {
      type: Boolean,
      default: false,
    },
    oceans_count: {
      type: Number,
      default: 0,
    },
    oxygen_level: {
      type: Number,
      default: 0,
    },
    temperature: {
      type: Number,
      default: constants.MIN_TEMPERATURE,
    },
    expansions: {
      type: Object as () => Record<Expansion, boolean>,
      required: true,
    },
    // True when the Venus scale is drawn around the Venus map instead.
    hideVenusTrack: {
      type: Boolean,
      default: false,
    },
    tileView: {
      type: String as () => TileView,
      default: 'show',
    },
  },
  data() {
    return {LEGACY_BOARD_WIDTH, LEGACY_BOARD_HEIGHT};
  },
  methods: {
    positionStyle(space: SpaceModel): Record<string, string> {
      const position = this.positions.get(space.id);
      return position === undefined ? {} : {margin: `${position.top}px 0 0 ${position.left}px`};
    },
    spaceClass(space: SpaceModel): Record<string, boolean> {
      const cost = this.boardName === BoardName.LEGACY_MARS ? LEGACY_MARS_OCEAN_BONUS_COSTS[space.id] : undefined;
      return {
        [`legacy-ocean-cost-${cost}`]: cost !== undefined && space.bonus.includes(SpaceBonus.OCEAN),
      };
    },
    slotStyle(space: SpaceModel): Record<string, string> {
      const slot = this.slotAssignment.get(space.id);
      if (slot === undefined) {
        return {};
      }
      const p = slotPosition(slot);
      return {margin: `${p.top}px 0 0 ${p.left}px`};
    },
    spaceName(space: SpaceModel): string {
      return OFF_PLANET_NAMES[space.id] ?? '';
    },
  },
  computed: {
    spec(): BoardSpec {
      const spec = BOARD_SPECS[this.boardName];
      if (spec === undefined) {
        throw new Error('Not a Legacy of Mars board: ' + this.boardName);
      }
      return spec;
    },
    title(): string {
      return this.spec.title;
    },
    slug(): string {
      return this.spec.slug;
    },
    maximums() {
      return getGlobalParameterMaximums(this.boardName, this.venusPhase2Track);
    },
    boardStyle(): Record<string, string> {
      return {width: `${LEGACY_BOARD_WIDTH}px`, height: `${LEGACY_BOARD_HEIGHT}px`};
    },
    planetStyle(): Record<string, string> {
      const size = LEGACY_PLANET_RADIUS * 2;
      return {
        left: `${LEGACY_CENTER_X - LEGACY_PLANET_RADIUS}px`,
        top: `${LEGACY_CENTER_Y - LEGACY_PLANET_RADIUS}px`,
        width: `${size}px`,
        height: `${size}px`,
        backgroundImage: `url(${this.spec.planet})`,
      };
    },
    positions(): Map<SpaceId, {left: number, top: number}> {
      // The first two spaces are always Ganymede Colony and Phobos Space Haven, so Mars starts at 03.
      return hexPositions(this.spec.tilesPerRow, 3);
    },
    marsSpaces(): Array<SpaceModel> {
      return this.spaces
        .filter((s) => s.spaceType !== SpaceType.COLONY)
        .toSorted((a, b) => parseInt(a.id) - parseInt(b.id));
    },
    offPlanetSpaces(): Array<SpaceModel> {
      return this.spaces.filter((s) => s.spaceType === SpaceType.COLONY && !NOT_ON_BOARD.includes(s.id));
    },
    slotAssignment(): Map<SpaceId, number> {
      return legacySlotAssignment(this.boardName, this.offPlanetSpaces.map((s) => s.id));
    },
    slottedSpaces(): Array<SpaceModel> {
      return this.offPlanetSpaces.filter((s) => this.slotAssignment.has(s.id));
    },
    // Space areas no off-Mars space is using: drawn empty, with their printed bonus.
    emptySlots(): Array<{index: number, bonus: Array<SpaceBonus>, style: Record<string, string>}> {
      const used = new Set(this.slotAssignment.values());
      const slots = LEGACY_SLOTS[this.boardName] ?? [];
      return slots.map((bonus, index) => ({index, bonus: [...bonus]}))
        .filter((slot) => !used.has(slot.index))
        .map((slot) => {
          const p = slotPosition(slot.index);
          return {...slot, style: {left: `${p.left}px`, top: `${p.top}px`}};
        });
    },
    otherOffPlanetSpaces(): Array<SpaceModel> {
      return this.offPlanetSpaces.filter((s) => !this.slotAssignment.has(s.id));
    },
    showVenus(): boolean {
      return this.expansions.venus === true && !this.hideVenusTrack;
    },
    trackSpecs(): Array<TrackSpec> {
      const max = this.maximums;
      const specs: Array<TrackSpec> = [
        {
          name: 'oxygen',
          values: range(max.oxygenMin, max.oxygen, max.oxygenStep),
          start: -142, end: -38,
          // Before the game starts the oxygen level isn't passed in; show the start of the track.
          current: Math.max(this.oxygen_level, max.oxygenMin),
          labelAt: 'start',
          bonuses: [{value: constants.OXYGEN_LEVEL_FOR_TEMPERATURE_BONUS, icon: 'temperature', title: 'Temperature'}],
        },
        {
          name: 'temperature',
          values: range(max.temperatureMin, max.temperature, max.temperatureStep),
          start: 82, end: -18,
          current: Math.max(this.temperature, max.temperatureMin),
          labelAt: 'start',
          bonuses: [
            {value: constants.TEMPERATURE_BONUS_FOR_HEAT_1, icon: 'heat-production', title: 'Heat production'},
            {value: constants.TEMPERATURE_BONUS_FOR_HEAT_2, icon: 'heat-production', title: 'Heat production'},
          ],
        },
      ];
      if (this.showVenus) {
        specs.push({
          name: 'venus',
          values: range(constants.MIN_VENUS_SCALE, max.venus, max.venusStep),
          start: 100, end: 186,
          current: this.venusScaleLevel,
          labelAt: 'end',
          bonuses: venusThresholds(this.boardName, this.venusPhase2Track).map((t) => ({
            value: t.value,
            icon: t.bonus === 'drawcard' ? 'card' : t.bonus,
            title: t.bonus === 'drawcard' ? 'Card' : t.bonus === 'tr' ? 'TR' : 'Colony',
          })),
        });
      }
      return specs;
    },
    tracks() {
      return this.trackSpecs.map((spec) => {
        const n = spec.values.length;
        const angleOf = (idx: number) => spec.start + (spec.end - spec.start) * (n === 1 ? 0 : idx / (n - 1));
        const pad = (spec.end > spec.start ? 1 : -1) * 4;
        return {
          name: spec.name,
          band: arcPath(spec.start - pad, spec.end + pad, LEGACY_TRACK_RADIUS),
          cells: spec.values.map((value, idx) => {
            const p = polar(angleOf(idx), LEGACY_TRACK_RADIUS);
            const css = ['global-numbers-value', 'legacy-track-value', 'legacy-track-value--' + spec.name];
            if (value === spec.current) {
              css.push('val-is-active');
            }
            const label = spec.name === 'temperature' && value > 0 ? `+${value}` : String(value);
            return {value, label, css, style: placeAt(p.x, p.y)};
          }),
          angleOf,
        };
      });
    },
    bonuses() {
      const result: Array<{key: string, icon: TrackBonusIcon, title: string, style: Record<string, string>}> = [];
      this.trackSpecs.forEach((spec, trackIdx) => {
        const angleOf = this.tracks[trackIdx].angleOf;
        for (const bonus of spec.bonuses) {
          const idx = spec.values.indexOf(bonus.value);
          if (idx < 0) {
            continue;
          }
          const p = polar(angleOf(idx), LEGACY_BONUS_RADIUS);
          result.push({key: `${spec.name}-${bonus.value}`, icon: bonus.icon, title: bonus.title, style: placeAt(p.x, p.y)});
        }
      });
      return result;
    },
    labels() {
      const labels: Array<{key: string, html: string, css: string, style: Record<string, string>}> = [];
      for (const spec of this.trackSpecs) {
        const direction = spec.end > spec.start ? 1 : -1;
        const angle = spec.labelAt === 'start' ? spec.start - direction * 10 : spec.end + direction * 10;
        const p = polar(angle, LEGACY_TRACK_RADIUS + 4);
        const html = spec.name === 'oxygen' ? 'O<sub>2</sub>' : spec.name === 'temperature' ? '&deg;C' : '%';
        labels.push({key: spec.name, html, css: 'legacy-track-label--' + spec.name, style: placeAt(p.x, p.y)});
      }
      // Glaciers melt from 0 °C: marked next to that part of the temperature track.
      const temperatureIdx = this.trackSpecs.findIndex((s) => s.name === 'temperature');
      if (temperatureIdx >= 0) {
        const spec = this.trackSpecs[temperatureIdx];
        const idx = spec.values.indexOf(GLACIER_MELT_TEMPERATURE);
        if (idx >= 0) {
          const angle = (this.tracks[temperatureIdx].angleOf(idx) + spec.end) / 2;
          const p = polar(angle, LEGACY_BONUS_RADIUS + 4);
          labels.push({key: 'melt', html: '&#10052; melt', css: 'legacy-track-label--melt', style: placeAt(p.x, p.y)});
        }
      }
      return labels;
    },
  },
});
</script>
