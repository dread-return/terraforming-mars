import {BoardName} from './BoardName';
import {Color} from '../Color';

/**
 * Orbit, from The Legacy of Mars (Missions 2 to 4): planets players can visit to make a trade.
 *
 * As an action, a player may visit one planet a generation, and each planet takes one visitor a
 * generation (first come, first served). On some boards (Medea) each player's ship first has to
 * travel the orbit track: one step per action (or from a track bonus) until it reaches the planets.
 * The trades are read off the boards; where a board's trade uses workers (not in this fork), M€ or
 * a payment stand in for them. "Standard resource" here never includes M€.
 */
export type OrbitPlanet = 'venus' | 'earth' | 'mars' | 'ceres' | 'io' | 'titan' |
  'triton' | 'ganymede' | 'proxima' | 'eridani' | 'tauceti' | 'medea';

export const ORBIT_PLANETS: Partial<Record<BoardName, ReadonlyArray<OrbitPlanet>>> = {
  [BoardName.LEGACY_GANYMEDE]: ['venus', 'earth', 'mars', 'ceres', 'io', 'titan'],
  [BoardName.LEGACY_MEDEA]: ['earth', 'triton', 'ganymede', 'proxima', 'eridani', 'tauceti'],
  [BoardName.LEGACY_PROXIMA]: ['earth', 'mars', 'ganymede', 'tauceti', 'medea', 'eridani'],
};

/** How many steps of the orbit track a ship travels before it can visit the planets. */
export const ORBIT_TRACK_STEPS: Partial<Record<BoardName, number>> = {
  [BoardName.LEGACY_MEDEA]: 3,
  [BoardName.LEGACY_PROXIMA]: 2,
};

export const ORBIT_PLANET_NAMES: Record<OrbitPlanet, string> = {
  venus: 'Venus',
  earth: 'Earth',
  mars: 'Mars',
  ceres: 'Ceres',
  io: 'Io',
  titan: 'Titan',
  triton: 'Triton',
  ganymede: 'Ganymede',
  proxima: 'Proxima',
  eridani: 'Eridani',
  tauceti: 'Tau Ceti',
  medea: 'Medea',
};

/** What each visit costs and gives, as shown to players. */
export const ORBIT_TRADES: Record<OrbitPlanet, string> = {
  venus: 'Discard 2 cards to gain 1 TR',
  earth: 'Spend 2 plants to gain 7 M€',
  mars: 'Spend 1 titanium to gain 3 plants',
  ceres: 'Spend 5 M€ to gain 2 titanium',
  io: 'Spend 2 steel to gain 7 heat',
  titan: 'Spend 1 standard resource (not M€) to increase your heat production 1 step',
  triton: 'Spend any number of titanium to gain 3 M€ for each',
  ganymede: 'Spend 3 M€ to increase your energy production 1 step',
  proxima: 'Spend 6 of one standard resource (not M€) to gain 1 TR',
  eridani: 'Spend 2 of one standard resource (not M€) to gain 2 of another',
  tauceti: 'Spend 2 titanium to raise radiation protection 1 step',
  medea: 'Spend 6 M€ or discard 2 cards to gain 8 M€',
};

export type OrbitModel = {
  planets: Array<{planet: OrbitPlanet, visitedBy?: Color}>;
  /** The orbit track's length, and where each player's ship is on it (absent when the board has none). */
  trackSteps?: number;
  ships?: Array<{color: Color, position: number}>;
};
