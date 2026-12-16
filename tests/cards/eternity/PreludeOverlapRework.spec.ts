import {expect} from 'chai';
import {testGame} from '../../TestGame';
import {runAllActions} from '../../TestingUtils';
import {cast} from '../../../src/common/utils/utils';
import {TestPlayer} from '../../TestPlayer';
import {IGame} from '../../../src/server/IGame';
import {CardName} from '../../../src/common/cards/CardName';
import {Tag} from '../../../src/common/cards/Tag';
import {SelectCard} from '../../../src/server/inputs/SelectCard';
import {SelectSpace} from '../../../src/server/inputs/SelectSpace';
import {GameCards} from '../../../src/server/GameCards';
import {newCard} from '../../../src/server/createCard';
import {DEFAULT_GAME_OPTIONS} from '../../../src/server/game/GameOptions';
import {FloodIrrigation} from '../../../src/server/cards/eternity/FloodIrrigation';
import {AnimalsFromHome} from '../../../src/server/cards/eternity/AnimalsFromHome';
import {HeavyMiner} from '../../../src/server/cards/eternity/HeavyMiner';
import {MiningSponsors} from '../../../src/server/cards/eternity/MiningSponsors';
import {MaterialResearch} from '../../../src/server/cards/eternity/MaterialResearch';
import {Stargazing} from '../../../src/server/cards/eternity/Stargazing';
import {LightMetalManufacturing} from '../../../src/server/cards/eternity/LightMetalManufacturing';
import {AcademicHoverInstitution} from '../../../src/server/cards/eternity/AcademicHoverInstitution';
import {AcquisitionTarget} from '../../../src/server/cards/eternity/AcquisitionTarget';
import {CrediCor} from '../../../src/server/cards/corporation/CrediCor';
import {Helion} from '../../../src/server/cards/corporation/Helion';
import {EcoLine} from '../../../src/server/cards/corporation/EcoLine';

// Prelude overlap review (2026-12-01), see claude/prelude-overlap-review-2026-12-01.md.
describe('PreludeOverlapRework', () => {
  let game: IGame;
  let player: TestPlayer;

  beforeEach(() => {
    [game, player] = testGame(2, {expansions: {eternity: true, prelude: true, venus: true}});
  });

  it('Retired preludes still load from saved games, but are never dealt or picked from a custom list', () => {
    const retired = [CardName.FUEL_POWER_NETWORK, CardName.FLYING_SUPPLIES, CardName.IMPULSIVE_DIGGING, CardName.COMPROMISE];
    for (const name of retired) {
      expect(newCard(name).name).eq(name);
    }
    const options = {...DEFAULT_GAME_OPTIONS, expansions: {...DEFAULT_GAME_OPTIONS.expansions, prelude: true, eternity: true, frenchopen: true}};
    const dealt = new GameCards(options).getPreludeCards().map((c) => c.name);
    expect(dealt).not.to.include.any.members(retired);
    expect(dealt).to.include(CardName.FLOOD_IRRIGATION);
  });

  it('Flood Irrigation: ocean, 4 plants and 2 plant production', () => {
    player.playCard(new FloodIrrigation());
    runAllActions(game);
    cast(player.popWaitingFor(), SelectSpace).cb(game.board.getAvailableSpacesForOcean(player)[0]);
    expect(player.plants).gte(4);
    expect(player.production.plants).eq(2);
    expect(player.production.megacredits).eq(0);
  });

  it('Animals from Home: raises oxygen and holds 4 animals; no plant production', () => {
    const card = new AnimalsFromHome();
    player.playCard(card);
    runAllActions(game);
    expect(game.getOxygenLevel()).eq(1);
    expect(card.resourceCount).eq(4);
    expect(player.production.plants).eq(0);
  });

  it('Heavy Miner: 5 steel production and 2 cards', () => {
    const heavy = new HeavyMiner();
    player.preludeCardsInHand.push(heavy, new LightMetalManufacturing());
    player.playCard(heavy);
    runAllActions(game);
    expect(player.production.steel).eq(5);
    expect(player.cardsInHand).has.length(2);
  });

  it('Mining Sponsors: 8 M€ and 3 steel, no production, no VP', () => {
    const card = new MiningSponsors();
    const mc = player.megaCredits;
    player.playCard(card);
    runAllActions(game);
    expect(player.megaCredits).eq(mc + 8);
    expect(player.steel).eq(3);
    expect(player.production.megacredits).eq(0);
    expect(card.victoryPoints).is.undefined;
  });

  it('Material Research: draws 2 building cards and gains 6 steel', () => {
    player.playCard(new MaterialResearch());
    runAllActions(game);
    expect(player.steel).eq(6);
    expect(player.cardsInHand).has.length(2);
    for (const c of player.cardsInHand) {
      expect(c.tags).includes(Tag.BUILDING);
    }
  });

  it('Stargazing: space tag, 5 titanium and a space event', () => {
    const card = new Stargazing();
    expect(card.tags).deep.eq([Tag.MARS, Tag.SPACE]);
    const mc = player.megaCredits;
    player.playCard(card);
    runAllActions(game);
    expect(player.titanium).eq(5);
    expect(player.megaCredits).eq(mc);
    expect(player.cardsInHand).has.length(1);
    expect(player.cardsInHand[0].tags).includes(Tag.SPACE);
  });

  it('Light Metal Manufacturing: 3 productions and +1 temperature, no stock', () => {
    const t = game.getTemperature();
    player.playCard(new LightMetalManufacturing());
    runAllActions(game);
    expect(game.getTemperature()).eq(t + 2);
    expect(player.production.asUnits()).deep.include({megacredits: 1, heat: 1, steel: 1});
    expect(player.steel).eq(0);
    expect(player.heat).eq(0);
  });

  it('Academic Hover Institution: Venus 3 steps, no M€', () => {
    const mc = player.megaCredits;
    player.playCard(new AcademicHoverInstitution());
    runAllActions(game);
    expect(game.getVenusScaleLevel()).eq(6);
    expect(player.megaCredits).eq(mc);
  });

  it('Acquisition Target replaces the chosen one of two corporations (after Merger) and never adds one', () => {
    player.playCorporationCard(new CrediCor());
    player.playCorporationCard(new EcoLine());
    runAllActions(game);
    const helion = new Helion();
    game.corporationDeck.drawPile.push(helion);
    new AcquisitionTarget().play(player);
    runAllActions(game);
    const which = cast(cast(player.popWaitingFor(), SelectCard).cb([helion]), SelectCard);
    expect(which.cards.map((c) => c.name)).deep.eq([CardName.CREDICOR, CardName.ECOLINE]);
    which.cb([which.cards[1]]);
    runAllActions(game);
    expect(player.playedCards.corporations().map((c) => c.name).sort()).deep.eq([CardName.CREDICOR, CardName.HELION]);
    expect(player.production.plants).eq(0);
    expect(player.production.heat).eq(3);
  });
});
