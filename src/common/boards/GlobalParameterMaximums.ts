import {BoardName} from './BoardName';
import {Expansion} from '../cards/GameModule';
import * as constants from '@/common/constants';

/**
 * The maximum values of the four Mars global parameters, and how far one step moves each.
 */
export type GlobalParameterMaximums = {
  oceans: number;
  temperature: number;
  oxygen: number;
  venus: number;
  /** Degrees per temperature step: 2, or 1 on the GIGA board. */
  temperatureStep: number;
  /** Percent per oxygen step: 1, or 0.5 on the GIGA board. */
  oxygenStep: number;
  /**
   * Percent per Venus step: 2, or 1 on the GIGA board. Amazonis Planitia moves 1% per step past 30%,
   * see venusScale.ts.
   */
  venusStep: number;
  /** Where the oxygen track starts: 0%, or higher on some Legacy of Mars boards. */
  oxygenMin: number;
  /** Where the temperature track starts: -30 °C, or another value on some Legacy of Mars boards. */
  temperatureMin: number;
  /**
   * True when card requirements are read as a position along the track rather than a printed value
   * (the Legacy of Mars boards, whose tracks differ from Tharsis). See requirementScale.ts.
   */
  scaledRequirements: boolean;
  /**
   * The temperature track's values in order, when its steps are uneven (Legacy of Mars, Ganymede).
   * Absent on every other board, whose track runs from temperatureMin to temperature in
   * temperatureStep steps. See temperatureTrack.ts.
   */
  temperatureValues?: ReadonlyArray<number>;
  /**
   * The radiation track (Legacy of Mars, Medea and Proxima): radiation protection in µT, from
   * radiationMin to radiation in radiationStep steps. Absent on boards without it. See Radiation.ts.
   */
  radiation?: {min: number, max: number, step: number};
};

const STANDARD_MAXIMUMS: GlobalParameterMaximums = {
  oceans: constants.MAX_OCEAN_TILES,
  temperature: constants.MAX_TEMPERATURE,
  oxygen: constants.MAX_OXYGEN_LEVEL,
  venus: constants.MAX_VENUS_SCALE,
  temperatureStep: 2,
  oxygenStep: 1,
  venusStep: 2,
  oxygenMin: constants.MIN_OXYGEN_LEVEL,
  temperatureMin: constants.MIN_TEMPERATURE,
  scaledRequirements: false,
};

const AMAZONIS_PLANITIA_MAXIMUMS: GlobalParameterMaximums = {
  ...STANDARD_MAXIMUMS,
  oceans: constants.MAX_OCEAN_TILES_AMAZONIS,
  temperature: constants.MAX_TEMPERATURE_AMAZONIS,
  oxygen: constants.MAX_OXYGEN_LEVEL_AMAZONIS,
  venus: constants.MAX_VENUS_SCALE_AMAZONIS,
};

// The GIGA board keeps the scales but halves the steps: -30 to +10 °C in 40 steps, 0 to 15% oxygen in
// 30 steps, 0 to 30% Venus in 30 steps, and 21 oceans.
const GIGA_MAXIMUMS: GlobalParameterMaximums = {
  oceans: constants.MAX_OCEAN_TILES_GIGA,
  temperature: constants.MAX_TEMPERATURE_GIGA,
  oxygen: constants.MAX_OXYGEN_LEVEL_GIGA,
  venus: constants.MAX_VENUS_SCALE_GIGA,
  temperatureStep: 1,
  oxygenStep: 0.5,
  venusStep: 1,
  oxygenMin: constants.MIN_OXYGEN_LEVEL,
  temperatureMin: constants.MIN_TEMPERATURE,
  scaledRequirements: false,
};

// The Legacy of Mars, Mission 1: oxygen 2% to 14%, temperature -30 to +8 °C, 15 oceans.
const LEGACY_MARS_MAXIMUMS: GlobalParameterMaximums = {
  ...STANDARD_MAXIMUMS,
  oceans: constants.MAX_OCEAN_TILES_LEGACY_MARS,
  oxygenMin: constants.MIN_OXYGEN_LEVEL_LEGACY_MARS,
  scaledRequirements: true,
};

// The Legacy of Mars, Mission 2 (Ganymede): oxygen 1% to 14%, no oceans (melting turns the ice into
// water instead), and a 47-value temperature track from -150 to +2 °C with uneven steps.
const LEGACY_GANYMEDE_TEMPERATURES: ReadonlyArray<number> = [
  -150, -145, -140, -135, -130, -125, -120, -115, -110, -105, -100,
  -96, -92, -88, -84, -80, -76, -72, -68, -64,
  -60, -57, -54, -51, -48, -45, -42, -39, -36, -33, -30,
  -28, -26, -24, -22, -20, -18, -16, -14, -12, -10, -8, -6, -4, -2, 0, 2,
];
const LEGACY_GANYMEDE_MAXIMUMS: GlobalParameterMaximums = {
  ...STANDARD_MAXIMUMS,
  oceans: 0,
  oxygenMin: 1,
  temperature: 2,
  temperatureMin: -150,
  temperatureValues: LEGACY_GANYMEDE_TEMPERATURES,
  scaledRequirements: true,
};

// The Legacy of Mars, Mission 3 (Medea): oxygen 7% to 23%, temperature -20 to +8 °C, radiation
// protection 10 to 36 µT, and no ocean track (Medea starts with glaciers instead).
const LEGACY_MEDEA_MAXIMUMS: GlobalParameterMaximums = {
  ...STANDARD_MAXIMUMS,
  oceans: 0,
  oxygen: 23,
  oxygenMin: 7,
  temperatureMin: -20,
  radiation: {min: 10, max: 36, step: 2},
  scaledRequirements: true,
};

// Proxima has no temperature track: a single value, so the track is always maxed and card
// temperature requirements count as met (see requirementScale.ts).
const LEGACY_PROXIMA_MAXIMUMS: GlobalParameterMaximums = {
  ...STANDARD_MAXIMUMS,
  oceans: 11,
  temperature: constants.MAX_TEMPERATURE,
  temperatureMin: constants.MAX_TEMPERATURE,
  radiation: {min: 0, max: 32, step: 2},
  scaledRequirements: true,
};

/**
 * Returns the maximums for the map `boardName`.
 *
 * `venusPhase2Track` is true when Venus Phase 2 is in play, whose 24-step Venus track (to 48%)
 * replaces the map's own. The GIGA board keeps its own Venus track.
 */
export function getGlobalParameterMaximums(boardName: BoardName, venusPhase2Track: boolean = false): Readonly<GlobalParameterMaximums> {
  switch (boardName) {
  case BoardName.GIGA:
    return GIGA_MAXIMUMS;
  case BoardName.LEGACY_MARS:
    return withVenusPhase2Track(LEGACY_MARS_MAXIMUMS, venusPhase2Track);
  case BoardName.LEGACY_GANYMEDE:
    return withVenusPhase2Track(LEGACY_GANYMEDE_MAXIMUMS, venusPhase2Track);
  case BoardName.LEGACY_MEDEA:
    return withVenusPhase2Track(LEGACY_MEDEA_MAXIMUMS, venusPhase2Track);
  case BoardName.LEGACY_PROXIMA:
    return withVenusPhase2Track(LEGACY_PROXIMA_MAXIMUMS, venusPhase2Track);
  case BoardName.AMAZONIS_PLANITIA:
    return withVenusPhase2Track(AMAZONIS_PLANITIA_MAXIMUMS, venusPhase2Track);
  default:
    return withVenusPhase2Track(STANDARD_MAXIMUMS, venusPhase2Track);
  }
}

/**
 * Whether a game with these expansions on this board uses Venus Phase 2's 24-step Venus track. The
 * GIGA board's own 30-step track takes its place.
 */
export function hasVenusPhase2Track(expansions: Partial<Record<Expansion, boolean>>, boardName?: BoardName): boolean {
  return expansions.venusphase2 === true && expansions.venus === true && boardName !== BoardName.GIGA;
}

/** Returns `maximums` with the Venus Phase 2 Venus maximum when `venusPhase2Track` is true. */
export function withVenusPhase2Track(maximums: Readonly<GlobalParameterMaximums>, venusPhase2Track: boolean): Readonly<GlobalParameterMaximums> {
  return venusPhase2Track ? {...maximums, venus: constants.MAX_VENUS_SCALE_VENUS_PHASE_2} : maximums;
}
