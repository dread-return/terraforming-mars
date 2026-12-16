import {expect} from 'chai';
import {testGame} from '../TestGame';
import {TestPlayer} from '../TestPlayer';
import {IGame} from '../../src/server/IGame';
import {BOARD_ORDER, Turmoil} from '../../src/server/turmoil/Turmoil';
import {GIGA_PARTIES_IN_PLAY} from '../../src/common/turmoil/PartyName';
import {Crises} from '../../src/server/turmoil/crises/Crises';
import {CRISES, CrisisName} from '../../src/common/turmoil/Crises';
import {fakeCard, runAllActions, setOxygenLevel, setTemperature} from '../TestingUtils';
import {cast} from '../../src/common/utils/utils';
import {Tag} from '../../src/common/cards/Tag';
import {Phase} from '../../src/common/Phase';
import {SelectOption} from '../../src/server/inputs/SelectOption';
import {AndOptions} from '../../src/server/inputs/AndOptions';
import {SelectAmount} from '../../src/server/inputs/SelectAmount';
import {SelectCard} from '../../src/server/inputs/SelectCard';
import {PlayerInput} from '../../src/server/PlayerInput';
import {PlaceCityTile} from '../../src/server/deferredActions/PlaceCityTile';
import {PlaceOceanTile} from '../../src/server/deferredActions/PlaceOceanTile';
import {GreeneryStandardProject} from '../../src/server/cards/base/standardProjects/GreeneryStandardProject';
import {AquiferStandardProject} from '../../src/server/cards/base/standardProjects/AquiferStandardProject';
import {CityStandardProject} from '../../src/server/cards/base/standardProjects/CityStandardProject';
import {Resource} from '../../src/common/Resource';
import {CardResource} from '../../src/common/CardResource';
import {Game} from '../../src/server/Game';
import {IoMiningIndustries} from '../../src/server/cards/base/IoMiningIndustries';
import {ColonizerTrainingCamp} from '../../src/server/cards/base/ColonizerTrainingCamp';
import {MAX_OXYGEN_LEVEL} from '../../src/common/constants';

function setup(players = 2, options = {}): [IGame, TestPlayer, TestPlayer] {
  const [game, player, player2] = testGame(players, {expansions: {turmoil: true}, crises: true, ...options});
  game.phase = Phase.ACTION;
  return [game, player, player2 ?? player];
}

function crises(game: IGame): Crises {
  const c = Crises.of(game);
  if (c === undefined) {
    throw new Error('No crises');
  }
  return c;
}

/** Puts a crisis in play at once. */
function activate(game: IGame, name: CrisisName) {
  crises(game).active.push({name, playerCubes: [], silverCubes: 0});
}

function fightOption(player: TestPlayer): PlayerInput | undefined {
  const actions = player.getActions();
  return actions.options.find((o) => String(typeof o.title === 'string' ? o.title : o.title.message).startsWith('Fight a crisis'));
}

describe('Crises', () => {
  it('is only set up with the option', () => {
    const [game] = testGame(2, {expansions: {turmoil: true}});
    expect(Crises.of(game)).is.undefined;
  });

  it('hides one crisis in each pile of four global events', () => {
    for (let seed = 0; seed < 20; seed++) {
      const [game] = testGame(2, {expansions: {turmoil: true}, crises: true}, `-seed${seed}`);
      const c = crises(game);
      const all = [...c.active.map((a) => a.name), ...c.resolved, ...c.pending.map((p) => p.name)];
      expect(all).has.length(3);
      expect(new Set(all).size).eq(3);
      // The two setup draws happened.
      expect(c.draws).eq(2);
      for (const p of c.pending) {
        const pile = Math.floor(p.revealAt / 5);
        expect(p.revealAt).is.within(0, 12);
        expect(pile).is.lessThan(3);
      }
    }
  });

  it('works with Giga Turmoil: the crises wait for the party draft like the global events', () => {
    const [game] = testGame(2, {expansions: {turmoil: true}, crises: true, gigaTurmoil: true, politicalAgendasExtension: 'Chairman'});
    const c = crises(game);
    expect(c.draws).eq(0);
    const turmoil = Turmoil.getTurmoil(game);
    turmoil.startGigaGovernment(game, BOARD_ORDER.slice(0, GIGA_PARTIES_IN_PLAY));
    expect(c.draws).eq(2);
    expect(c.active.length + c.pending.length).eq(3);
  });

  it('leaves out Moonquakes without The Moon and Venus Lightning Storm without Venus Next', () => {
    const [game] = testGame(2, {expansions: {turmoil: true}, crises: true});
    const eligible = Crises.eligible(game);
    expect(eligible).does.not.include(CrisisName.MOONQUAKES);
    expect(eligible).does.not.include(CrisisName.VENUS_LIGHTNING_STORM);
    expect(eligible).has.length(CRISES.length - 2);
    const [game2] = testGame(2, {expansions: {turmoil: true, moon: true, venus: true}, crises: true});
    expect(Crises.eligible(game2)).has.length(CRISES.length);
  });

  it('reveals a crisis instead of a global event during the Turmoil phase', () => {
    const [game] = setup();
    const c = crises(game);
    c.active = [];
    c.pending = [{name: CrisisName.BLIGHT, revealAt: c.draws}];
    const turmoil = Turmoil.getTurmoil(game);
    const deckBefore = turmoil.globalEventDealer.deck.drawPile.length;
    turmoil.runTurmoilPhase(game);
    runAllActions(game);
    expect(c.active.map((a) => a.name)).deep.eq([CrisisName.BLIGHT]);
    expect(c.pending).is.empty;
    // A global event was still drawn for the distant slot.
    expect(turmoil.globalEventDealer.deck.drawPile.length).eq(deckBefore - 1);
    expect(turmoil.distantGlobalEvent).is.not.undefined;
  });

  it('gets a silver cube each Turmoil phase and is resolved with one cube per player', () => {
    const [game] = setup();
    const c = crises(game);
    c.active = [];
    c.pending = [];
    activate(game, CrisisName.MARSQUAKES);
    const turmoil = Turmoil.getTurmoil(game);
    turmoil.runTurmoilPhase(game);
    runAllActions(game);
    expect(c.active[0].silverCubes).eq(1);
    turmoil.runTurmoilPhase(game);
    runAllActions(game);
    expect(c.active).is.empty;
    expect(c.resolved).includes(CrisisName.MARSQUAKES);
  });

  describe('bans', () => {
    let game: IGame;
    let player: TestPlayer;
    beforeEach(() => {
      [game, player] = setup();
      crises(game).active = [];
    });

    it('banned tags', () => {
      const plantCard = fakeCard({tags: [Tag.PLANT], cost: 1});
      player.megaCredits = 10;
      expect(player.canPlay(plantCard)).is.true;
      activate(game, CrisisName.BLIGHT);
      expect(player.canPlay(plantCard)).is.false;
    });

    it('banned tag requirements (AI Dangers)', () => {
      const card = fakeCard({cost: 1, requirements: [{tag: Tag.SCIENCE, count: 0}]});
      player.megaCredits = 10;
      expect(player.canPlay(card)).is.true;
      activate(game, CrisisName.AI_DANGERS);
      expect(player.canPlay(card)).is.false;
    });

    it('oxygen cannot rise', () => {
      setOxygenLevel(game, 3);
      activate(game, CrisisName.ATMOSPHERE_THINNING);
      const tr = player.terraformRating;
      game.increaseOxygenLevel(player, 1);
      expect(game.getOxygenLevel()).eq(3);
      expect(player.terraformRating).eq(tr);
      expect(game.getOxygenLevel()).is.lessThan(MAX_OXYGEN_LEVEL);
    });

    it('temperature cannot rise and heat is not converted', () => {
      setTemperature(game, -20);
      activate(game, CrisisName.GLOBAL_COOLING);
      game.increaseTemperature(player, 1);
      expect(game.getTemperature()).eq(-20);
      player.heat = 10;
      const titles = player.getActions().options.map((o) => typeof o.title === 'string' ? o.title : o.title.message);
      expect(titles).does.not.include('Convert 8 heat into temperature');
    });

    it('no greenery tiles: no plant conversion, no greenery project, addGreenery does nothing', () => {
      activate(game, CrisisName.BLIGHT);
      player.plants = 20;
      player.megaCredits = 50;
      expect(new GreeneryStandardProject().canAct(player)).is.false;
      const titles = player.getActions().options.map((o) => typeof o.title === 'string' ? o.title : o.title.message);
      expect(titles.some((t) => String(t).includes('greenery'))).is.false;
      const space = game.board.getAvailableSpacesForType(player, 'greenery')[0];
      game.addGreenery(player, space);
      expect(space.tile).is.undefined;
    });

    it('no city tiles: the City project is gone and PlaceCityTile skips', () => {
      activate(game, CrisisName.DUST_STORMS);
      player.megaCredits = 50;
      expect(new CityStandardProject().canAct(player)).is.false;
      let calledWith: unknown = 'not called';
      const action = new PlaceCityTile(player).andThen((space) => {
        calledWith = space;
      });
      expect(action.execute()).is.undefined;
      expect(calledWith).is.undefined;
    });

    it('a card that places a banned tile can still be played', () => {
      const card = fakeCard({cost: 1, behavior: {city: {}}});
      player.megaCredits = 10;
      activate(game, CrisisName.DUST_STORMS);
      expect(player.canPlay(card)).is.true;
    });

    it('no ocean tiles: no Aquifer, no TR from oceans', () => {
      activate(game, CrisisName.GLOBAL_COOLING);
      player.megaCredits = 50;
      expect(new AquiferStandardProject().canAct(player)).is.false;
      const tr = player.terraformRating;
      expect(new PlaceOceanTile(player).execute()).is.undefined;
      const space = game.board.getAvailableSpacesForOcean(player)[0];
      game.addOcean(player, space);
      expect(space.tile).is.undefined;
      expect(player.terraformRating).eq(tr);
    });

    it('no card draws outside the research phase', () => {
      activate(game, CrisisName.CYBERVIRUS_ON_EARTH);
      const hand = player.cardsInHand.length;
      player.drawCard(2);
      expect(player.cardsInHand.length).eq(hand);
      game.phase = Phase.RESEARCH;
      player.drawCard(2);
      expect(player.cardsInHand.length).eq(hand + 2);
    });
  });

  describe('fighting a crisis', () => {
    let game: IGame;
    let player: TestPlayer;
    let player2: TestPlayer;
    beforeEach(() => {
      [game, player, player2] = setup();
      crises(game).active = [];
      crises(game).pending = [];
      game.generation = 3;
    });

    it('is not offered with nothing in play', () => {
      player.megaCredits = 100;
      expect(fightOption(player)).is.undefined;
    });

    it('costs 5 + generation + player cubes, places a cube and gives 1 TR', () => {
      activate(game, CrisisName.MARSQUAKES);
      player.megaCredits = 100;
      const crisis = crises(game).active[0];
      expect(Crises.cost(game, crisis)).eq(8);
      const pay = cast(fightOption(player), SelectOption);
      pay.cb(undefined);
      runAllActions(game);
      expect(player.megaCredits).eq(92);
      expect(crisis.playerCubes).deep.eq([player.id]);
      expect(player.terraformRating).eq(21);
      expect(Crises.cost(game, crisis)).eq(9);
      // Once per turn.
      expect(fightOption(player)).is.undefined;
      Crises.onStartTurn(player);
      expect(fightOption(player)).is.not.undefined;
    });

    it('is resolved once it holds one cube per player', () => {
      activate(game, CrisisName.MARSQUAKES);
      const crisis = crises(game).active[0];
      crisis.silverCubes = 1;
      player2.megaCredits = 100;
      cast(fightOption(player2), SelectOption).cb(undefined);
      runAllActions(game);
      expect(crises(game).active).is.empty;
      expect(crises(game).resolved).includes(CrisisName.MARSQUAKES);
    });

    it('trades in resources, production and tags', () => {
      activate(game, CrisisName.ATMOSPHERE_THINNING);
      player.megaCredits = 0;
      player.energy = 1;
      player.production.override({energy: 2});
      player.playedCards.push(fakeCard({tags: [Tag.POWER]}));
      expect(player.tags.count(Tag.POWER, 'raw')).eq(1);
      // Only trade-ins: 3 + 9 + 3 = 15 >= 8.
      const and = cast(fightOption(player), AndOptions);
      expect(and.options).has.length(3);
      // energy, power tag, energy production
      player.setWaitingFor(and);
      player.process({type: 'and', responses: [{type: 'amount', amount: 0}, {type: 'amount', amount: 0}, {type: 'amount', amount: 1}]} as never);
      runAllActions(game);
      expect(player.production.energy).eq(1);
      expect(crises(game).active[0].playerCubes).deep.eq([player.id]);
    });

    it('spending tags removes them for good', () => {
      activate(game, CrisisName.SOLAR_WIND_SURGE);
      player.megaCredits = 0;
      player.playedCards.push(new IoMiningIndustries(), new ColonizerTrainingCamp());
      player.setWaitingFor(cast(fightOption(player), AndOptions));
      player.process({type: 'and', responses: [{type: 'amount', amount: 2}]} as never);
      runAllActions(game);
      expect(player.tags.count(Tag.JOVIAN, 'raw')).eq(0);
      expect(player.tags.count(Tag.JOVIAN)).eq(0);
      expect(player.terraformRating).eq(21);

      // Spent tags survive a reload.
      const restored = Game.deserialize(game.serialize());
      expect(restored.getPlayerById(player.id).tags.count(Tag.JOVIAN, 'raw')).eq(0);
      expect(Crises.of(restored)?.active[0].playerCubes).deep.eq([player.id]);
    });

    it('trades in card resources and cards from hand, then pays the rest', () => {
      activate(game, CrisisName.CYBERVIRUS_ON_EARTH);
      const dataCard = fakeCard({resourceType: CardResource.DATA, resourceCount: 1});
      player.playedCards.push(dataCard);
      player.cardsInHand.push(fakeCard(), fakeCard());
      player.megaCredits = 0;
      // 3 (data) + 2 x 3 (cards) = 9 >= 8; nothing left to pay.
      const option = cast(fightOption(player), AndOptions);
      expect(option.options.map((o) => cast(o, SelectAmount).max)).deep.eq([1, 2]);
      player.setWaitingFor(option);
      player.process({type: 'and', responses: [{type: 'amount', amount: 1}, {type: 'amount', amount: 2}]} as never);
      runAllActions(game);
      const select = cast(player.popWaitingFor(), SelectCard);
      select.cb([...player.cardsInHand.slice(0, 2)]);
      runAllActions(game);
      expect(dataCard.resourceCount).eq(0);
      expect(player.cardsInHand).is.empty;
      expect(crises(game).active[0].playerCubes).deep.eq([player.id]);
    });

    it('rejects trade-ins that leave more than the player can pay', () => {
      activate(game, CrisisName.MARSQUAKES);
      player.megaCredits = 0;
      player.steel = 3;
      player.production.override({steel: 1});
      const option = cast(fightOption(player), AndOptions);
      player.setWaitingFor(option);
      expect(() => player.process({type: 'and', responses: [{type: 'amount', amount: 1}, {type: 'amount', amount: 0}]} as never)).to.throw(/remaining/);
      expect(player.steel).eq(3);
      expect(Resource.STEEL).eq('steel');
    });
  });
});
