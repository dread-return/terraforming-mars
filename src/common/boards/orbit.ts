import {BoardName} from './BoardName';
import {Color} from '../Color';

/**
 * Orbit, from The Legacy of Mars (Missions 2 to 4): planets players can visit to make a trade.
 *
 * As an action, a player may visit one planet a generation, and each planet takes one visitor a
 * generation (first come, first served). The trades are read off the boards; where a board's trade
 * uses workers (not in this fork), M€ or a payment stand in for them.
 */
export type OrbitPlanet = 'venus' | 'earth' | 'mars' | 'ceres' | 'io' | 'titan';

export const ORBIT_PLANETS: Partial<Record<BoardName, ReadonlyArray<OrbitPlanet>>> = {
  [BoardName.LEGACY_GANYMEDE]: ['venus', 'earth', 'mars', 'ceres', 'io', 'titan'],
};

export const ORBIT_PLANET_NAMES: Record<OrbitPlanet, string> = {
  venus: 'Venus',
  earth: 'Earth',
  mars: 'Mars',
  ceres: 'Ceres',
  io: 'Io',
  titan: 'Titan',
};

/** What each visit costs and gives, as shown to players. */
export const ORBIT_TRADES: Record<OrbitPlanet, string> = {
  venus: 'Discard 2 cards to gain 1 TR',
  earth: 'Spend 2 plants to gain 7 M€',
  mars: 'Spend 1 titanium to gain 3 plants',
  ceres: 'Spend 5 M€ to gain 2 titanium',
  io: 'Spend 2 steel to gain 7 heat',
  titan: 'Spend 1 standard resource to increase your heat production 1 step',
};

export type OrbitModel = {
  planets: Array<{planet: OrbitPlanet, visitedBy?: Color}>;
};
