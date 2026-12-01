import {SpaceId} from '@/common/Types';

/**
 * Layout of the Legacy of Mars boards (LegacyBoard.vue): the planet in the middle, its hex map over
 * it, the global parameter tracks as arcs around it, and the eight space areas outside them.
 *
 * Angles are in degrees on screen: 0 points right, 90 points down.
 */
export const LEGACY_BOARD_WIDTH = 800;
export const LEGACY_BOARD_HEIGHT = 660;
export const LEGACY_CENTER_X = 400;
export const LEGACY_CENTER_Y = 334;
export const LEGACY_PLANET_RADIUS = 232;
/** The radius of the track cells' centres. */
export const LEGACY_TRACK_RADIUS = 256;
/** The radius of the track bonus icons' centres. */
export const LEGACY_BONUS_RADIUS = 286;
/** The radius of the space areas' centres. */
export const LEGACY_SLOT_RADIUS = 354;

const HEX_STEP_X = 49;
const ROW_STEP_Y = 41;
const SPACE_WIDTH = 46;
const SPACE_HEIGHT = 51;

export type Point = {x: number, y: number};

/** A point at `radius` from the centre of the planet, at `angle` degrees. */
export function polar(angle: number, radius: number): Point {
  const rad = angle * Math.PI / 180;
  return {x: LEGACY_CENTER_X + radius * Math.cos(rad), y: LEGACY_CENTER_Y + radius * Math.sin(rad)};
}

/**
 * The top left corner of each Mars space, for a map laid out row by row with `tilesPerRow` hexes per
 * row, centred on the planet. The spaces are numbered in reading order from `firstId`.
 */
export function hexPositions(tilesPerRow: ReadonlyArray<number>, firstId: number): Map<SpaceId, {left: number, top: number}> {
  const positions = new Map<SpaceId, {left: number, top: number}>();
  let id = firstId;
  const middleRow = (tilesPerRow.length - 1) / 2;
  tilesPerRow.forEach((count, row) => {
    for (let i = 0; i < count; i++) {
      const x = LEGACY_CENTER_X + (i - (count - 1) / 2) * HEX_STEP_X;
      const y = LEGACY_CENTER_Y + (row - middleRow) * ROW_STEP_Y;
      const spaceId = (id < 10 ? '0' + id : String(id)) as SpaceId;
      positions.set(spaceId, {left: Math.round(x - SPACE_WIDTH / 2), top: Math.round(y - SPACE_HEIGHT / 2)});
      id++;
    }
  });
  return positions;
}

/** The angles of the eight space areas, in fill order: left top, right top, left second, right second, and so on. */
export const LEGACY_SLOT_ANGLES: ReadonlyArray<number> = [212, -32, 192, -12, 168, 12, 148, 32];

/** The top left corner of the space area at `slot` (an index into LEGACY_SLOT_ANGLES). */
export function slotPosition(slot: number): {left: number, top: number} {
  const p = polar(LEGACY_SLOT_ANGLES[slot], LEGACY_SLOT_RADIUS);
  return {left: Math.round(p.x - SPACE_WIDTH / 2), top: Math.round(p.y - SPACE_HEIGHT / 2)};
}

/** An SVG path for the arc from `start` to `end` degrees at `radius`, drawn clockwise or not as needed. */
export function arcPath(start: number, end: number, radius: number): string {
  const a = polar(start, radius);
  const b = polar(end, radius);
  const sweep = end > start ? 1 : 0;
  const large = Math.abs(end - start) > 180 ? 1 : 0;
  return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} A ${radius} ${radius} 0 ${large} ${sweep} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}
