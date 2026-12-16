import {expect} from 'chai';
import {testGame} from '../TestGame';
import {TestPlayer} from '../TestPlayer';
import {IGame} from '../../src/server/IGame';
import {Game} from '../../src/server/Game';
import {SpaceWargames} from '../../src/server/cards/underworld/SpaceWargames';
import {ICard} from '../../src/server/cards/ICard';
import {formatMessage} from '../TestingUtils';

describe('Players\' order (pass order)', () => {
  let game: IGame;
  let ann: TestPlayer;
  let bob: TestPlayer;
  let cleo: TestPlayer;

  /** Everyone passes in `order`, which ends the generation. */
  function passInOrder(...order: Array<TestPlayer>) {
    const generation = game.generation;
    for (const p of order) {
      game.playerHasPassed(p);
    }
    game.playerIsFinishedTakingActions();
    expect(game.generation).eq(generation + 1);
  }

  function names(players: ReadonlyArray<{name: string}>) {
    return players.map((p) => p.name);
  }

  describe('option on', () => {
    beforeEach(() => {
      [game, ann, bob, cleo] = testGame(3, {passOrder: true});
    });

    it('generation 1 uses the seat order', () => {
      expect(names(game.playersInGenerationOrder)).deep.eq(names([ann, bob, cleo]));
    });

    it('next generation follows the passing order', () => {
      passInOrder(bob, ann, cleo);
      expect(game.first).eq(bob);
      expect(names(game.playersInGenerationOrder)).deep.eq(names([bob, ann, cleo]));

      passInOrder(cleo, bob, ann);
      expect(game.first).eq(cleo);
      expect(names(game.playersInGenerationOrder)).deep.eq(names([cleo, bob, ann]));
    });

    it('turns go round in that order, not round the table', () => {
      passInOrder(bob, ann, cleo);
      // Round the table, Cleo would follow Bob.
      game.activePlayer = bob;
      game.playerIsFinishedTakingActions();
      expect(game.activePlayer).eq(ann);
      game.playerIsFinishedTakingActions();
      expect(game.activePlayer).eq(cleo);
      game.playerIsFinishedTakingActions();
      expect(game.activePlayer).eq(bob);
    });

    it('skips players who have passed', () => {
      passInOrder(bob, ann, cleo);
      game.activePlayer = bob;
      game.playerHasPassed(ann);
      game.playerIsFinishedTakingActions();
      expect(game.activePlayer).eq(cleo);
    });

    it('logs the turn order', () => {
      passInOrder(bob, ann, cleo);
      const lines = game.gameLog.map((m) => formatMessage(m));
      expect(lines.some((l) => l.startsWith('Turn order this generation') && l.endsWith(`${bob.color}, ${ann.color}, ${cleo.color}`))).is.true;
    });

    it('Space Wargames still makes its owner first, the rest keep the passing order', () => {
      const card: ICard = new SpaceWargames();
      ann.playedCards.push(card);
      card.generationUsed = game.generation;
      passInOrder(cleo, bob, ann);
      expect(game.first).eq(ann);
      expect(names(game.playersInGenerationOrder)).deep.eq(names([ann, cleo, bob]));
    });

    it('a first-player override during the generation keeps the passing order behind', () => {
      passInOrder(cleo, bob, ann);
      game.overrideFirstPlayer(ann);
      expect(names(game.playersInGenerationOrder)).deep.eq(names([ann, cleo, bob]));
    });

    it('survives saving and loading, including across the production phase', () => {
      passInOrder(bob, ann, cleo);
      const restored = Game.deserialize(game.serialize());
      expect(names(restored.playersInGenerationOrder)).deep.eq(names([bob, ann, cleo]));
      expect(restored.first.name).eq(bob.name);

      // Pass order recorded but the new generation hasn't started: the current order stays.
      for (const p of [cleo, ann, bob]) {
        game.playerHasPassed(p);
      }
      (game as unknown as {lastPassOrder: Array<string>}).lastPassOrder = [cleo.id, ann.id, bob.id];
      const midway = Game.deserialize(game.serialize());
      expect(names(midway.playersInGenerationOrder)).deep.eq(names([bob, ann, cleo]));
    });
  });

  describe('option off', () => {
    beforeEach(() => {
      [game, ann, bob, cleo] = testGame(3);
    });

    it('the first player marker moves one seat', () => {
      passInOrder(cleo, bob, ann);
      expect(game.first).eq(bob);
      expect(names(game.playersInGenerationOrder)).deep.eq(names([bob, cleo, ann]));
      game.activePlayer = bob;
      game.playerIsFinishedTakingActions();
      expect(game.activePlayer).eq(cleo);
    });
  });

  it('2 players: whoever passed first goes first', () => {
    [game, ann, bob] = testGame(2, {passOrder: true});
    passInOrder(ann, bob);
    expect(game.first).eq(ann);
    passInOrder(ann, bob);
    expect(game.first).eq(ann);
    passInOrder(bob, ann);
    expect(game.first).eq(bob);
  });
});
