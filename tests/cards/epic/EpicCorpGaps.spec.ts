import {expect} from 'chai';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {IGame} from '../../../src/server/IGame';
import {addCity, addGreenery, fakeCard, runAllActions} from '../../TestingUtils';
import {cast} from '../../../src/common/utils/utils';
import {CardName} from '../../../src/common/cards/CardName';
import {CardType} from '../../../src/common/cards/CardType';
import {CardResource} from '../../../src/common/CardResource';
import {Phase} from '../../../src/common/Phase';
import {SpaceType} from '../../../src/common/boards/SpaceType';
import {TileType} from '../../../src/common/TileType';
import {Payment} from '../../../src/common/inputs/Payment';
import {ICorporationCard} from '../../../src/server/cards/corporation/ICorporationCard';
import {IProjectCard} from '../../../src/server/cards/IProjectCard';
import {OrOptions} from '../../../src/server/inputs/OrOptions';
import {SelectAmount} from '../../../src/server/inputs/SelectAmount';
import {SelectCard} from '../../../src/server/inputs/SelectCard';
import {SelectProjectCardToPlay} from '../../../src/server/inputs/SelectProjectCardToPlay';
import {BoardType} from '../../../src/server/boards/BoardType';
import {HardHatConstruction} from '../../../src/server/cards/epic/HardHatConstruction';
import {ChanceSynergetics} from '../../../src/server/cards/epic/ChanceSynergetics';
import {MiMix} from '../../../src/server/cards/epic/MiMix';
import {Tardigrades} from '../../../src/server/cards/base/Tardigrades';
import {Ants} from '../../../src/server/cards/base/Ants';
import {newCard} from '../../../src/server/createCard';
import {InterstellarColonyShip} from '../../../src/server/cards/base/InterstellarColonyShip';

function withCorp(corp: ICorporationCard, options = {}): [IGame, TestPlayer, TestPlayer] {
  const [game, player, other] = testGame(2, options);
  player.playCorporationCard(corp);
  runAllActions(game);
  game.phase = Phase.ACTION;
  return [game, player, other];
}

function standardProject(game: IGame, name: CardName) {
  return game.standardProjects.find((sp) => sp.name === name)!;
}

describe('Epic corporations: coverage gaps', () => {
  describe('Hard Hat Construction', () => {
    let hardHat: HardHatConstruction;
    let game: IGame;
    let player: TestPlayer;
    let other: TestPlayer;

    beforeEach(() => {
      hardHat = new HardHatConstruction();
      [game, player, other] = withCorp(hardHat);
    });

    it('a tile on a space with no bonus earns a worker; on a bonus space it does not', () => {
      const plain = game.board.getAvailableSpacesOnLand(player).find((s) => s.bonus.length === 0)!;
      addCity(player, plain.id);
      runAllActions(game);
      expect(hardHat.resourceCount).eq(1);

      const bonus = game.board.getAvailableSpacesOnLand(player).find((s) => s.bonus.length > 0)!;
      addGreenery(player, bonus.id);
      runAllActions(game);
      expect(hardHat.resourceCount).eq(1);
    });

    for (const run of [
      {cardName: CardName.AQUIFER_PUMPING, expected: 10}, // Action places an ocean
      {cardName: CardName.EXTRAPLANETARY_URBANIZATOR, expected: 10}, // Action places a city
      {cardName: CardName.NOCTIS_CITY, expected: 10}, // Custom code
      {cardName: CardName.PIONEER_SETTLEMENT, expected: 0}, // A colony isn't a tile
      {cardName: CardName.ANTS, expected: 0},
    ] as const) {
      it('workers pay for cards that place tiles ' + JSON.stringify(run), () => {
        hardHat.resourceCount = 1;
        expect(hardHat.getCardDiscount(player, newCard(run.cardName) as IProjectCard)).eq(run.expected);
      });
    }

    it('a special tile earns a worker even on a bonus space', () => {
      const bonus = game.board.getAvailableSpacesOnLand(player).find((s) => s.bonus.length > 0)!;
      game.addTile(player, bonus, {tileType: TileType.NATURAL_PRESERVE});
      runAllActions(game);
      expect(hardHat.resourceCount).eq(1);
    });

    it('a special tile on a space with no bonus earns 2 workers (Leo\'s ruling, 2026-12-15)', () => {
      const plain = game.board.getAvailableSpacesOnLand(player).find((s) => s.bonus.length === 0)!;
      game.addTile(player, plain, {tileType: TileType.NATURAL_PRESERVE});
      runAllActions(game);
      expect(hardHat.resourceCount).eq(2);
    });

    it('other players\' tiles, colony spaces and tiles off Mars earn nothing', () => {
      const plain = game.board.getAvailableSpacesOnLand(other).find((s) => s.bonus.length === 0)!;
      addCity(other, plain.id);
      runAllActions(game);
      expect(hardHat.resourceCount).eq(0);

      const space = game.board.getAvailableSpacesOnLand(player).find((s) => s.bonus.length === 0)!;
      hardHat.onTilePlaced(player, player, space, BoardType.MOON);
      hardHat.onTilePlaced(player, player, {...space, spaceType: SpaceType.COLONY}, BoardType.MARS);
      expect(hardHat.resourceCount).eq(0);
    });

    it('workers pay 10 M€ each for the city, greenery and aquifer projects, and are spent', () => {
      hardHat.resourceCount = 2;
      const city = standardProject(game, CardName.CITY_STANDARD_PROJECT);
      expect(city.getAdjustedCost(player)).eq(5);
      const asteroid = standardProject(game, CardName.ASTEROID_STANDARD_PROJECT);
      expect(asteroid.getAdjustedCost(player)).eq(asteroid.cost);

      hardHat.onStandardProject(player, asteroid);
      expect(hardHat.resourceCount).eq(2);
      hardHat.onStandardProject(player, city);
      expect(hardHat.resourceCount).eq(0);
    });

    it('spends only as many workers as the cost needs', () => {
      hardHat.resourceCount = 5;
      const cheap = fakeCard({name: 'cheap city' as CardName, cost: 8, behavior: {city: {}}});
      expect(player.getCardCost(cheap)).eq(0);
      hardHat.onCardPlayed(player, cheap);
      expect(hardHat.resourceCount).eq(4);
    });

    it('cards that place no tile get no discount and spend no workers', () => {
      hardHat.resourceCount = 2;
      const card = fakeCard({name: 'no tile' as CardName, cost: 20});
      expect(player.getCardCost(card)).eq(20);
      hardHat.onCardPlayed(player, card);
      expect(hardHat.resourceCount).eq(2);
    });
  });

  describe('Chance Synergetics', () => {
    let chance: ChanceSynergetics;
    let game: IGame;
    let player: TestPlayer;

    beforeEach(() => {
      chance = new ChanceSynergetics();
      [game, player] = withCorp(chance);
    });

    it('a playable event may be played now for 5 M€ less', () => {
      const event = fakeCard({name: 'cheap event' as CardName, type: CardType.EVENT, cost: 8});
      game.projectDeck.drawPile.push(event);
      player.megaCredits = 3;
      const options = cast(chance.action(player), OrOptions);
      expect(player.getCardCost(event)).eq(3);
      const play = cast(options.options[0].cb(), SelectProjectCardToPlay);
      expect(play.cards).deep.eq([event]);
      play.payAndPlay(event, Payment.of({megacredits: 3}));
      runAllActions(game);
      expect(player.megaCredits).eq(0);
      expect(chance.data.pending).is.undefined;
      // The discount was for that card only.
      expect(player.getCardCost(fakeCard({name: 'cheap event' as CardName, type: CardType.EVENT, cost: 8}))).eq(8);
    });

    it('a playable event may be discarded for 1 M€ instead', () => {
      const event = fakeCard({name: 'some event' as CardName, type: CardType.EVENT, cost: 5});
      game.projectDeck.drawPile.push(event);
      player.megaCredits = 10;
      const options = cast(chance.action(player), OrOptions);
      options.options[1].cb();
      expect(player.megaCredits).eq(11);
      expect(player.cardsInHand).not.includes(event);
      expect(game.projectDeck.discardPile).includes(event);
      expect(chance.data.pending).is.undefined;
    });

    it('an event that can\'t be played now is discarded for 1 M€ without asking', () => {
      const event = new InterstellarColonyShip(); // Needs 5 science tags.
      game.projectDeck.drawPile.push(event);
      player.megaCredits = 50;
      expect(chance.action(player)).is.undefined;
      expect(player.megaCredits).eq(51);
      expect(player.cardsInHand).not.includes(event);
      expect(game.projectDeck.discardPile).includes(event);
      expect(chance.data.pending).is.undefined;
    });

    it('does nothing when the deck is empty', () => {
      game.projectDeck.drawPile.length = 0;
      game.projectDeck.discardPile.length = 0;
      const mc = player.megaCredits;
      expect(chance.action(player)).is.undefined;
      expect(player.megaCredits).eq(mc);
    });
  });

  describe('MiMix', () => {
    let mimix: MiMix;
    let player: TestPlayer;

    beforeEach(() => {
      mimix = new MiMix();
      [, player] = withCorp(mimix);
    });

    it('needs 6 microbes, or a microbe and another microbe card, to act', () => {
      mimix.resourceCount = 5;
      expect(mimix.canAct(player)).is.false;
      mimix.resourceCount = 6;
      expect(mimix.canAct(player)).is.true;
      mimix.resourceCount = 1;
      player.playedCards.push(new Tardigrades());
      expect(mimix.canAct(player)).is.true;
    });

    it('6 microbes: +1 plant production (the only choice, so no question)', () => {
      mimix.resourceCount = 7;
      const plants = player.production.plants;
      expect(mimix.action(player)).is.undefined;
      expect(mimix.resourceCount).eq(1);
      expect(player.production.plants).eq(plants + 1);
    });

    it('moves any number of microbes to another microbe card', () => {
      const tardigrades = new Tardigrades();
      const ants = new Ants();
      player.playedCards.push(tardigrades, ants);
      mimix.resourceCount = 6;
      const options = cast(mimix.action(player), OrOptions);
      expect(options.options).to.have.length(2);
      const select = cast(options.options[1].cb(), SelectCard<IProjectCard>);
      expect(select.cards).to.have.members([tardigrades, ants]);
      const amount = cast(select.cb([ants]), SelectAmount);
      expect(amount.max).eq(6);
      amount.cb(4);
      expect(mimix.resourceCount).eq(2);
      expect(ants.resourceCount).eq(4);
    });

    it('greeneries by anyone add to its microbe production, collected in the production phase', () => {
      addGreenery(player);
      addGreenery(player);
      expect(mimix.data.production).eq(2);
      mimix.onProductionPhase(player);
      expect(mimix.resourceCount).eq(2);
      expect(player.getResourceCards(CardResource.MICROBE)).includes(mimix);
    });
  });
});
