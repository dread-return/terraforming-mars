import {CardName} from './CardName';

// Maps old/alternate card name spellings to their canonical CardName values.
// When renaming a card, add the old name here with a TODO and removal date.
// Remember to add a test in tests/common/cards/CardRenames.spec.ts.
export const CARD_RENAMES = new Map<string, CardName>([
  // #2839: Fix card names to match printed English versions
  ['Thorgate', CardName.THORGATE],
  ['Terralabs Research', CardName.TERRALABS_RESEARCH],
  ['Astrodrill', CardName.ASTRODRILL],
  ['EcoLine', CardName.ECOLINE],
  ['Colony', CardName.BUILD_COLONY_STANDARD_PROJECT],
  // TODO(kberg): remove after 2027-01-15
  ['Sinus Irdium Road Network', CardName.SINUS_IRIDUM_ROAD_NETWORK],
  // Fork: card name overlap review (2026-12-01). Old names kept so saved games still load.
  ['Asteroid Mining:mvm', CardName.ASTEROID_MINING_MVM],
  ['Asteroid Rights:mvm', CardName.ASTEROID_RIGHTS_MVM],
  ['Seed Sharing:mvm', CardName.SEED_SHARING_MVM],
  ['Executive Order:mvm', CardName.EXECUTIVE_ORDER_MVM],
  ['Market Manipulation:cb', CardName.MARKET_MANIPULATION_CB],
  ['Oxygen Gardens:mvm', CardName.OXYGEN_GARDENS_MVM],
  ['Cloud City:SP', CardName.CLOUD_CITY_STANDARD_PROJECT],
  ['New Horizon', CardName.NEW_HORIZON],
  ['Red Ship', CardName.RED_SHIP],
  ['Mineral Depot', CardName.MINERAL_DEPOT],
  ['Steel Industries', CardName.STEEL_INDUSTRIES],
  ['Atmosphere Collectors', CardName.ATMOSPHERE_COLLECTORS],
  ['Weather Control', CardName.WEATHER_CONTROL],
  ['Rooftop Gardens of Noctis', CardName.ROOFTOP_GARDENS_OF_NOCTIS],
  ['Soil Enrichment Lab', CardName.SOIL_ENRICHMENT_LAB],
  ['Heat Trappers Network', CardName.HEAT_TRAPPERS_NETWORK],
  ['Infrastructures', CardName.INFRASTRUCTURES],
  ['Venusian Infrastructures', CardName.VENUSIAN_INFRASTRUCTURES],
  ['Energetic Infrastructures', CardName.ENERGETIC_INFRASTRUCTURES],
  ['Interplanetary Trade Center', CardName.INTERPLANETARY_TRADE_CENTER],
  ['Mohole Drill', CardName.MOHOLE_DRILL],
  ['Groundwater Mohole Drilling', CardName.GROUNDWATER_MOHOLE_DRILLING],
  ['Alien Life on Mars', CardName.ALIEN_LIFE_ON_MARS],
  ['Radioactive Deflux', CardName.RADIOACTIVE_DEFLUX],
  ['Cold Fusion Technology', CardName.COLD_FUSION_TECHNOLOGY],
  ['Bio-Waste Reactor', CardName.BIO_WASTE_REACTOR],
  ['Bioreactors', CardName.BIOREACTORS],
  ['Venus Tradeship', CardName.VENUS_TRADESHIP],
  ['Venus Trade Station', CardName.VENUS_TRADE_STATION],
  ['Venus Development Contract', CardName.VENUS_DEVELOPMENT_CONTRACT],
  // Fork: official card versions (2026-12-01).
  ['Power Plant:Pathfinders', CardName.POWER_PLANT_PATHFINDERS],
]);

export function resolveCardName(cardName: CardName): CardName {
  return CARD_RENAMES.get(cardName) ?? cardName;
}
