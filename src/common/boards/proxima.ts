import {BoardName} from './BoardName';
import {SpaceId} from '../Types';

/**
 * The Legacy of Mars, Mission 4: Proxima, a tidally locked planet. Its 78 spaces run in rows of
 * 6, 7, 8, 9, 10, 11, 10, 9 and 8 (the top nine rows of Amazonis Planitia's shape), from the sunlit
 * side at the top to the dark side at the bottom, in four zones:
 *
 * - the Furnace Zone (rows 1-2): you can only build on a space you have reserved.
 * - the Desert Zone (rows 3-4): no greenery; its oceans are water.
 * - the Twilight Zone (rows 5-6): the only place for greenery.
 * - the Frozen Zone (rows 7-9): no greenery; its oceans are ice.
 */
export const PROXIMA_TILES_PER_ROW: ReadonlyArray<number> = [6, 7, 8, 9, 10, 11, 10, 9, 8];

export type ProximaZone = 'furnace' | 'desert' | 'twilight' | 'frozen';

/** The first row of each zone; the zones run top to bottom. */
const ZONE_FIRST_ROWS: ReadonlyArray<[ProximaZone, number]> = [['furnace', 0], ['desert', 2], ['twilight', 4], ['frozen', 6]];

/** The id of the first space of each row (ids start at 03, after the two colony spaces). */
const ROW_FIRST_IDS: ReadonlyArray<number> = PROXIMA_TILES_PER_ROW.reduce<Array<number>>(
  (acc, _count, row) => [...acc, row === 0 ? 3 : acc[row - 1] + PROXIMA_TILES_PER_ROW[row - 1]], []);

/** The row of a space on Proxima's map (0 to 8), or undefined for an off-map space. */
export function proximaRow(spaceId: SpaceId): number | undefined {
  const id = Number(spaceId);
  if (!Number.isInteger(id) || id < 3 || id >= 3 + PROXIMA_TILES_PER_ROW.reduce((a, b) => a + b, 0)) {
    return undefined;
  }
  let row = 0;
  while (row + 1 < ROW_FIRST_IDS.length && id >= ROW_FIRST_IDS[row + 1]) {
    row++;
  }
  return row;
}

/** The zone of a space on Proxima's map, or undefined for an off-map space. */
export function proximaZone(spaceId: SpaceId): ProximaZone | undefined {
  const row = proximaRow(spaceId);
  if (row === undefined) {
    return undefined;
  }
  let zone: ProximaZone = 'furnace';
  for (const [z, first] of ZONE_FIRST_ROWS) {
    if (row >= first) {
      zone = z;
    }
  }
  return zone;
}

export function isProxima(boardName: BoardName): boolean {
  return boardName === BoardName.LEGACY_PROXIMA;
}

/** What the Protection standard project costs: 5 M€ and 1 energy. */
export const PROXIMA_PROTECTION_COST = 5;
