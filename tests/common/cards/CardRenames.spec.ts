import {expect} from 'chai';
import {CardName} from '../../../src/common/cards/CardName';
import {CARD_RENAMES, resolveCardName} from '../../../src/common/cards/CardRenames';

describe('CardRenames', () => {
  it('resolveCardName returns the canonical name for a renamed card', () => {
    // #2839: Fix card names to match printed English versions
    expect(resolveCardName('Thorgate' as CardName)).to.equal(CardName.THORGATE);
    expect(resolveCardName('Terralabs Research' as CardName)).to.equal(CardName.TERRALABS_RESEARCH);
    expect(resolveCardName('Astrodrill' as CardName)).to.equal(CardName.ASTRODRILL);
    expect(resolveCardName('EcoLine' as CardName)).to.equal(CardName.ECOLINE);
    expect(resolveCardName('Colony' as CardName)).to.equal(CardName.BUILD_COLONY_STANDARD_PROJECT);
    expect(resolveCardName('Sinus Irdium Road Network' as CardName)).to.equal(CardName.SINUS_IRIDUM_ROAD_NETWORK);
  });

  it('resolves the names changed in the card name overlap review (2026-12-01)', () => {
    expect(resolveCardName('Asteroid Mining:mvm' as CardName)).to.equal(CardName.ASTEROID_MINING_MVM);
    expect(resolveCardName('Asteroid Rights:mvm' as CardName)).to.equal(CardName.ASTEROID_RIGHTS_MVM);
    expect(resolveCardName('Seed Sharing:mvm' as CardName)).to.equal(CardName.SEED_SHARING_MVM);
    expect(resolveCardName('Executive Order:mvm' as CardName)).to.equal(CardName.EXECUTIVE_ORDER_MVM);
    expect(resolveCardName('Market Manipulation:cb' as CardName)).to.equal(CardName.MARKET_MANIPULATION_CB);
    expect(resolveCardName('Oxygen Gardens:mvm' as CardName)).to.equal(CardName.OXYGEN_GARDENS_MVM);
    expect(resolveCardName('Cloud City:SP' as CardName)).to.equal(CardName.CLOUD_CITY_STANDARD_PROJECT);
    expect(resolveCardName('New Horizon' as CardName)).to.equal(CardName.NEW_HORIZON);
    expect(resolveCardName('Red Ship' as CardName)).to.equal(CardName.RED_SHIP);
    expect(resolveCardName('Mineral Depot' as CardName)).to.equal(CardName.MINERAL_DEPOT);
    expect(resolveCardName('Steel Industries' as CardName)).to.equal(CardName.STEEL_INDUSTRIES);
    expect(resolveCardName('Atmosphere Collectors' as CardName)).to.equal(CardName.ATMOSPHERE_COLLECTORS);
    expect(resolveCardName('Weather Control' as CardName)).to.equal(CardName.WEATHER_CONTROL);
    expect(resolveCardName('Rooftop Gardens of Noctis' as CardName)).to.equal(CardName.ROOFTOP_GARDENS_OF_NOCTIS);
    expect(resolveCardName('Soil Enrichment Lab' as CardName)).to.equal(CardName.SOIL_ENRICHMENT_LAB);
    expect(resolveCardName('Heat Trappers Network' as CardName)).to.equal(CardName.HEAT_TRAPPERS_NETWORK);
    expect(resolveCardName('Infrastructures' as CardName)).to.equal(CardName.INFRASTRUCTURES);
    expect(resolveCardName('Venusian Infrastructures' as CardName)).to.equal(CardName.VENUSIAN_INFRASTRUCTURES);
    expect(resolveCardName('Energetic Infrastructures' as CardName)).to.equal(CardName.ENERGETIC_INFRASTRUCTURES);
    expect(resolveCardName('Interplanetary Trade Center' as CardName)).to.equal(CardName.INTERPLANETARY_TRADE_CENTER);
    expect(resolveCardName('Mohole Drill' as CardName)).to.equal(CardName.MOHOLE_DRILL);
    expect(resolveCardName('Groundwater Mohole Drilling' as CardName)).to.equal(CardName.GROUNDWATER_MOHOLE_DRILLING);
    expect(resolveCardName('Alien Life on Mars' as CardName)).to.equal(CardName.ALIEN_LIFE_ON_MARS);
    expect(resolveCardName('Radioactive Deflux' as CardName)).to.equal(CardName.RADIOACTIVE_DEFLUX);
    expect(resolveCardName('Cold Fusion Technology' as CardName)).to.equal(CardName.COLD_FUSION_TECHNOLOGY);
    expect(resolveCardName('Bio-Waste Reactor' as CardName)).to.equal(CardName.BIO_WASTE_REACTOR);
    expect(resolveCardName('Bioreactors' as CardName)).to.equal(CardName.BIOREACTORS);
    expect(resolveCardName('Venus Tradeship' as CardName)).to.equal(CardName.VENUS_TRADESHIP);
    expect(resolveCardName('Venus Trade Station' as CardName)).to.equal(CardName.VENUS_TRADE_STATION);
    expect(resolveCardName('Venus Development Contract' as CardName)).to.equal(CardName.VENUS_DEVELOPMENT_CONTRACT);
  });

  it('the renamed cards print their new names', () => {
    expect(CardName.ASTEROID_MINING_MVM).to.equal('Asteroid Haul');
    expect(CardName.ASTEROID_RIGHTS_MVM).to.equal('Claim Jumping');
    expect(CardName.SEED_SHARING_MVM).to.equal('Crop Exchange');
    expect(CardName.EXECUTIVE_ORDER_MVM).to.equal('Chairman\'s Decree');
    expect(CardName.MARKET_MANIPULATION_CB).to.equal('Market Makers');
    expect(CardName.OXYGEN_GARDENS_MVM).to.equal('Off-World Gardens');
    expect(CardName.CLOUD_CITY_STANDARD_PROJECT).to.equal('Venus Habitat:SP');
    expect(CardName.NEW_HORIZON).to.equal('Charted Course');
    expect(CardName.RED_SHIP).to.equal('Red Ships (Epic)');
    expect(CardName.MINERAL_DEPOT).to.equal('Metals Exchange');
    expect(CardName.STEEL_INDUSTRIES).to.equal('Foundry Contracts');
    expect(CardName.ATMOSPHERE_COLLECTORS).to.equal('Venus Heat Race');
    expect(CardName.WEATHER_CONTROL).to.equal('Land Dividends');
    expect(CardName.ROOFTOP_GARDENS_OF_NOCTIS).to.equal('Noctis Garden District');
    expect(CardName.SOIL_ENRICHMENT_LAB).to.equal('Soil Lab');
    expect(CardName.HEAT_TRAPPERS_NETWORK).to.equal('Gas Mine Network');
    expect(CardName.INFRASTRUCTURES).to.equal('Public Works');
    expect(CardName.VENUSIAN_INFRASTRUCTURES).to.equal('Cloud Ore Lifts');
    expect(CardName.ENERGETIC_INFRASTRUCTURES).to.equal('Power Grid Dividends');
    expect(CardName.INTERPLANETARY_TRADE_CENTER).to.equal('Earth Trade Center');
    expect(CardName.MOHOLE_DRILL).to.equal('Deep Core Mine');
    expect(CardName.GROUNDWATER_MOHOLE_DRILLING).to.equal('Artesian Wells');
    expect(CardName.ALIEN_LIFE_ON_MARS).to.equal('Earth-Mars Survey');
    expect(CardName.RADIOACTIVE_DEFLUX).to.equal('Tailings Pond');
    expect(CardName.COLD_FUSION_TECHNOLOGY).to.equal('Thermoelectric Conversion');
    expect(CardName.BIO_WASTE_REACTOR).to.equal('Compost Vats');
    expect(CardName.BIOREACTORS).to.equal('Microbe Incubators');
    expect(CardName.VENUS_TRADESHIP).to.equal('Floater Convoy');
    expect(CardName.VENUS_TRADE_STATION).to.equal('Venus Trade Mission');
    expect(CardName.VENUS_DEVELOPMENT_CONTRACT).to.equal('Venus Construction Boom');
  });

  it('resolveCardName returns the input unchanged for a canonical name', () => {
    expect(resolveCardName(CardName.THORGATE)).to.equal(CardName.THORGATE);
    expect(resolveCardName(CardName.ECOLINE)).to.equal(CardName.ECOLINE);
  });

  it('CARD_RENAMES values are all valid CardNames', () => {
    const validNames = new Set<string>(Object.values(CardName));
    for (const [_old, canonical] of CARD_RENAMES) {
      expect(validNames.has(canonical), `${canonical} is not a valid CardName`).to.be.true;
    }
  });
});
