import {expect} from 'chai';
import {DEFAULT_GAME_OPTIONS} from '@/server/game/GameOptions';
import {LegacyGanymedeBoard} from '@/server/boards/LegacyGanymedeBoard';
import {SeededRandom} from '@/common/utils/Random';
import {SpaceType} from '@/common/boards/SpaceType';
import {SpaceBonus} from '@/common/boards/SpaceBonus';
import {BoardName} from '@/common/boards/BoardName';
import {TileType} from '@/common/TileType';
import {testGame} from '../TestGame';
import {TestPlayer} from '../TestPlayer';
import {IGame} from '@/server/IGame';
import {runAllActions, setTemperature} from '../TestingUtils';
import {cast} from '@/common/utils/utils';
import {SelectSpace} from '@/server/inputs/SelectSpace';
import {Algae} from '@/server/cards/base/Algae';
import {Lichen} from '@/server/cards/base/Lichen';
import {PlaceOceanTile} from '@/server/deferredActions/PlaceOceanTile';
import {temperatureValues} from '@/common/boards/temperatureTrack';
import {Game} from '@/server/Game';
import {ArcticAlgae} from '@/server/cards/base/ArcticAlgae';

describe('LegacyGanymedeBoard', () => {
  const board = LegacyGanymedeBoard.newInstance(DEFAULT_GAME_OPTIONS, new SeededRandom(0));

  it('is all land: the whole surface is ice', () => {
    const moon = board.spaces.filter((s) => s.spaceType !== SpaceType.COLONY);
    expect(moon).has.length(61);
    expect(board.getSpaces(SpaceType.OCEAN)).is.empty;
    expect(board.getSpaceOrThrow('07').bonus).deep.eq([SpaceBonus.MEGACREDITS, SpaceBonus.MEGACREDITS, SpaceBonus.MEGACREDITS, SpaceBonus.STEEL]);
    expect(board.getSpaceOrThrow('63').bonus).is.empty;
  });

  describe('in a game', () => {
    let game: IGame;
    let player: TestPlayer;
    let player2: TestPlayer;

    beforeEach(() => {
      [game, player, player2] = testGame(2, {boardName: BoardName.LEGACY_GANYMEDE});
    });

    it('has its own tracks', () => {
      expect(game.getOxygenLevel()).eq(1);
      expect(game.getTemperature()).eq(-150);
      expect(game.max.oceans).eq(0);
      expect(temperatureValues(game.max)).has.length(47);
    });

    it('raises the temperature along its uneven track, with its bonuses', () => {
      const tr = player.terraformRating;
      game.increaseTemperature(player, 1);
      expect(game.getTemperature()).eq(-145);
      setTemperature(game, -105);
      game.increaseTemperature(player, 2);
      // -100 gives a TR and -96 a steel.
      expect(game.getTemperature()).eq(-96);
      expect(player.terraformRating).eq(tr + 1 + 2 + 1);
      expect(player.steel).eq(1);
      setTemperature(game, -60);
      game.increaseTemperature(player, 1);
      expect(game.getTemperature()).eq(-57);
      setTemperature(game, -30);
      game.increaseTemperature(player, 1);
      expect(game.getTemperature()).eq(-28);
    });

    it('reads temperature requirements by step', () => {
      // Lichen needs -24 °C: 3 of 19 steps, about 7.3 of Ganymede's 46.
      const lichen = new Lichen();
      setTemperature(game, -115);
      expect(lichen.canPlay(player)).is.not.true;
      setTemperature(game, -110);
      expect(lichen.canPlay(player)).is.true;
    });

    it('treats ocean requirements as met', () => {
      expect(new Algae().canPlay(player)).is.true;
    });

    it('melts any empty space from 0 °C', () => {
      const greenery = game.board.getSpaceOrThrow('30');
      game.simpleAddTile(player2, greenery, {tileType: TileType.GREENERY});
      setTemperature(game, -2);
      player.plants = 0;
      player2.plants = 0;
      game.increaseTemperature(player, 1);
      runAllActions(game);
      const selectSpace = cast(player.popWaitingFor(), SelectSpace);
      const target = game.board.getAdjacentSpaces(greenery).find((s) => s.tile === undefined && s.spaceType === SpaceType.LAND);
      if (target === undefined) {
        throw new Error('no space next to the greenery');
      }
      expect(selectSpace.spaces).includes(target);
      selectSpace.cb(target);
      expect(target.tile?.tileType).eq(TileType.OCEAN);
      expect(target.tile?.frozen).is.undefined;
      expect(player.plants).eq(1);
      expect(player2.plants).eq(1);
      expect(game.board.getOceanSpaces()).has.length(1);
    });

    it('melts a space instead of placing an ocean', () => {
      const tr = player.terraformRating;
      game.defer(new PlaceOceanTile(player));
      runAllActions(game);
      const selectSpace = cast(player.popWaitingFor(), SelectSpace);
      const space = selectSpace.spaces[0];
      selectSpace.cb(space);
      runAllActions(game);
      expect(space.tile?.tileType).eq(TileType.OCEAN);
      // Ganymede's melts are water, never glaciers, even far below 0 °C.
      expect(space.tile?.frozen).is.undefined;
      expect(player.terraformRating).eq(tr);
      expect(player.plants).eq(1);
    });

    it('placing an ocean (which melts a space) still triggers ocean effects', () => {
      player2.playedCards.push(new ArcticAlgae());
      player2.plants = 0;
      game.defer(new PlaceOceanTile(player));
      runAllActions(game);
      const selectSpace = cast(player.popWaitingFor(), SelectSpace);
      selectSpace.cb(selectSpace.spaces[0]);
      runAllActions(game);
      expect(player2.plants).eq(2);
    });

    it('a melt from raising the temperature is not an ocean placement', () => {
      player2.playedCards.push(new ArcticAlgae());
      player2.plants = 0;
      setTemperature(game, 0);
      game.increaseTemperature(player, 1);
      runAllActions(game);
      const selectSpace = cast(player.popWaitingFor(), SelectSpace);
      const space = selectSpace.spaces[0];
      selectSpace.cb(space);
      runAllActions(game);
      expect(space.tile?.tileType).eq(TileType.OCEAN);
      expect(player.plants).eq(1);
      expect(player2.plants).eq(0);
    });

    it('keeps melting after the track is maxed', () => {
      setTemperature(game, 2);
      game.increaseTemperature(player, 1);
      runAllActions(game);
      expect(player.popWaitingFor()).instanceOf(SelectSpace);
    });

    it('saves and loads the uneven temperature', () => {
      setTemperature(game, -57);
      const restored = Game.deserialize(game.serialize());
      expect(restored.getTemperature()).eq(-57);
      restored.increaseTemperature(restored.players[0], 1);
      expect(restored.getTemperature()).eq(-54);
    });
  });
});
