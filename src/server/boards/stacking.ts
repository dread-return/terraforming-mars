import {TileType} from '../../common/TileType';
import {Space} from './Space';

/** Tiles another tile may be placed on top of (see canStackOn). */
const STACKABLE_TILES: ReadonlySet<TileType> = new Set([TileType.OCEAN, TileType.CITY, TileType.GREENERY, TileType.MOON_HABITAT]);

/**
 * Whether another tile (an ocean city, a dome or wilderness, a Rob Antilles tile, a postlude...) may go on top of the
 * tile on `space`. Only a plain ocean (glaciers included: they are oceans), city or greenery can be built on, and only
 * once: not one that already covers another tile, has an upgrade or carries a postlude (Leo, 2026-12-16).
 * City postludes are the exception: they go on any city (see Postludes.spacesFor).
 *
 * Kept apart from Board.ts, which card modules can't import early without an import cycle.
 */
export function canStackOn(space: Space): boolean {
  const tile = space.tile;
  return tile !== undefined && STACKABLE_TILES.has(tile.tileType) &&
    tile.covers === undefined && tile.upgrade === undefined && tile.postlude === undefined;
}
