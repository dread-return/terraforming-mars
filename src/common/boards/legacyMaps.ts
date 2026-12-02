import {BoardName} from './BoardName';
import {SpaceBonus} from './SpaceBonus';
import {SpaceName} from './SpaceName';
import {SpaceId} from '../Types';

/**
 * Shared data for the Legacy of Mars boards (FryxGames), used by the server, which builds the
 * boards, and the client, which draws them.
 *
 * Each board prints a bonus on each of its eight space areas. In the game, the off-Mars spaces
 * (Ganymede Colony, Phobos Space Haven, Stanford Torus, ...) stay in their usual places, and the
 * printed bonuses are dealt out to them at random each game (see assignSlotBonuses).
 */

/** The bonuses printed on a board's space areas. */
export type LegacySlots = ReadonlyArray<ReadonlyArray<SpaceBonus>>;

const MC4 = [SpaceBonus.MEGACREDITS, SpaceBonus.MEGACREDITS, SpaceBonus.MEGACREDITS, SpaceBonus.MEGACREDITS];

// Mission 1, Mars. Left, top to bottom: a wild resource, a card, an asteroid, 4 M€. Right: 2 titanium,
// 4 M€, a rocket (not used here), an asteroid.
const LEGACY_MARS_SLOTS: LegacySlots = [
  [SpaceBonus.STANDARD_RESOURCE], [SpaceBonus.TITANIUM, SpaceBonus.TITANIUM],
  [SpaceBonus.DRAW_CARD], MC4,
  [SpaceBonus.ASTEROID], [],
  MC4, [SpaceBonus.ASTEROID],
];

// Mission 2, Ganymede: a card, 2 titanium, 4 M€, a wild resource, 2 M€, a rocket (not used here),
// an asteroid.
const LEGACY_GANYMEDE_SLOTS: LegacySlots = [
  [SpaceBonus.DRAW_CARD], [SpaceBonus.TITANIUM, SpaceBonus.TITANIUM], MC4, [SpaceBonus.STANDARD_RESOURCE],
  [SpaceBonus.MEGACREDITS, SpaceBonus.MEGACREDITS], [], [SpaceBonus.ASTEROID],
];

// Mission 3, Medea: 4 M€ twice, 2 titanium, a card twice, a wild resource, a rocket (not used here),
// 1 titanium.
const LEGACY_MEDEA_SLOTS: LegacySlots = [
  MC4, [SpaceBonus.TITANIUM, SpaceBonus.TITANIUM], [SpaceBonus.DRAW_CARD], MC4,
  [SpaceBonus.DRAW_CARD], [SpaceBonus.STANDARD_RESOURCE], [], [SpaceBonus.TITANIUM],
];

// Mission 4, Proxima: 2 titanium, a rocket (not used here), an asteroid, 4 M€, a card, an asteroid,
// 4 M€.
const LEGACY_PROXIMA_SLOTS: LegacySlots = [
  [SpaceBonus.TITANIUM, SpaceBonus.TITANIUM], [], [SpaceBonus.ASTEROID], MC4,
  [SpaceBonus.DRAW_CARD], [SpaceBonus.ASTEROID], MC4,
];

/** The space areas of the Legacy boards. */
export const LEGACY_SLOTS: Partial<Record<BoardName, LegacySlots>> = {
  [BoardName.LEGACY_MARS]: LEGACY_MARS_SLOTS,
  [BoardName.LEGACY_GANYMEDE]: LEGACY_GANYMEDE_SLOTS,
  [BoardName.LEGACY_MEDEA]: LEGACY_MEDEA_SLOTS,
  [BoardName.LEGACY_PROXIMA]: LEGACY_PROXIMA_SLOTS,
};

/** The off-Mars spaces that can get a space-area bonus. Mercury's two spaces are on Mercury, so they don't. */
export const OFF_PLANET_BONUS_SPACES: ReadonlyArray<SpaceId> = [
  SpaceName.GANYMEDE_COLONY,
  SpaceName.PHOBOS_SPACE_HAVEN,
  SpaceName.STANFORD_TORUS,
  SpaceName.DAWN_CITY,
  SpaceName.LUNA_METROPOLIS,
  SpaceName.MAXWELL_BASE,
  SpaceName.STRATOPOLIS,
  SpaceName.VENERA_BASE,
  SpaceName.CERES_SPACEPORT,
  SpaceName.LUNAR_EMBASSY,
  SpaceName.DYSON_SCREENS,
  SpaceName.SIDERALIS,
  SpaceName.MAIN_DOCKING_STATION,
  SpaceName.FLYING_GARDEN,
  SpaceName.SPACE_SOLARIUM,
];

/**
 * Mission 1, Mars: the two north pole spaces where you may pay to place an ocean as a placement
 * bonus (like the bottom of Hellas). They keep their place when the board is randomized.
 */
export const LEGACY_MARS_OCEAN_BONUS_COSTS: Readonly<Partial<Record<SpaceId, number>>> = {
  '04': 10,
  '05': 8,
} as Record<SpaceId, number>;

/** How many glaciers Medea starts with, placed at random (Leo, 2026-12-01). */
export const LEGACY_MEDEA_STARTING_GLACIERS = 11;

/** The temperature at which glaciers start to melt. */
export const GLACIER_MELT_TEMPERATURE = 0;

/**
 * The boards that show a rules tile beside the board: glaciers (Mars, Ganymede, Medea), and Proxima's
 * zones and fixed ice.
 */
export const GLACIER_BOARDS: ReadonlyArray<BoardName> = [BoardName.LEGACY_MARS, BoardName.LEGACY_GANYMEDE, BoardName.LEGACY_MEDEA, BoardName.LEGACY_PROXIMA];
