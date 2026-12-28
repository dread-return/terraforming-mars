import {CardName} from '@/common/cards/CardName';
import {CITY_TILES, TileType} from '@/common/TileType';
import {Behavior} from '@/server/behavior/Behavior';
import {ICard} from '@/server/cards/ICard';

export type PlacementKind = 'greenery' | 'ocean' | 'city' | 'special' | 'moon' | 'colony';

/** What cards that place things in their own code place, since neither their behavior nor `tilesBuilt` says so. */
const CUSTOM: ReadonlyMap<CardName, ReadonlyArray<PlacementKind>> = new Map<CardName, ReadonlyArray<PlacementKind>>([
  [CardName.ABANDONED_PROJECT, ['greenery']],
  [CardName.ALGAE_FUEL_FARMS, ['greenery']],
  [CardName.ASSISTED_GROWTH_PLANTS, ['greenery']],
  [CardName.FAILED_KUDZU_EXPERIMENT, ['greenery']],
  [CardName.FLORA_EXPERIMENTS, ['greenery']],
  [CardName.FLYING_GARDEN, ['greenery']],
  [CardName.GUERILLA_ECOLOGISTS, ['greenery']],
  [CardName.MOBILE_BIOLOGICAL_DOME, ['greenery']],
  [CardName.NATURAL_GROWTH_CATALYST, ['greenery']],
  [CardName.OXYGEN_GARDENS_MVM, ['greenery']],
  [CardName.SUPERNOVA_ASTEROID, ['greenery', 'ocean']],
  // Counts as a greenery and an ocean.
  [CardName.WETLANDS, ['greenery', 'ocean', 'special']],

  [CardName.ARTESIAN_AQUIFER, ['ocean']],
  [CardName.CHROMATIN_WATER_GENERATOR, ['ocean']],
  [CardName.COOLING_LIQUID_EMERGENCY, ['ocean']],
  [CardName.FLOODING, ['ocean']],
  [CardName.LIVING_ENERGY_STRUCTURES, ['ocean']],
  [CardName.NEW_HORIZONS, ['ocean', 'colony']],
  [CardName.SCIENCE_VESSEL, ['ocean']],
  [CardName.SECRET_LABS, ['ocean']],
  [CardName.SHOOTING_STAR_RAIN, ['ocean']],
  [CardName.SUBTERRANEAN_SEA, ['ocean']],

  [CardName.BATHS_OF_OLYMPUS, ['city']],
  [CardName.CAVE_CITY, ['city']],
  [CardName.DEEP_FOUNDATIONS, ['city']],
  [CardName.FREE_CITY, ['city']],
  [CardName.FRONTIER_TOWN, ['city']],
  [CardName.GAIA_CITY, ['city']],
  [CardName.HIDDEN_CITY, ['city']],
  [CardName.HI_TECH_UNDERWATER_RESEARCH_FACILITY, ['city']],
  [CardName.IMMIGRANT_CITY, ['city']],
  [CardName.JOINT_VENTURE, ['city']],
  [CardName.KAGUYA_TECH, ['city']],
  [CardName.LAVA_TUBE_SETTLEMENT, ['city']],
  [CardName.MASS_URBANIZATION, ['city']],
  [CardName.NEW_POMPEII, ['city']],
  [CardName.NOCTIS_CITY, ['city']],
  [CardName.OUTSKIRTS, ['city']],
  [CardName.PARRANDA, ['city']],
  [CardName.SPECIALIZED_SETTLEMENT, ['city']],
  [CardName.STAR_VEGAS, ['city']],
  [CardName.URBANIZED_AREA, ['city']],

  [CardName.FRAGMENTED_METEOR_STRIKE, ['special']],
  [CardName.GREAT_DAM, ['special']],
  [CardName.GREAT_DAM_PROMO, ['special']],
  [CardName.GREAT_DAM_ARES, ['special']],
  [CardName.INDUSTRIAL_CENTER, ['special']],
  [CardName.INDUSTRIAL_CENTER_ARES, ['special']],
  [CardName.MINING_AREA, ['special']],
  [CardName.MINING_AREA_ARES, ['special']],
  [CardName.MINING_RIGHTS, ['special']],
  [CardName.MINING_RIGHTS_ARES, ['special']],
  [CardName.RED_CITY, ['city', 'special']],
  [CardName.SOLAR_FARM, ['special']],
  [CardName.THAWING_GLACIER, ['special']],

  [CardName.COLONY_CLUSTER, ['colony']],
  [CardName.HUYGENS_OBSERVATORY, ['colony']],
  [CardName.MERCURIAL_BASE, ['colony']],
  [CardName.MERCURIAL_SHADOW_COLONY, ['colony']],
  [CardName.MINORITY_REFUGE, ['colony']],
  [CardName.NEW_FRONTIER, ['colony']],
  [CardName.PIONEER_SETTLEMENT, ['colony']],
  [CardName.PRIVATE_COLONY, ['colony']],
  [CardName.SECRET_BLACK_MARKET, ['colony']],
  [CardName.SISTER_COLONIES, ['colony']],

  [CardName.AQUIFER_STANDARD_PROJECT, ['ocean']],
  [CardName.BUILD_COLONY_STANDARD_PROJECT, ['colony']],
  [CardName.CITY_STANDARD_PROJECT, ['city']],
  [CardName.CLOUD_CITY_STANDARD_PROJECT, ['special']],
  // Counts as placing a city.
  [CardName.DOME_STANDARD_PROJECT, ['city', 'special']],
  [CardName.FLOATING_ARRAY_STANDARD_PROJECT, ['special']],
  [CardName.GAS_MINE_STANDARD_PROJECT, ['special']],
  [CardName.GREENERY_STANDARD_PROJECT, ['greenery']],
  [CardName.TITANIUM_MINING_AREA_STANDARD_PROJECT, ['special']],
  // Counts as placing a greenery.
  [CardName.WILDERNESS_STANDARD_PROJECT, ['greenery', 'special']],
]);

const MOON_TILES: ReadonlySet<TileType> = new Set([TileType.MOON_HABITAT, TileType.MOON_MINE, TileType.MOON_ROAD]);

/** What a card puts on the board, for effects like "cards that place a greenery cost less". */
export class TilePlacement {
  /**
   * True when `card` places a tile or colony of this kind.
   *
   * It counts whether the card places it when played, with its action, or later through its effect.
   */
  public static places(card: ICard, kind: PlacementKind): boolean {
    return this.kinds(card).has(kind);
  }

  /** True when `card` places any tile. Colonies aren't tiles. */
  public static placesTile(card: ICard): boolean {
    return Array.from(this.kinds(card)).some((kind) => kind !== 'colony');
  }

  private static kinds(card: ICard): ReadonlySet<PlacementKind> {
    const kinds = new Set<PlacementKind>(CUSTOM.get(card.name));
    this.addKinds(kinds, card.behavior);
    this.addKinds(kinds, card.actionBehavior);
    for (const tileType of card.tilesBuilt) {
      this.addTile(kinds, tileType);
    }
    // Every postlude goes on the board as its own tile.
    if ('postludeKind' in card) {
      kinds.add('special');
    }
    return kinds;
  }

  private static addKinds(kinds: Set<PlacementKind>, behavior: Behavior | undefined): void {
    if (behavior === undefined) {
      return;
    }
    if (behavior.greenery !== undefined) {
      kinds.add('greenery');
    }
    if (behavior.ocean !== undefined) {
      kinds.add('ocean');
    }
    if (behavior.city !== undefined || behavior.venusMap?.city !== undefined) {
      kinds.add('city');
    }
    if (behavior.tile !== undefined) {
      this.addTile(kinds, behavior.tile.type);
    }
    if (behavior.colonies?.buildColony !== undefined) {
      kinds.add('colony');
    }
    for (const option of behavior.or?.behaviors ?? []) {
      this.addKinds(kinds, option);
    }
  }

  private static addTile(kinds: Set<PlacementKind>, tileType: TileType): void {
    if (tileType === TileType.GREENERY) {
      kinds.add('greenery');
    } else if (tileType === TileType.OCEAN) {
      kinds.add('ocean');
    } else if (MOON_TILES.has(tileType)) {
      kinds.add('moon');
    } else if (tileType !== TileType.CITY) {
      kinds.add('special');
    }
    // Capital, New Holland and others are special tiles that are also cities.
    if (CITY_TILES.has(tileType)) {
      kinds.add('city');
    }
  }
}
