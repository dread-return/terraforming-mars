import {expect} from 'chai';
import {testGame} from '../TestGame';
import {TestPlayer} from '../TestPlayer';
import {IGame} from '../../src/server/IGame';
import {cast} from '../../src/common/utils/utils';
import {addGreenery, addOcean, runAllActions, setTemperature} from '../TestingUtils';
import {Glaciers} from '../../src/server/boards/Glaciers';
import {OrOptions} from '../../src/server/inputs/OrOptions';
import {SelectSpace} from '../../src/server/inputs/SelectSpace';
import {BoardName} from '../../src/common/boards/BoardName';
import {Phase} from '../../src/common/Phase';
import {Game} from '../../src/server/Game';

describe('Glaciers on every map (Epic variant)', () => {
  let game: IGame;
  let player: TestPlayer;
  let player2: TestPlayer;

  /** A glacier next to one of player2's greeneries. */
  function glacierNextToPlayer2() {
    const glacier = addOcean(player);
    expect(glacier.tile?.frozen).is.true;
    const next = game.board.getAdjacentSpaces(glacier).find((s) => s.tile === undefined && s.spaceType === 'land');
    if (next !== undefined) {
      addGreenery(player2, next.id);
    }
    return {glacier, hasNeighbour: next !== undefined};
  }

  describe('option off', () => {
    it('oceans are never glaciers on Tharsis', () => {
      [game, player] = testGame(2);
      setTemperature(game, -20);
      expect(addOcean(player).tile?.frozen).is.undefined;
      expect(Glaciers.inPlay(game)).is.false;
    });
  });

  describe('Tharsis', () => {
    beforeEach(() => {
      [game, player, player2] = testGame(2, {epicGlaciers: true});
    });

    it('oceans placed below 0 °C are glaciers, from 0 °C they are water', () => {
      setTemperature(game, -2);
      expect(addOcean(player).tile?.frozen).is.true;
      setTemperature(game, 0);
      expect(addOcean(player).tile?.frozen).is.undefined;
    });

    it('a raise that ends above 0 °C melts a glacier', () => {
      setTemperature(game, -10);
      const {glacier, hasNeighbour} = glacierNextToPlayer2();
      setTemperature(game, 0);
      const tr = player.terraformRating;
      player.plants = 0;
      player2.plants = 0;
      game.increaseTemperature(player, 1);
      runAllActions(game);
      const select = cast(player.popWaitingFor(), SelectSpace);
      expect(select.spaces).deep.eq([glacier]);
      select.cb(glacier);
      expect(glacier.tile?.frozen).is.undefined;
      expect(game.getTemperature()).eq(2);
      expect(player.terraformRating).eq(tr + 1);
      expect(player.plants).eq(1);
      expect(player2.plants).eq(hasNeighbour ? 1 : 0);
    });

    it('a raise that ends at 0 °C melts nothing', () => {
      setTemperature(game, -10);
      addOcean(player);
      setTemperature(game, -2);
      game.increaseTemperature(player, 1);
      runAllActions(game);
      // Below 0 °C, the player is offered to melt instead: they raise.
      const choice = cast(player.popWaitingFor(), OrOptions);
      choice.options[0].cb();
      runAllActions(game);
      expect(game.getTemperature()).eq(0);
      // (Tharsis's 0 °C ocean bonus may be waiting; no melt is.)
      expect(game.meltCount).eq(0);
      expect(Glaciers.glaciers(game)).has.length(1);
    });

    it('below 0 °C, a raise may melt a glacier instead', () => {
      setTemperature(game, -10);
      const {glacier, hasNeighbour} = glacierNextToPlayer2();
      const tr = player.terraformRating;
      player.plants = 0;
      player2.plants = 0;
      game.increaseTemperature(player, 1);
      runAllActions(game);
      const choice = cast(player.popWaitingFor(), OrOptions);
      expect(choice.options).has.length(2);
      choice.options[1].cb();
      runAllActions(game);
      cast(player.popWaitingFor(), SelectSpace).cb(glacier);
      expect(game.getTemperature()).eq(-10);
      expect(player.terraformRating).eq(tr);
      expect(glacier.tile?.frozen).is.undefined;
      expect(player.plants).eq(1);
      expect(player2.plants).eq(hasNeighbour ? 1 : 0);
    });

    it('a 2-step raise can melt for each step taken below 0 °C', () => {
      setTemperature(game, -10);
      addOcean(player);
      addOcean(player);
      setTemperature(game, -4);
      const tr = player.terraformRating;
      game.increaseTemperature(player, 2);
      runAllActions(game);
      const choice = cast(player.popWaitingFor(), OrOptions);
      expect(choice.options).has.length(3);
      // Melt 1, raise 1.
      choice.options[1].cb();
      runAllActions(game);
      cast(player.popWaitingFor(), SelectSpace).cb(Glaciers.glaciers(game)[0]);
      runAllActions(game);
      expect(game.getTemperature()).eq(-2);
      expect(player.terraformRating).eq(tr + 1);
      expect(Glaciers.glaciers(game)).has.length(1);
    });

    it('only the steps taken below 0 °C can melt instead', () => {
      setTemperature(game, -10);
      addOcean(player);
      addOcean(player);
      setTemperature(game, -2);
      expect(Glaciers.meltInsteadChoices(player, 2)).eq(1);
    });

    it('no glaciers, no choice', () => {
      setTemperature(game, -10);
      game.increaseTemperature(player, 1);
      runAllActions(game);
      expect(player.popWaitingFor()).is.undefined;
      expect(game.getTemperature()).eq(-8);
    });

    it('still melts when the temperature is maxed', () => {
      setTemperature(game, -10);
      addOcean(player);
      setTemperature(game, game.max.temperature);
      game.increaseTemperature(player, 1);
      runAllActions(game);
      expect(player.popWaitingFor()).instanceOf(SelectSpace);
    });

    it('World Government Terraforming has no choice', () => {
      setTemperature(game, -10);
      addOcean(player);
      game.phase = Phase.SOLAR;
      expect(Glaciers.meltInsteadChoices(player, 1)).eq(0);
    });

    it('a melt is not an ocean placement', () => {
      setTemperature(game, -10);
      const glacier = addOcean(player);
      setTemperature(game, 0);
      const oceans = game.board.getOceanSpaces().length;
      game.increaseTemperature(player, 1);
      runAllActions(game);
      cast(player.popWaitingFor(), SelectSpace).cb(glacier);
      expect(game.board.getOceanSpaces()).has.length(oceans);
    });

    it('glaciers survive saving and loading', () => {
      setTemperature(game, -10);
      const glacier = addOcean(player);
      const restored = Game.deserialize(game.serialize());
      expect(restored.board.getSpaceOrThrow(glacier.id).tile?.frozen).is.true;
    });
  });

  it('works on the GIGA board (1 °C steps)', () => {
    [game, player] = testGame(2, {epicGlaciers: true, boardName: BoardName.GIGA});
    setTemperature(game, -5);
    expect(addOcean(player).tile?.frozen).is.true;
    setTemperature(game, -1);
    expect(Glaciers.meltInsteadChoices(player, 1)).eq(1);
    setTemperature(game, 0);
    game.increaseTemperature(player, 1);
    runAllActions(game);
    expect(game.getTemperature()).eq(1);
    expect(player.popWaitingFor()).instanceOf(SelectSpace);
  });

  it('Legacy of Mars, Mars: keeps its own glaciers and adds the melt-instead choice', () => {
    [game, player] = testGame(2, {epicGlaciers: true, boardName: BoardName.LEGACY_MARS});
    expect(Glaciers.epicVariant(game)).is.false;
    setTemperature(game, -10);
    addOcean(player);
    expect(Glaciers.meltInsteadChoices(player, 1)).eq(1);
  });

  it('not on Ganymede or Proxima', () => {
    [game, player] = testGame(2, {epicGlaciers: true, boardName: BoardName.LEGACY_GANYMEDE});
    expect(Glaciers.epicVariant(game)).is.false;
    expect(Glaciers.meltInsteadChoices(player, 1)).eq(0);
    [game, player] = testGame(2, {epicGlaciers: true, boardName: BoardName.LEGACY_PROXIMA});
    expect(Glaciers.epicVariant(game)).is.false;
    expect(Glaciers.inPlay(game)).is.false;
  });
});
