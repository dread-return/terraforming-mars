import {expect} from 'chai';
import {testGame} from '../TestGame';
import {runAllActions, setOxygenLevel, setVenusScaleLevel} from '../TestingUtils';
import {cast} from '../../src/common/utils/utils';
import {CardName} from '../../src/common/cards/CardName';
import {Tag} from '../../src/common/cards/Tag';
import {CardType} from '../../src/common/cards/CardType';
import {CardResource} from '../../src/common/CardResource';
import {Resource} from '../../src/common/Resource';
import {TileType} from '../../src/common/TileType';
import {GameCards} from '../../src/server/GameCards';
import {newCard} from '../../src/server/createCard';
import {DEFAULT_GAME_OPTIONS} from '../../src/server/game/GameOptions';
import {SelectColony} from '../../src/server/inputs/SelectColony';
import {SelectCard} from '../../src/server/inputs/SelectCard';
import {SelectSpace} from '../../src/server/inputs/SelectSpace';
import {ICardRenderRoot, isICardRenderTile} from '../../src/common/cards/render/Types';
import {postludeSlug} from '../../src/common/postludes/Postludes';
import {FloatingRig} from '../../src/server/cards/idesofmars/FloatingRig';
import {SteelCityOnMars} from '../../src/server/cards/eternity/SteelCityOnMars';
import {LargeIndustrialMicrobes} from '../../src/server/cards/eternity/LargeIndustrialMicrobes';
import {ThreePlanetsSystem} from '../../src/server/cards/idesofmars/ThreePlanetsSystem';
import {VenusAircraftHaven} from '../../src/server/cards/venusphase2/VenusAircraftHaven';
import {TerraformingOffice} from '../../src/server/cards/idesofmars/TerraformingOffice';
import {Takeover} from '../../src/server/cards/idesofmars/Takeover';
import {Cyborgs} from '../../src/server/cards/solaris/Cyborgs';
import {GiantIndustrialComplex} from '../../src/server/cards/solaris/GiantIndustrialComplex';
import {NewFrontier} from '../../src/server/cards/idesofmars/NewFrontier';
import {NewHorizons} from '../../src/server/cards/mercury/NewHorizons';
import {MarsCasino} from '../../src/server/cards/postludes/MarsCasino';
import {UnderwaterResort} from '../../src/server/cards/postludes/UnderwaterResort';
import {NationalGreenPark} from '../../src/server/cards/postludes/NationalGreenPark';
import {ALL_MODULE_MANIFESTS} from '../../src/server/cards/AllManifests';
import {CardManifest} from '../../src/server/cards/ModuleManifest';
import {ICorporationCard} from '../../src/server/cards/corporation/ICorporationCard';
import {PostludeCard} from '../../src/server/cards/postludes/PostludeCard';

// Project card overlap review (2026-12-01), see claude/project-card-overlap-review-2026-12-01.md.
describe('ProjectCardOverlapRework', () => {
  const RETIRED = [
    CardName.PATENT_POOLING, CardName.PLANETARY_MUSEUM, CardName.DYSON_HARROP_SATELLITE, CardName.PATENT_THEFT,
    CardName.MARTIAN_HOUR, CardName.MARTIAN_LIZARDS, CardName.GREAT_MARTIAN_ARCHIVES, CardName.WASTE_INCINERATOR,
  ];

  it('Retired cards still load from saved games, but are never dealt', () => {
    for (const name of RETIRED) {
      expect(newCard(name)?.name).eq(name);
    }
    const options = {
      ...DEFAULT_GAME_OPTIONS,
      coloniesExtension: true, turmoilExtension: true, venusNextExtension: true, gigaTurmoil: true,
      idesofmarsExpansion: true, robAntillesExpansion: true, venusPhase2Expansion: true,
      bettermentsExpansion: true, solarisExpansion: true,
    };
    const dealt = new GameCards(options).getProjectCards().map((c) => c.name);
    expect(dealt).not.to.include.any.members(RETIRED);
    expect(dealt).to.include(CardName.FLOATING_RIG);
  });

  it('Floating Rig: power tag, Venus 8% or lower', () => {
    const card = new FloatingRig();
    const [game, player] = testGame(2, {venusNextExtension: true});
    expect(card.tags).deep.eq([Tag.VENUS, Tag.POWER]);
    setVenusScaleLevel(game, 8);
    expect(card.canPlay(player)).is.true;
    setVenusScaleLevel(game, 10);
    expect(card.canPlay(player)).is.false;
  });

  it('Steel City on Mars: -1 energy, -1 steel, +3 M€ production', () => {
    const card = new SteelCityOnMars();
    const [game, player] = testGame(2);
    player.production.add(Resource.ENERGY, 1);
    expect(card.canPlay(player)).is.false;
    player.production.add(Resource.STEEL, 1);
    expect(card.canPlay(player)).is.true;
    player.playCard(card);
    runAllActions(game);
    cast(player.popWaitingFor(), SelectSpace).cb(game.board.getAvailableSpacesForCity(player)[0]);
    expect(player.production.energy).eq(0);
    expect(player.production.steel).eq(0);
    expect(player.production.megacredits).eq(3);
  });

  it('Large Industrial Microbes: +1 energy, +2 steel, microbe action, 1 VP per 3 microbes', () => {
    const card = new LargeIndustrialMicrobes();
    const [game, player] = testGame(2);
    expect(card.type).eq(CardType.ACTIVE);
    expect(card.resourceType).eq(CardResource.MICROBE);
    player.playCard(card);
    expect(player.production.energy).eq(1);
    expect(player.production.steel).eq(2);
    expect(card.canAct(player)).is.true;
    card.action(player);
    runAllActions(game);
    expect(card.resourceCount).eq(1);
    card.resourceCount = 6;
    expect(card.getVictoryPoints(player)).eq(2);
  });

  it('Three Planets System: Jovian tag instead of space', () => {
    expect(new ThreePlanetsSystem().tags).deep.eq([Tag.PLANT, Tag.VENUS, Tag.JOVIAN]);
  });

  it('Venus Aircraft Haven: no VP for floaters', () => {
    const card = new VenusAircraftHaven();
    const [, player] = testGame(2);
    card.resourceCount = 9;
    expect(card.getVictoryPoints(player)).eq(0);
  });

  it('Terraforming Office: take another two actions this turn, like Mars Maths', () => {
    const card = new TerraformingOffice();
    const [, player] = testGame(2);
    const before = player.availableActionsThisRound;
    card.action(player);
    expect(player.availableActionsThisRound).eq(before + 2);
  });

  it('Takeover: the new corporation\'s starting M€ minus 35', () => {
    const card = new Takeover();
    const [game, player] = testGame(2);
    game.generation = 5;
    player.megaCredits = 100;
    card.play(player);
    runAllActions(game);
    const select = cast(player.popWaitingFor(), SelectCard);
    const corp = select.cards[0];
    const starting = (corp as ICorporationCard).startingMegaCredits;
    select.cb([corp]);
    runAllActions(game);
    expect(player.megaCredits).eq(100 + starting - 35);
  });

  it('Cyborgs: 8 M€, +2 M€ production, no VP', () => {
    const card = new Cyborgs();
    expect(card.cost).eq(8);
    expect(card.behavior?.production).deep.eq({megacredits: 2});
    expect(card.victoryPoints).is.undefined;
  });

  it('Giant Industrial Complex costs 20', () => {
    expect(new GiantIndustrialComplex().cost).eq(20);
  });

  it('New Frontier offers 3 random colony tiles not in play', () => {
    const card = new NewFrontier();
    const [game, player] = testGame(2, {coloniesExtension: true});
    for (const colony of game.colonies) {
      colony.colonies.push(player.id);
    }
    expect(game.discardedColonies.length).gt(3);
    const tiles = game.colonies.length;
    card.play(player);
    runAllActions(game);
    const select = cast(player.popWaitingFor(), SelectColony);
    expect(select.colonies).has.length(3);
    for (const colony of select.colonies) {
      expect(game.discardedColonies).includes(colony);
    }
    const added = select.colonies[1];
    select.cb(added);
    runAllActions(game);
    expect(game.colonies).has.length(tiles + 1);
    expect(added.colonies).includes(player.id);
  });

  it('New Horizons offers 3 random colony tiles not in play', () => {
    const card = new NewHorizons();
    const [game, player] = testGame(2, {coloniesExtension: true, turmoilExtension: true});
    const tiles = game.colonies.length;
    card.play(player);
    runAllActions(game);
    const select = cast(player.popWaitingFor(), SelectColony);
    expect(select.colonies).has.length(3);
    select.cb(select.colonies[0]);
    runAllActions(game);
    expect(game.colonies).has.length(tiles + 1);
  });

  it('Every postlude card shows its own tile first', () => {
    for (const card of [new MarsCasino(), new UnderwaterResort(), new NationalGreenPark()]) {
      const first = (card.metadata.renderData as ICardRenderRoot).rows[0][0];
      expect(isICardRenderTile(first), card.name).is.true;
      if (isICardRenderTile(first)) {
        expect(first.postlude).eq(postludeSlug(card.name));
      }
    }
    const resort = (new UnderwaterResort().metadata.renderData as ICardRenderRoot).rows[0][0];
    expect(isICardRenderTile(resort) && resort.tile).eq(TileType.OCEAN);

    let count = 0;
    for (const manifest of ALL_MODULE_MANIFESTS) {
      for (const [, spec] of CardManifest.entries(manifest.projectCards)) {
        const card = new spec.Factory();
        if (card instanceof PostludeCard) {
          count++;
          expect(isICardRenderTile((card.metadata.renderData as ICardRenderRoot).rows[0][0]), card.name).is.true;
        }
      }
    }
    expect(count).eq(42);
  });

  it('Three Planets System still needs 6% oxygen', () => {
    const card = new ThreePlanetsSystem();
    const [game, player] = testGame(2, {venusNextExtension: true});
    expect(card.canPlay(player)).is.false;
    setOxygenLevel(game, 6);
    expect(card.canPlay(player)).is.true;
  });
});
