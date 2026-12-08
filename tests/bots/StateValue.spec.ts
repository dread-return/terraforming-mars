import {expect} from 'chai';
import {testGame} from '../TestGame';
import {
  WEIGHTS, annuity, cardValue, expectedLength, generationsLeft, handValue, inOvertime, playableCards, playerValue,
  relativeValue, stockFactor, trValue, vpValue,
} from '../../src/server/bots/StateValue';
import {Capital} from '../../src/server/cards/base/Capital';
import {SpaceElevator} from '../../src/server/cards/base/SpaceElevator';
import {Tardigrades} from '../../src/server/cards/base/Tardigrades';
import {KuiperCooperative} from '../../src/server/cards/promo/KuiperCooperative';
import * as StateValueV1 from '../../src/server/bots/StateValueV1';
import {setOxygenLevel, setTemperature, maxOutOceans} from '../TestingUtils';

describe('StateValue', () => {
  it('more production is worth more, and more so early in the game', () => {
    const [game, player] = testGame(2);
    const before = playerValue(game, player);
    player.production.add('megacredits', 3);
    const early = playerValue(game, player) - before;
    expect(early).gt(0);

    const [lateGame, latePlayer] = testGame(2);
    setOxygenLevel(lateGame, 12);
    setTemperature(lateGame, 4);
    maxOutOceans(latePlayer);
    const lateBefore = playerValue(lateGame, latePlayer);
    latePlayer.production.add('megacredits', 3);
    expect(playerValue(lateGame, latePlayer) - lateBefore).lt(early);
  });

  it('values follow the strategy guides: 1 M€ production about 5 early, a TR about 8-10, a VP 4 then 8', () => {
    const [game] = testGame(2);
    const left = generationsLeft(game);
    expect(annuity(left - 1)).within(4.5, 6);
    expect(trValue(game)).within(8, 10.5);
    expect(vpValue(game)).within(4, 4.5);
    // The last generation: income is worthless, a VP is worth 8, so a TR is too.
    expect(annuity(0)).eq(0);
    expect(vpValue(game, 1)).eq(8);
    expect(trValue(game, 1)).eq(8);
  });

  it('M€ the cards in hand will need is worth exactly that', () => {
    const [game, player] = testGame(2);
    // A hand that costs more than all the money still to come.
    for (let i = 0; i < 8; i++) {
      player.cardsInHand.push(new Capital(), new SpaceElevator());
    }
    const before = playerValue(game, player);
    player.megaCredits += 10;
    expect(playerValue(game, player)).closeTo(before + 10, 1e-9);
  });

  it('spare M€ that the hand cannot use is worth what a standard project turns it into', () => {
    const [game, player] = testGame(2);
    const before = playerValue(game, player);
    player.megaCredits += 15;
    const gain = playerValue(game, player) - before;
    // About a TR (a standard project's worth), less than face value.
    expect(gain).closeTo(trValue(game), 1e-9);
    expect(gain).lt(15);
    expect(gain).gt(15 * WEIGHTS.stockAtEnd);
  });

  it('M€ left in the last generation is worth little, so a standard project beats keeping it', () => {
    expect(stockFactor(5)).eq(1);
    expect(stockFactor(1)).eq(WEIGHTS.stockAtEnd);
    expect(stockFactor(2)).within(WEIGHTS.stockAtEnd, 1);

    const [game, player] = testGame(2);
    setOxygenLevel(game, 13);
    setTemperature(game, 8);
    maxOutOceans(player);
    expect(generationsLeft(game)).eq(1);
    for (let i = 0; i < 4; i++) {
      player.cardsInHand.push(new Capital());
    }
    player.megaCredits = 30;
    const before = playerValue(game, player);
    // The asteroid standard project: 14 M€ for a TR.
    player.megaCredits -= 14;
    player.increaseTerraformRating();
    expect(playerValue(game, player)).gt(before);
  });

  it('heat stops counting as terraforming once the temperature is maxed', () => {
    const [game, player] = testGame(2);
    const before = playerValue(game, player);
    player.heat += 8;
    const open = playerValue(game, player) - before;
    expect(open).gt(5);

    setTemperature(game, 8);
    const maxedBefore = playerValue(game, player);
    player.heat += 8;
    expect(playerValue(game, player) - maxedBefore).lt(1);
  });

  it('plants keep their greenery VP after oxygen is maxed, but lose the TR', () => {
    const [game, player] = testGame(2);
    const before = playerValue(game, player);
    player.plants += 8;
    const open = playerValue(game, player) - before;

    setOxygenLevel(game, 14);
    const maxedBefore = playerValue(game, player);
    player.plants += 8;
    const maxed = playerValue(game, player) - maxedBefore;
    expect(maxed).gt(0);
    expect(maxed).lt(open);
  });

  it('terraforming shortens the game', () => {
    const [game] = testGame(2);
    const start = generationsLeft(game);
    setOxygenLevel(game, 14);
    setTemperature(game, 8);
    expect(generationsLeft(game)).lt(start);
    expect(generationsLeft(game)).gte(1);
  });

  it('resources that pay for things are worth what they pay, and little in the last generation', () => {
    const [game, player] = testGame(2);
    const kuiper = new KuiperCooperative();
    player.playCorporationCard(kuiper);
    kuiper.resourceCount = 0;
    const before = playerValue(game, player);
    kuiper.resourceCount = 10;
    // A Kuiper asteroid pays 1 M€ towards an asteroid or aquifer project.
    expect(playerValue(game, player) - before).closeTo(10, 1e-9);

    setOxygenLevel(game, 13);
    setTemperature(game, 8);
    maxOutOceans(player);
    kuiper.resourceCount = 0;
    const lateBefore = playerValue(game, player);
    kuiper.resourceCount = 10;
    expect(playerValue(game, player) - lateBefore).closeTo(10 * WEIGHTS.stockAtEnd, 1e-9);
  });

  it('past its usual length, a step that ends the game is worth more to everyone', () => {
    const [game, player] = testGame(2);
    game.generation = Math.ceil(expectedLength(game) + WEIGHTS.lengthSlack);
    expect(inOvertime(game)).is.true;
    const before = relativeValue(game, player);
    setOxygenLevel(game, 1);
    expect(relativeValue(game, player) - before).closeTo(WEIGHTS.overtimeStep, 1e-9);

    const [early, earlyPlayer] = testGame(2);
    expect(inOvertime(early)).is.false;
    const left = generationsLeft(early);
    const earlyBefore = relativeValue(early, earlyPlayer, left);
    setOxygenLevel(early, 1);
    expect(relativeValue(early, earlyPlayer, left)).closeTo(earlyBefore, 1e-9);
  });

  it('a slow table never expects a game much longer than usual', () => {
    const [game] = testGame(2);
    const length = expectedLength(game);
    game.generation = 4;
    setOxygenLevel(game, 1);
    // Barely any progress: the pace alone would predict dozens of generations.
    expect(generationsLeft(game)).lte(length + WEIGHTS.lengthSlack - 3);
    game.generation = 20;
    expect(generationsLeft(game)).eq(1);
  });

  it('counts the Moon rates when the Moon has to be finished', () => {
    const [moon, moonPlayer] = testGame(2, {moonExpansion: true, requiresMoonTrackCompletion: true});
    const [plain] = testGame(2, {moonExpansion: true});
    expect(expectedLength(moon)).gt(expectedLength(plain));

    setOxygenLevel(moon, 14);
    setTemperature(moon, 8);
    maxOutOceans(moonPlayer);
    // Mars is done but the Moon isn't: this is not the last generation.
    expect(generationsLeft(moon)).gt(1);
  });

  it('cards beyond what the player can afford to play are worth only selling them', () => {
    const [game, player] = testGame(2);
    const left = generationsLeft(game);
    const playable = playableCards(player, left);
    for (let i = 0; i < Math.ceil(playable) + 5; i++) {
      player.cardsInHand.push(new Tardigrades());
    }
    const before = handValue(game, player, left);
    player.cardsInHand.push(new Tardigrades());
    expect(handValue(game, player, left) - before).closeTo(WEIGHTS.cardFloor, 1e-9);
    expect(before).lt(player.cardsInHand.length * cardValue(game, left));
  });

  it('games with more players are expected to be shorter', () => {
    const [twoPlayers] = testGame(2);
    const [fivePlayers] = testGame(5);
    expect(expectedLength(fivePlayers)).lt(expectedLength(twoPlayers));
  });

  it('a fast table is expected to finish sooner than a slow one', () => {
    const [fast] = testGame(2);
    const [slow] = testGame(2);
    fast.generation = 4;
    slow.generation = 4;
    setOxygenLevel(fast, 14);
    setTemperature(fast, -10);
    setOxygenLevel(slow, 6);
    expect(generationsLeft(fast)).lt(generationsLeft(slow));
  });

  it('a card in hand is worth its price early and little more than selling it at the end', () => {
    const [game] = testGame(2);
    expect(cardValue(game, 8)).eq(4);
    expect(cardValue(game, 1)).lt(2);
    const [threePlayers] = testGame(3);
    expect(cardValue(threePlayers, 8)).eq(3);
  });

  it('an opponent gaining counts against the player, less so with more opponents', () => {
    const [game, player, opponent] = testGame(2);
    const before = relativeValue(game, player);
    opponent.megaCredits += 20;
    const twoPlayers = before - relativeValue(game, player);
    expect(twoPlayers).gt(0);

    const [big, me, other] = testGame(4);
    const bigBefore = relativeValue(big, me);
    other.megaCredits += 20;
    expect(bigBefore - relativeValue(big, me)).lt(twoPlayers);
  });

  it('the first model is still there to compare against', () => {
    const [game, player] = testGame(2);
    expect(StateValueV1.relativeValue(game, player)).to.be.a('number');
    expect(StateValueV1.generationsLeft(game)).gte(1);
  });
});
