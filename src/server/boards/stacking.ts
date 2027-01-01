import {HAZARD_TILES, TileType} from '../../common/TileType';
import {SpaceBonus} from '@/common/boards/SpaceBonus';
import {inplaceRemove} from '@/common/utils/utils';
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

/** Whether the tile on `space` covers a hazard. Then it gave no area bonus, unlike a tile on top of any other tile. */
export function coversHazard(space: Space): boolean {
  return space.tile?.covers !== undefined && HAZARD_TILES.has(space.tile.covers.tileType);
}

/** Adds a bonus to the empty area `space` for whoever places the first tile there, unlike its printed bonuses. */
export function layBonus(space: Space, bonus: SpaceBonus): void {
  space.bonus.push(bonus);
  space.laidBonus = [...(space.laidBonus ?? []), bonus];
}

/** Takes away the bonuses laid on `space`, which the tile already there collected. */
export function removeLaidBonuses(space: Space): void {
  for (const bonus of space.laidBonus ?? []) {
    inplaceRemove(space.bonus, bonus);
  }
  space.laidBonus = undefined;
}
