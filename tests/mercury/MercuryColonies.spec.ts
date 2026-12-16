import {expect} from 'chai';
import {testGame} from '../TestGame';
import {TestPlayer} from '../TestPlayer';
import {IGame} from '../../src/server/IGame';
import {runAllActions} from '../TestingUtils';
import {cast} from '../../src/common/utils/utils';
import {CardResource} from '../../src/common/CardResource';
import {ColonyName} from '../../src/common/colonies/ColonyName';
import {ColonyBenefit} from '../../src/common/colonies/ColonyBenefit';
import {Mercury} from '../../src/server/mercury/Mercury';
import {MercuryColonies} from '../../src/server/mercury/MercuryColonies';
import {AsteroidBelt, MarketColonies, ShadowColonies} from '../../src/server/mercury/MercuryColonyTiles';
import {IColony} from '../../src/server/colonies/IColony';
import {OrOptions} from '../../src/server/inputs/OrOptions';
import {SelectResource} from '../../src/server/inputs/SelectResource';
import {SelectColony} from '../../src/server/inputs/SelectColony';
import {Tardigrades} from '../../src/server/cards/base/Tardigrades';
import {RotatorImpacts} from '../../src/server/cards/venusNext/RotatorImpacts';
import {Pets} from '../../src/server/cards/base/Pets';
import {Units} from '../../src/common/Units';

function market(game: IGame): IColony {
  return game.colonies.find((c) => c.name === ColonyName.MARKET_COLONIES)!;
}

/* Answers the next "gain a standard resource" question with `unit`. */
function chooseResource(player: TestPlayer, unit: keyof Units) {
  runAllActions(player.game);
  cast(player.popWaitingFor(), SelectResource).cb(unit);
  runAllActions(player.game);
}

describe('Mercury colony tiles', () => {
  let game: IGame;
  let player: TestPlayer;
  let player2: TestPlayer;

  beforeEach(() => {
    [game, player, player2] = testGame(2, {expansions: {mercury: true}});
    // Shadow Colonies and The Asteroid Belt can be dealt as random colonies; start without them.
    game.colonies = game.colonies.filter((c) => c.name !== ColonyName.SHADOW_COLONIES && c.name !== ColonyName.ASTEROID_BELT);
  });

  describe('Market Colonies', () => {
    it('is added only once, and only with Mercury', () => {
      const count = game.colonies.length;
      MercuryColonies.addMarketColonies(game, () => new MarketColonies());
      expect(game.colonies).to.have.length(count);

      const [plain] = testGame(2, {expansions: {colonies: true}});
      const before = plain.colonies.length;
      MercuryColonies.addMarketColonies(plain, () => new MarketColonies());
      expect(plain.colonies).to.have.length(before);
    });

    it('building a colony gives 3 of one standard resource of the player\'s choice', () => {
      market(game).addColony(player);
      chooseResource(player, 'steel');
      expect(player.steel).eq(3);
      expect(market(game).colonies).deep.eq([player.id]);
    });

    it('never asks to raise its track before a trade', () => {
      player.colonies.tradeOffset = 2;
      market(game).trade(player);
      runAllActions(game);
      // The market is empty, so there is nothing to choose either.
      expect(player.popWaitingFor()).is.undefined;
    });

    it('trading takes the cards\' resources from the "other" column too, and says so when it is empty', () => {
      const pets = new Pets();
      player.playedCards.push(pets);
      game.mercury!.market.other.push(CardResource.ANIMAL, CardResource.ANIMAL, CardResource.ANIMAL, CardResource.ANIMAL);
      const trade = cast(Mercury.marketTrade(player, (_resource, count) => player.addResourceTo(pets, count)), OrOptions);
      expect(trade.options.map((o) => o.title)).deep.eq([CardResource.ANIMAL]);
      trade.options[0].cb();
      expect(pets.resourceCount).eq(3);
      expect(game.mercury!.market.other).deep.eq([CardResource.ANIMAL]);

      game.mercury!.market.other.length = 0;
      expect(Mercury.marketTrade(player, () => {})).is.undefined;
    });

    it('a trade boost takes 1 more', () => {
      Mercury.putOnMarket(player2, CardResource.MICROBE, 6);
      runAllActions(game);
      const tardigrades = new Tardigrades();
      player.playedCards.push(tardigrades);
      player.colonies.tradeOffset = 1;
      market(game).trade(player);
      runAllActions(game);
      cast(player.popWaitingFor(), OrOptions).options[0].cb();
      runAllActions(game);
      expect(tardigrades.resourceCount).eq(4);
    });
  });

  describe('placing colonies on Mercury', () => {
    it('lists only the Mercury tiles with room, and not ones the player already has a colony on', () => {
      expect(MercuryColonies.mercuryColonies(game).map((c) => c.name)).deep.eq([ColonyName.MARKET_COLONIES]);
      expect(MercuryColonies.placeableOnMercury(player)).deep.eq([market(game)]);
      market(game).colonies.push(player.id);
      expect(MercuryColonies.placeableOnMercury(player)).is.empty;
      expect(MercuryColonies.placeableOnMercury(player2)).deep.eq([market(game)]);
    });

    it('counts Shadow Colonies once it is in the game', () => {
      const shadow = new ShadowColonies();
      game.colonies.push(shadow);
      shadow.colonies.push(player2.id);
      market(game).colonies.push(player.id, player2.id);
      expect(MercuryColonies.mercuryColonies(game)).to.have.length(2);
      expect(MercuryColonies.coloniesOnMercury(game)).eq(3);
    });

    it('asks where to build, and builds there with its bonus', () => {
      const select = cast(MercuryColonies.placeColonyOnMercury(player), SelectColony);
      select.cb(market(game));
      chooseResource(player, 'titanium');
      expect(market(game).colonies).deep.eq([player.id]);
      expect(player.titanium).eq(3);
    });

    it('returns nothing when Mercury is full', () => {
      market(game).colonies.push(player.id, player2.id, player2.id);
      expect(MercuryColonies.placeColonyOnMercury(player2)).is.undefined;
    });
  });

  describe('The Asteroid Belt', () => {
    let belt: AsteroidBelt;

    beforeEach(() => {
      belt = new AsteroidBelt();
      game.colonies.push(belt);
    });

    it('building without Venus Next only offers the asteroid', () => {
      const rotator = new RotatorImpacts();
      player.playedCards.push(rotator);
      belt.addColony(player);
      runAllActions(game);
      const options = cast(player.popWaitingFor(), OrOptions);
      expect(options.options).to.have.length(1);
      options.options[0].cb();
      runAllActions(game);
      expect(rotator.resourceCount).eq(1);
    });

    it('building with Venus Next may raise Venus instead', () => {
      const [venusGame, venusPlayer] = testGame(2, {expansions: {mercury: true, venus: true}});
      const venusBelt = new AsteroidBelt();
      venusGame.colonies.push(venusBelt);
      venusBelt.addColony(venusPlayer);
      runAllActions(venusGame);
      const options = cast(venusPlayer.popWaitingFor(), OrOptions);
      expect(options.options).to.have.length(2);
      const venus = venusGame.getVenusScaleLevel();
      options.options[0].cb();
      runAllActions(venusGame);
      expect(venusGame.getVenusScaleLevel()).eq(venus + 2);
    });

    it('the colony bonus is 1 standard resource', () => {
      belt.colonies.push(player.id);
      cast(belt.giveColonyBonus(player, true), SelectResource).cb('heat');
      expect(player.heat).eq(1);
    });

    const income = (position: number) => MercuryColonies.computeBonus(player, ColonyBenefit.ASTEROID_BELT_TRADE, 1, position);

    it('trade income, positions 0 and 1: 1 and 2 standard resources', () => {
      income(0);
      chooseResource(player, 'megacredits');
      expect(player.popWaitingFor()).is.undefined;
      expect(player.megaCredits).eq(1);

      income(1);
      chooseResource(player, 'steel');
      chooseResource(player, 'energy');
      expect(player.steel).eq(1);
      expect(player.energy).eq(1);
    });

    it('trade income, position 2: 1 steel production', () => {
      income(2);
      runAllActions(game);
      expect(player.production.steel).eq(1);
    });

    it('trade income, positions 3 to 6: asteroids, titanium and resources on any card', () => {
      const rotator = new RotatorImpacts();
      player.playedCards.push(rotator);

      income(3);
      runAllActions(game);
      expect(rotator.resourceCount).eq(1);

      income(4);
      runAllActions(game);
      expect(rotator.resourceCount).eq(2);
      expect(player.titanium).eq(1);

      income(5);
      runAllActions(game);
      expect(rotator.resourceCount).eq(4);

      income(6);
      runAllActions(game);
      expect(rotator.resourceCount).eq(7);
    });

    it('throws for a benefit it doesn\'t know', () => {
      expect(() => MercuryColonies.computeBonus(player, ColonyBenefit.GAIN_TR, 1, 0)).to.throw('Unsupported benefit type');
    });
  });
});
