import {BoardName} from './BoardName';
import {SpaceBonus} from './SpaceBonus';
import {SpaceName} from './SpaceName';
import {SpaceId} from '../Types';

/**
 * Shared data for the Legacy of Mars boards (FryxGames), used by the server, which builds the
 * boards, and the client, which draws them.
 *
 * Each board has eight space areas around the planet (four on each side). The off-Mars spaces in the
 * game (Ganymede Colony, Phobos Space Haven, Stanford Torus...) are put on them in the order of
 * OFF_PLANET_ORDER, and placing a tile there also gives the bonus printed on that space area.
 * Off-Mars spaces past the eighth have no space area and are drawn under the board.
 */

/** The bonus printed on each space area, in fill order: left top, right top, left second, right second, and so on. */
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

/** The space areas of the Legacy boards. */
export const LEGACY_SLOTS: Partial<Record<BoardName, LegacySlots>> = {
  [BoardName.LEGACY_MARS]: LEGACY_MARS_SLOTS,
};

/** The order off-Mars spaces take the space areas. Mercury's two spaces are drawn on its own panel. */
export const OFF_PLANET_ORDER: ReadonlyArray<SpaceId> = [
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

/** Which space area (index into the board's slots) each of the given off-Mars spaces takes. */
export function legacySlotAssignment(boardName: BoardName, presentIds: ReadonlyArray<SpaceId>): Map<SpaceId, number> {
  const slots = LEGACY_SLOTS[boardName] ?? [];
  const present = new Set(presentIds);
  const result = new Map<SpaceId, number>();
  for (const id of OFF_PLANET_ORDER) {
    if (result.size >= slots.length) {
      break;
    }
    if (present.has(id)) {
      result.set(id, result.size);
    }
  }
  return result;
}

/**
 * Mission 1, Mars: the two north pole spaces where you may pay to place an ocean as a placement
 * bonus (like the bottom of Hellas). They keep their place when the board is randomized.
 */
export const LEGACY_MARS_OCEAN_BONUS_COSTS: Readonly<Partial<Record<SpaceId, number>>> = {
  '04': 10,
  '05': 8,
} as Record<SpaceId, number>;

/** The temperature at which glaciers start to melt. */
export const GLACIER_MELT_TEMPERATURE = 0;
