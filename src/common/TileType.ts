import {CardName} from './cards/CardName';

// There might be a temptation to rename or reorder these, but TileType is stored in the database
// as its number. Would have been better if this was stored as a string, but that ship has sailed,
// for now.
// eslint-disable-next-line no-restricted-syntax
export enum TileType {
    GREENERY, // 0
    OCEAN, // 1
    CITY, // 2
    CAPITAL, // 3
    COMMERCIAL_DISTRICT, // 4
    ECOLOGICAL_ZONE, // 5
    INDUSTRIAL_CENTER, // 6
    LAVA_FLOWS, // 7
    MINING_AREA, // 8
    MINING_RIGHTS, // 9
    MOHOLE_AREA, // 10
    NATURAL_PRESERVE, // 11
    NUCLEAR_ZONE, // 12
    RESTRICTED_AREA, // 13

    DEIMOS_DOWN, // 14
    GREAT_DAM, // 15
    MAGNETIC_FIELD_GENERATORS, // 16

    BIOFERTILIZER_FACILITY, // 17
    METALLIC_ASTEROID, // 18
    SOLAR_FARM, // 19
    OCEAN_CITY, // 20, Also used in Pathfinders
    OCEAN_FARM, // 21
    OCEAN_SANCTUARY, // 22
    DUST_STORM_MILD, // 23
    DUST_STORM_SEVERE, // 24
    EROSION_MILD, // 25
    EROSION_SEVERE, // 26
    MINING_STEEL_BONUS, // 27
    MINING_TITANIUM_BONUS, // 28

    // The Moon
    MOON_MINE, // 29
    MOON_HABITAT, // 30
    MOON_ROAD, // 31
    LUNA_TRADE_STATION, // 32
    LUNA_MINING_HUB, // 33
    LUNA_TRAIN_STATION, // 34
    LUNAR_MINE_URBANIZATION, // 35

    // Pathfinders
    WETLANDS, // 36
    RED_CITY, // 37
    _DEPRECATED_MARTIAN_NATURE_WONDERS, // 38
    CRASHLANDING, // 39

    MARS_NOMADS, // 40
    _DEPRECATED_REY_SKYWALKER, // 41

    // Underworld
    MAN_MADE_VOLCANO, // 42

    // Promo
    NEW_HOLLAND, // 43

    // Automa
    NEURAL_INSTANCE, // 44

    // Rob Antilles
    SUBURBS, // 45
    HARBOR, // 46
    METROPOLIS, // 47
    PARADISE_CITY, // 48
    ANIMAL_DOME, // 49
    PUMPING_HUB, // 50
    SEDIMENT, // 51

    // Ides of Mars
    INVAK_CITY, // 52

    // Nuclear
    EVACUATION_ZONE, // 53
    RADIOACTIVE_DEFLUX, // 54
    ESOTERIC_COMMUNITY, // 55

    // Venus Phase 2
    VENUS_FLOATING_ARRAY, // 56
    VENUS_GAS_MINE, // 57
    VENUS_HABITAT, // 58
    MENAGERIE, // 59

    // Eternity
    FLOWSTONE_CAVE, // 60
    GLACIER, // 61
    GROUND_ZERO, // 62

    // Industries (GIGA)
    INDUSTRY_MONEY, // 63
    INDUSTRY_HEAT, // 64
    INDUSTRY_ENERGY, // 65
    INDUSTRY_STEEL, // 66
    INDUSTRY_PLANT, // 67
    INDUSTRY_TITANIUM, // 68
    INDUSTRY_RANDOM, // 69

    // Domes and Wilderness (Epic). Never placed on the board as a tile: a dome or wilderness is stored
    // as `Tile.upgrade` on the city or greenery under it. These only give the standard projects their art.
    DOME, // 70
    WILDERNESS, // 71

    // Mercury vs Mars
    BOREHOLES, // 72

    // Rob Antilles: Mobile Biological Dome (held until the GIGA parties existed)
    BIOLOGICAL_DOME, // 73

    // Epic Corporations
    FARM, // 74 Founding Farmers
    NOMAD_CITY, // 75 Mars Nomads
    OBSERVATORY_CITY, // 76 Orwell Observatories (off Mars)
    OCEAN_GREENERY, // 77 Babylonia: a greenery on an ocean (counts as both)
    THOLUS_METROPOLIS, // 78 Tholus: an upgraded city
    THOLUS_MEGALOPOLIS, // 79 Tholus: an upgraded metropolis

    // Giga Turmoil: Spome policy 4's town tile, worth 1 VP. Not a city.
    TOWN, // 80
  }

export const tileTypeToString: Record<TileType, string> = {
  [TileType.GREENERY]: 'greenery',
  [TileType.OCEAN]: 'ocean',
  [TileType.CITY]: 'city',

  [TileType.CAPITAL]: CardName.CAPITAL,
  [TileType.COMMERCIAL_DISTRICT]: CardName.COMMERCIAL_DISTRICT,
  [TileType.ECOLOGICAL_ZONE]: CardName.ECOLOGICAL_ZONE,
  [TileType.INDUSTRIAL_CENTER]: CardName.INDUSTRIAL_CENTER,
  [TileType.LAVA_FLOWS]: CardName.LAVA_FLOWS,
  [TileType.MINING_AREA]: CardName.MINING_AREA,
  [TileType.MINING_RIGHTS]: CardName.MINING_RIGHTS,
  [TileType.MOHOLE_AREA]: CardName.MOHOLE_AREA,
  [TileType.NATURAL_PRESERVE]: CardName.NATURAL_PRESERVE,
  [TileType.NUCLEAR_ZONE]: CardName.NUCLEAR_ZONE,
  [TileType.RESTRICTED_AREA]: CardName.RESTRICTED_AREA,
  [TileType.DEIMOS_DOWN]: CardName.DEIMOS_DOWN,
  [TileType.GREAT_DAM]: CardName.GREAT_DAM,
  [TileType.MAGNETIC_FIELD_GENERATORS]: CardName.MAGNETIC_FIELD_GENERATORS,
  [TileType.BIOFERTILIZER_FACILITY]: CardName.BIOFERTILIZER_FACILITY,
  [TileType.METALLIC_ASTEROID]: CardName.METALLIC_ASTEROID,
  [TileType.SOLAR_FARM]: CardName.SOLAR_FARM,
  [TileType.OCEAN_CITY]: CardName.OCEAN_CITY,
  [TileType.OCEAN_FARM]: CardName.OCEAN_FARM,
  [TileType.OCEAN_SANCTUARY]: CardName.OCEAN_SANCTUARY,
  [TileType.DUST_STORM_MILD]: 'Mild Dust Storm',
  [TileType.DUST_STORM_SEVERE]: 'Severe Dust Storm',
  [TileType.EROSION_MILD]: 'Mild Erosion',
  [TileType.EROSION_SEVERE]: 'Severe Erosion',
  [TileType.MINING_STEEL_BONUS]: 'Mining (Steel)',
  [TileType.MINING_TITANIUM_BONUS]: 'Mining (Titanium)',
  [TileType.MOON_MINE]: 'Mine',
  [TileType.MOON_HABITAT]: 'Habitat',
  [TileType.MOON_ROAD]: 'Road',
  [TileType.LUNA_TRADE_STATION]: CardName.LUNA_TRADE_STATION,
  [TileType.LUNA_MINING_HUB]: CardName.LUNA_MINING_HUB,
  [TileType.LUNA_TRAIN_STATION]: CardName.LUNA_TRAIN_STATION,
  [TileType.LUNAR_MINE_URBANIZATION]: CardName.LUNAR_MINE_URBANIZATION,
  [TileType.WETLANDS]: CardName.WETLANDS,
  [TileType.RED_CITY]: CardName.RED_CITY,
  [TileType._DEPRECATED_MARTIAN_NATURE_WONDERS]: '',
  [TileType.CRASHLANDING]: CardName.CRASHLANDING,
  [TileType.MARS_NOMADS]: CardName.MARS_NOMADS,
  [TileType._DEPRECATED_REY_SKYWALKER]: '',
  [TileType.MAN_MADE_VOLCANO]: CardName.MAN_MADE_VOLCANO,
  [TileType.NEW_HOLLAND]: CardName.NEW_HOLLAND,
  [TileType.NEURAL_INSTANCE]: 'Neural Instance',
  [TileType.SUBURBS]: 'Suburbs',
  [TileType.HARBOR]: 'Harbor',
  [TileType.METROPOLIS]: 'Metropolis',
  [TileType.PARADISE_CITY]: 'Paradise City',
  [TileType.ANIMAL_DOME]: 'Animal Dome',
  [TileType.BIOLOGICAL_DOME]: 'Biological Dome',
  [TileType.PUMPING_HUB]: 'Pumping Hub',
  [TileType.SEDIMENT]: 'Sediment',
  [TileType.INVAK_CITY]: 'Invak City',
  [TileType.EVACUATION_ZONE]: 'Evacuation Zone',
  [TileType.RADIOACTIVE_DEFLUX]: 'Tailings Pond',
  [TileType.ESOTERIC_COMMUNITY]: 'Esoteric Community',
  [TileType.VENUS_FLOATING_ARRAY]: 'Floating Array',
  [TileType.VENUS_GAS_MINE]: 'Gas Mine',
  [TileType.VENUS_HABITAT]: 'Venus Habitat',
  [TileType.MENAGERIE]: 'Menagerie',
  [TileType.FLOWSTONE_CAVE]: 'Flowstone Cave',
  [TileType.GLACIER]: 'Thawing Glacier',
  [TileType.GROUND_ZERO]: 'Ground Zero',
  [TileType.INDUSTRY_MONEY]: 'Money Industry',
  [TileType.INDUSTRY_HEAT]: 'Heat Industry',
  [TileType.INDUSTRY_ENERGY]: 'Energy Industry',
  [TileType.INDUSTRY_STEEL]: 'Steel Industry',
  [TileType.INDUSTRY_PLANT]: 'Plant Industry',
  [TileType.INDUSTRY_TITANIUM]: 'Titanium Industry',
  [TileType.INDUSTRY_RANDOM]: 'Random Industry',
  [TileType.DOME]: 'Dome',
  [TileType.WILDERNESS]: 'Wilderness',
  [TileType.BOREHOLES]: 'Boreholes',
  [TileType.FARM]: 'Farm',
  [TileType.NOMAD_CITY]: 'Nomad City',
  [TileType.OBSERVATORY_CITY]: 'Observatory City',
  [TileType.OCEAN_GREENERY]: 'Ocean Greenery',
  [TileType.THOLUS_METROPOLIS]: 'Metropolis (Tholus)',
  [TileType.THOLUS_MEGALOPOLIS]: 'Megalopolis (Tholus)',
  [TileType.TOWN]: 'Town',
} as const;

export const HAZARD_TILES = new Set([TileType.DUST_STORM_MILD, TileType.DUST_STORM_SEVERE, TileType.EROSION_MILD, TileType.EROSION_SEVERE]);
export const OCEAN_UPGRADE_TILES = new Set([TileType.OCEAN_CITY, TileType.OCEAN_FARM, TileType.OCEAN_SANCTUARY, TileType.NEW_HOLLAND, TileType.HARBOR, TileType.OCEAN_GREENERY]);
export const CITY_TILES = new Set([TileType.CITY, TileType.CAPITAL, TileType.OCEAN_CITY, TileType.RED_CITY, TileType.NEW_HOLLAND,
  TileType.SUBURBS, TileType.METROPOLIS, TileType.PARADISE_CITY, TileType.INVAK_CITY, TileType.ESOTERIC_COMMUNITY,
  TileType.NOMAD_CITY, TileType.OBSERVATORY_CITY, TileType.THOLUS_METROPOLIS, TileType.THOLUS_MEGALOPOLIS]);
export const OCEAN_TILES = new Set([TileType.OCEAN, TileType.OCEAN_CITY, TileType.OCEAN_FARM, TileType.OCEAN_SANCTUARY, TileType.WETLANDS, TileType.NEW_HOLLAND, TileType.HARBOR, TileType.OCEAN_GREENERY]);
export const BASE_OCEAN_TILES = new Set([TileType.OCEAN, TileType.WETLANDS]);
// Suburbs (Rob Antilles) and Invak City (Ides of Mars) count as both a city and a greenery.
export const GREENERY_TILES = new Set([TileType.GREENERY, TileType.WETLANDS, TileType.INVAK_CITY, TileType.SUBURBS, TileType.OCEAN_GREENERY]);

/** Rob Antilles special tiles. */
export const ROB_ANTILLES_TILES = new Set([TileType.SUBURBS, TileType.HARBOR, TileType.METROPOLIS, TileType.PARADISE_CITY, TileType.ANIMAL_DOME, TileType.BIOLOGICAL_DOME, TileType.PUMPING_HUB, TileType.SEDIMENT, TileType.INVAK_CITY, TileType.ESOTERIC_COMMUNITY, TileType.MENAGERIE]);

/**
 * Tiles whose adjacency bonuses count without Ares: the Rob Antilles tiles, and the tiles of the official cards
 * whose Ares version is used in every game (fork, 2026-12-01; see cards/ares/AresEverywhere.ts).
 */
export const ADJACENCY_TILES_WITHOUT_ARES: ReadonlySet<TileType> = new Set([
  ...ROB_ANTILLES_TILES,
  TileType.DEIMOS_DOWN,
  TileType.CAPITAL,
  TileType.COMMERCIAL_DISTRICT,
  TileType.ECOLOGICAL_ZONE,
  TileType.INDUSTRIAL_CENTER,
  TileType.LAVA_FLOWS,
  TileType.MINING_STEEL_BONUS,
  TileType.MINING_TITANIUM_BONUS,
  TileType.MOHOLE_AREA,
  TileType.NATURAL_PRESERVE,
  TileType.RESTRICTED_AREA,
  TileType.GREAT_DAM,
  TileType.MAGNETIC_FIELD_GENERATORS,
]);

/** Venus Phase 2 tiles, placed on the Venus map. */
export const VENUS_TILES = new Set([TileType.VENUS_FLOATING_ARRAY, TileType.VENUS_GAS_MINE, TileType.VENUS_HABITAT]);

// Nuclear (GIGA) red special tiles: placing a tile next to one costs the placer resources.
export const NUCLEAR_MALUS_TILES = new Set([TileType.NUCLEAR_ZONE, TileType.EVACUATION_ZONE, TileType.RADIOACTIVE_DEFLUX]);

/** Industries (GIGA) tiles. They are not special tiles, and have no adjacency bonus. */
export const INDUSTRY_TILES = new Set([
  TileType.INDUSTRY_MONEY, TileType.INDUSTRY_HEAT, TileType.INDUSTRY_ENERGY, TileType.INDUSTRY_STEEL,
  TileType.INDUSTRY_PLANT, TileType.INDUSTRY_TITANIUM, TileType.INDUSTRY_RANDOM]);
