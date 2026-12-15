import {expect} from 'chai';
import {
  ALWAYS_SHOWN_ADJACENCY_TILES,
  postludeAdjacencyIcons,
  tileAdjacencyIcons,
} from '../../../src/common/boards/AdjacencyIcons';
import {ADJACENCY_TILES_WITHOUT_ARES, NUCLEAR_MALUS_TILES, TileType} from '../../../src/common/TileType';
import {POSTLUDE_ADJACENCY} from '../../../src/common/postludes/PostludeAdjacency';
import {CardName} from '../../../src/common/cards/CardName';
import {postludeSlug} from '../../../src/common/postludes/Postludes';

describe('AdjacencyIcons', () => {
  it('has icons for every tile whose adjacency bonus counts without Ares', () => {
    for (const tileType of ALWAYS_SHOWN_ADJACENCY_TILES) {
      expect(tileAdjacencyIcons(tileType), TileType[tileType]).is.not.undefined;
    }
    for (const tileType of ADJACENCY_TILES_WITHOUT_ARES) {
      expect(ALWAYS_SHOWN_ADJACENCY_TILES.has(tileType), TileType[tileType]).is.true;
    }
  });

  it('draws the Nuclear red tiles as costs', () => {
    for (const tileType of NUCLEAR_MALUS_TILES) {
      expect(tileAdjacencyIcons(tileType)?.cost, TileType[tileType]).is.true;
    }
    expect(tileAdjacencyIcons(TileType.RADIOACTIVE_DEFLUX)?.icons).deep.eq(['animal']);
    expect(tileAdjacencyIcons(TileType.SUBURBS)?.cost).is.undefined;
  });

  it('matches the Rob Antilles, Ides of Mars, Nuclear, Venus Phase 2 and Mercury card texts', () => {
    expect(tileAdjacencyIcons(TileType.SUBURBS)?.icons).deep.eq(['megacredit']);
    expect(tileAdjacencyIcons(TileType.HARBOR)?.icons).deep.eq(['steel']);
    expect(tileAdjacencyIcons(TileType.METROPOLIS)?.icons).deep.eq(['steel']);
    expect(tileAdjacencyIcons(TileType.PARADISE_CITY)?.icons).deep.eq(['megacredit']);
    expect(tileAdjacencyIcons(TileType.ANIMAL_DOME)?.icons).deep.eq(['animal']);
    expect(tileAdjacencyIcons(TileType.BIOLOGICAL_DOME)?.icons).deep.eq(['plant']);
    expect(tileAdjacencyIcons(TileType.PUMPING_HUB)?.icons).deep.eq(['energy', 'energy']);
    expect(tileAdjacencyIcons(TileType.SEDIMENT)?.icons).deep.eq(['titanium']);
    expect(tileAdjacencyIcons(TileType.INVAK_CITY)?.icons).deep.eq(['2mc']);
    expect(tileAdjacencyIcons(TileType.ESOTERIC_COMMUNITY)?.icons).deep.eq(['2mc']);
    expect(tileAdjacencyIcons(TileType.MENAGERIE)?.icons).deep.eq(['animal']);
    expect(tileAdjacencyIcons(TileType.BOREHOLES)?.icons).deep.eq(['asset']);
  });

  it('has no icons for tiles without an adjacency bonus', () => {
    for (const tileType of [TileType.CITY, TileType.GREENERY, TileType.OCEAN, TileType.OCEAN_CITY, TileType.INDUSTRY_STEEL, TileType.DOME]) {
      expect(tileAdjacencyIcons(tileType), TileType[tileType]).is.undefined;
    }
  });

  it('has icons for every ocean postlude, by card name and by slug', () => {
    for (const name of Object.keys(POSTLUDE_ADJACENCY) as Array<CardName>) {
      const icons = postludeAdjacencyIcons(name);
      expect(icons, name).is.not.undefined;
      expect(postludeAdjacencyIcons(postludeSlug(name)), name).deep.eq(icons);
    }
    expect(postludeAdjacencyIcons(CardName.DEEP_SEA_MINING_RIG)?.icons).deep.eq(['steel']);
    expect(postludeAdjacencyIcons(CardName.SPORT_DIVING_SCHOOL)?.icons).deep.eq(['2mc']);
    expect(postludeAdjacencyIcons(CardName.RESEARCH_WATCHTOWER)?.icons).deep.eq(['card']);
    expect(postludeAdjacencyIcons(CardName.SKY_ELEVATOR)?.icons).deep.eq(['standard-resource']);
    expect(postludeAdjacencyIcons(CardName.ORE_REFINERY)?.icons).deep.eq(['ore']);
    expect(postludeAdjacencyIcons(CardName.ASTRO_UNIVERSITY)).is.undefined;
  });
});
