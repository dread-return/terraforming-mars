import {CardName} from '../cards/CardName';
import {CardResource} from '../CardResource';
import {Resource} from '../Resource';
import {ADJACENCY_TILES_WITHOUT_ARES, TileType} from '../TileType';
import {POSTLUDE_ADJACENCY, PostludeAdjacencyBonus} from '../postludes/PostludeAdjacency';
import {postludeSlug} from '../postludes/Postludes';

/**
 * The small icons drawn at the bottom of a tile to show its adjacency bonus (or, in red, its adjacency cost),
 * the way the Ares tiles print them. Each one is a class suffix in AdjacencyBonus.vue.
 */
export type AdjacencyIcon =
  'megacredit' | '2mc' | 'lose2mc' |
  'steel' | 'titanium' | 'plant' | 'energy' | 'heat' |
  'animal' | 'microbe' | 'science' | 'data' | 'floater' | 'ore' | 'asteroid' |
  'card' | 'asset' | 'standard-resource';

export type AdjacencyIcons = {
  icons: ReadonlyArray<AdjacencyIcon>,
  /** True when placing next to the tile costs these, rather than gives them. */
  cost?: true,
};

// Ocean City has no adjacency bonus: its art already shows that it counts as a city.
const TILE_ICONS: Partial<Record<TileType, AdjacencyIcons>> = {
  // Official tiles (the Ares versions are used in every game; see cards/ares/AresEverywhere.ts).
  [TileType.BIOFERTILIZER_FACILITY]: {icons: ['plant', 'microbe']},
  [TileType.CAPITAL]: {icons: ['2mc']},
  [TileType.COMMERCIAL_DISTRICT]: {icons: ['2mc']},
  [TileType.DEIMOS_DOWN]: {icons: ['asteroid', 'steel']},
  [TileType.ECOLOGICAL_ZONE]: {icons: ['animal']},
  [TileType.GREAT_DAM]: {icons: ['energy', 'energy']},
  [TileType.INDUSTRIAL_CENTER]: {icons: ['steel']},
  [TileType.LAVA_FLOWS]: {icons: ['heat', 'heat']},
  [TileType.MAGNETIC_FIELD_GENERATORS]: {icons: ['plant', 'microbe']},
  [TileType.METALLIC_ASTEROID]: {icons: ['titanium']},
  [TileType.MINING_STEEL_BONUS]: {icons: ['steel']},
  [TileType.MINING_TITANIUM_BONUS]: {icons: ['titanium']},
  [TileType.MOHOLE_AREA]: {icons: ['heat', 'heat']},
  [TileType.NATURAL_PRESERVE]: {icons: ['megacredit']},
  [TileType.NUCLEAR_ZONE]: {icons: ['lose2mc'], cost: true},
  [TileType.OCEAN_FARM]: {icons: ['plant']},
  [TileType.OCEAN_SANCTUARY]: {icons: ['animal']},
  [TileType.RESTRICTED_AREA]: {icons: ['card']},
  [TileType.SOLAR_FARM]: {icons: ['energy', 'energy']},

  // Rob Antilles
  [TileType.SUBURBS]: {icons: ['megacredit']},
  [TileType.HARBOR]: {icons: ['steel']},
  [TileType.METROPOLIS]: {icons: ['steel']},
  [TileType.PARADISE_CITY]: {icons: ['megacredit']},
  [TileType.ANIMAL_DOME]: {icons: ['animal']},
  [TileType.BIOLOGICAL_DOME]: {icons: ['plant']},
  [TileType.PUMPING_HUB]: {icons: ['energy', 'energy']},
  [TileType.SEDIMENT]: {icons: ['titanium']},
  // Ides of Mars
  [TileType.INVAK_CITY]: {icons: ['2mc']},
  // Nuclear
  [TileType.ESOTERIC_COMMUNITY]: {icons: ['2mc']},
  [TileType.EVACUATION_ZONE]: {icons: ['plant', 'microbe'], cost: true},
  [TileType.RADIOACTIVE_DEFLUX]: {icons: ['animal'], cost: true},
  // Venus Phase 2
  [TileType.MENAGERIE]: {icons: ['animal']},
  // Mercury
  [TileType.BOREHOLES]: {icons: ['asset']},
};

/**
 * Tiles whose adjacency bonus (or cost) counts in every game, so the icons are drawn whether Ares is on or not.
 * The rest (Ocean Farm, Ocean Sanctuary, Solar Farm, Metallic Asteroid, Biofertilizer Facility)
 * come from Ares-only cards and keep showing only in Ares games, as before.
 */
export const ALWAYS_SHOWN_ADJACENCY_TILES: ReadonlySet<TileType> = new Set([
  ...ADJACENCY_TILES_WITHOUT_ARES,
  TileType.NUCLEAR_ZONE,
  TileType.EVACUATION_ZONE,
  TileType.RADIOACTIVE_DEFLUX,
  TileType.BOREHOLES,
]);

const RESOURCE_ICON: Record<Resource, AdjacencyIcon> = {
  [Resource.MEGACREDITS]: 'megacredit',
  [Resource.STEEL]: 'steel',
  [Resource.TITANIUM]: 'titanium',
  [Resource.PLANTS]: 'plant',
  [Resource.ENERGY]: 'energy',
  [Resource.HEAT]: 'heat',
};

const CARD_RESOURCE_ICON: Partial<Record<CardResource, AdjacencyIcon>> = {
  [CardResource.ANIMAL]: 'animal',
  [CardResource.MICROBE]: 'microbe',
  [CardResource.SCIENCE]: 'science',
  [CardResource.DATA]: 'data',
  [CardResource.FLOATER]: 'floater',
  [CardResource.ORE]: 'ore',
};

function postludeIcons(bonus: PostludeAdjacencyBonus): AdjacencyIcons | undefined {
  if ('stock' in bonus) {
    if (bonus.stock === Resource.MEGACREDITS && bonus.count === 2) {
      return {icons: ['2mc']};
    }
    return {icons: Array<AdjacencyIcon>(bonus.count).fill(RESOURCE_ICON[bonus.stock])};
  }
  if ('cardResource' in bonus) {
    const icon = CARD_RESOURCE_ICON[bonus.cardResource];
    return icon === undefined ? undefined : {icons: [icon]};
  }
  if ('cards' in bonus) {
    return {icons: Array<AdjacencyIcon>(bonus.cards).fill('card')};
  }
  return {icons: Array<AdjacencyIcon>(bonus.standardResource).fill('standard-resource')};
}

/** Postlude adjacency icons, by the postlude's slug (the card shows the slug, the board the card name). */
const POSTLUDE_ICONS: ReadonlyMap<string, AdjacencyIcons> = new Map(
  (Object.entries(POSTLUDE_ADJACENCY) as Array<[CardName, PostludeAdjacencyBonus]>)
    .map(([name, bonus]): [string, AdjacencyIcons | undefined] => [postludeSlug(name), postludeIcons(bonus)])
    .filter((entry): entry is [string, AdjacencyIcons] => entry[1] !== undefined));

/** The adjacency icons printed on a tile, if it has any. */
export function tileAdjacencyIcons(tileType: TileType): AdjacencyIcons | undefined {
  return TILE_ICONS[tileType];
}

/** The adjacency icons printed on a postlude's tile, if it has any. `postlude` is the card name or its slug. */
export function postludeAdjacencyIcons(postlude: CardName | string): AdjacencyIcons | undefined {
  return POSTLUDE_ICONS.get(postlude) ?? POSTLUDE_ICONS.get(postludeSlug(postlude as CardName));
}
