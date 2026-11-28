import {expect} from 'chai';
import {testGame} from '../TestGame';
import {
  annuity, cardValue, expectedLength, generationsLeft, playerValue, relativeValue, trValue, vpValue,
} from '../../src/server/bots/StateValue';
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

  it('more M€ is worth exactly that', () => {
    const [game, player] = testGame(2);
    const before = playerValue(game, player);
    player.megaCredits += 10;
    expect(playerValue(game, player)).closeTo(before + 10, 1e-9);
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
    setOxygenLevel(fast, 8);
    setOxygenLevel(slow, 2);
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
