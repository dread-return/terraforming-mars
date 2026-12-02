import {expect} from 'chai';
import {DEFAULT_GAME_OPTIONS} from '@/server/game/GameOptions';
import {LegacyMarsBoard} from '@/server/boards/LegacyMarsBoard';
import {SeededRandom} from '@/common/utils/Random';
import {SpaceType} from '@/common/boards/SpaceType';
import {SpaceBonus} from '@/common/boards/SpaceBonus';
import {BoardName} from '@/common/boards/BoardName';
import {LEGACY_SLOTS} from '@/common/boards/legacyMaps';
import {TileType} from '@/common/TileType';
import {testGame} from '../TestGame';
import {TestPlayer} from '../TestPlayer';
import {IGame} from '@/server/IGame';
import {addOcean, runAllActions, setOxygenLevel, setTemperature} from '../TestingUtils';
import {cast} from '@/common/utils/utils';
import {SelectSpace} from '@/server/inputs/SelectSpace';
import {Glaciers} from '@/server/boards/Glaciers';
import {Algae} from '@/server/cards/base/Algae';
import {Lichen} from '@/server/cards/base/Lichen';
import {Game} from '@/server/Game';
import {SelectPaymentDeferred} from '@/server/deferredActions/SelectPaymentDeferred';

describe('LegacyMarsBoard', () => {
  const board = LegacyMarsBoard.newInstance(DEFAULT_GAME_OPTIONS, new SeededRandom(0));
  const mars = board.spaces.filter((s) => s.spaceType !== SpaceType.COLONY);

  it('has the standard 61-space shape with 18 ocean areas', () => {
    expect(mars).has.length(61);
    expect(board.getSpaces(SpaceType.OCEAN)).has.length(18);
    expect(board.noctisCitySpaceId).is.undefined;
  });

  it('matches some printed spaces', () => {
    expect(board.getSpaceOrThrow('04').bonus).deep.eq([SpaceBonus.OCEAN]);
    expect(board.getSpaceOrThrow('05').bonus).deep.eq([SpaceBonus.OCEAN]);
    expect(board.getSpaceOrThrow('06').spaceType).eq(SpaceType.OCEAN);
    expect(board.getSpaceOrThrow('06').bonus).deep.eq([SpaceBonus.DRAW_CARD, SpaceBonus.STEEL]);
    // The first space of the 6th row: a card, a plant and a steel.
    expect(board.getSpaceOrThrow('38').bonus).deep.eq([SpaceBonus.DRAW_CARD, SpaceBonus.PLANT, SpaceBonus.STEEL]);
    expect(board.getSpaceOrThrow('63').bonus).deep.eq([SpaceBonus.PLANT]);
  });

  it('deals the space-area bonuses to the off-Mars spaces at random', () => {
    const options = {...DEFAULT_GAME_OPTIONS, expansions: {...DEFAULT_GAME_OPTIONS.expansions, venus: true, promo: true, pathfinders: true}};
    const signature = (seed: number) => {
      const b = LegacyMarsBoard.newInstance(options, new SeededRandom(seed));
      const offMars = b.spaces.filter((s) => s.spaceType === SpaceType.COLONY);
      // Ganymede, Phobos, Stanford Torus, 4 Venus cities, 3 Pathfinders spaces (Venera Base also
      // needs Turmoil): 10 spaces for 8 bonuses.
      expect(offMars).has.length(10);
      // The 8 printed bonuses (one of them, the rocket, is empty) are all dealt out once.
      const dealt = offMars.map((s) => s.bonus.join(',')).filter((x) => x !== '').sort();
      const printed = (LEGACY_SLOTS[BoardName.LEGACY_MARS] ?? []).map((bonus) => bonus.join(',')).filter((x) => x !== '').sort();
      expect(dealt).deep.eq(printed);
      return offMars.map((s) => s.id + ':' + s.bonus.join(',')).join(' ');
    };
    expect(signature(0.1)).not.eq(signature(0.7));
  });

  it('keeps the north pole ocean spaces when shuffled', () => {
    const shuffled = LegacyMarsBoard.newInstance({...DEFAULT_GAME_OPTIONS, shuffleMapOption: true}, new SeededRandom(3));
    expect(shuffled.getSpaceOrThrow('04').bonus).deep.eq([SpaceBonus.OCEAN]);
    expect(shuffled.getSpaceOrThrow('05').bonus).deep.eq([SpaceBonus.OCEAN]);
    expect(shuffled.getSpaces(SpaceType.OCEAN)).has.length(18);
  });

  describe('in a game', () => {
    let game: IGame;
    let player: TestPlayer;
    let player2: TestPlayer;

    beforeEach(() => {
      [game, player, player2] = testGame(2, {boardName: BoardName.LEGACY_MARS});
    });

    it('has its own tracks', () => {
      expect(game.getOxygenLevel()).eq(2);
      expect(game.getTemperature()).eq(-30);
      expect(game.max.oceans).eq(15);
      expect(game.max.oxygenMin).eq(2);
    });

    it('reads temperature requirements along the track', () => {
      // Lichen needs -24 °C: 3 of 19 steps.
      const lichen = new Lichen();
      setTemperature(game, -26);
      expect(lichen.canPlay(player)).is.not.true;
      setTemperature(game, -24);
      expect(lichen.canPlay(player)).is.true;
      // Oxygen 2% is the start of the track, which reads as 0%.
      setOxygenLevel(game, 2);
      expect(game.getOxygenLevel()).eq(2);
    });

    it('reads ocean requirements as a fraction of 15', () => {
      // Algae needs 5 of 9 oceans: 8.33 of 15, so 9 oceans.
      const algae = new Algae();
      for (let i = 0; i < 8; i++) {
        addOcean(player);
      }
      expect(algae.canPlay(player)).is.not.true;
      addOcean(player);
      expect(algae.canPlay(player)).is.true;
    });

    it('places glaciers below 0 °C and water from 0 °C', () => {
      const glacier = addOcean(player);
      expect(glacier.tile?.tileType).eq(TileType.OCEAN);
      expect(glacier.tile?.frozen).is.true;
      setTemperature(game, 0);
      const water = addOcean(player);
      expect(water.tile?.frozen).is.undefined;
      // Both count as oceans.
      expect(game.board.getOceanSpaces()).has.length(2);
    });

    it('melts a glacier when the temperature reaches 0 °C, then every second raise', () => {
      const glacier = addOcean(player);
      addOcean(player);
      addOcean(player);
      // An owned tile next to the glacier.
      const neighbour = game.board.getAdjacentSpaces(glacier).find((s) => s.tile === undefined && s.spaceType === SpaceType.LAND);
      if (neighbour === undefined) {
        throw new Error('No empty land next to the glacier');
      }
      game.simpleAddTile(player2, neighbour, {tileType: TileType.GREENERY});
      runAllActions(game);
      player.popWaitingFor();

      setTemperature(game, -2);
      player.plants = 0;
      player2.plants = 0;
      game.increaseTemperature(player, 1);
      runAllActions(game);
      const selectSpace = cast(player.popWaitingFor(), SelectSpace);
      expect(selectSpace.spaces).has.length(3);
      selectSpace.cb(glacier);
      expect(glacier.tile?.frozen).is.undefined;
      expect(player.plants).eq(1);
      expect(player2.plants).eq(1);
      expect(Glaciers.glaciers(game)).has.length(2);

      // +2 °C: no melt.
      game.increaseTemperature(player, 1);
      runAllActions(game);
      expect(player.popWaitingFor()).is.undefined;

      // +4 °C: melt.
      game.increaseTemperature(player, 1);
      runAllActions(game);
      expect(cast(player.popWaitingFor(), SelectSpace).spaces).has.length(2);
    });

    it('does not melt below 0 °C', () => {
      addOcean(player);
      setTemperature(game, -10);
      game.increaseTemperature(player, 2);
      runAllActions(game);
      expect(player.popWaitingFor()).is.undefined;
      expect(game.meltCount).eq(0);
    });

    it('still melts when the temperature is maxed', () => {
      addOcean(player);
      setTemperature(game, 8);
      game.increaseTemperature(player, 1);
      runAllActions(game);
      expect(cast(player.popWaitingFor(), SelectSpace).spaces).has.length(1);
      expect(game.getTemperature()).eq(8);
    });

    it('charges the printed cost for the north pole oceans', () => {
      expect(game.board.oceanBonusCost(game.board.getSpaceOrThrow('04'))).eq(10);
      expect(game.board.oceanBonusCost(game.board.getSpaceOrThrow('05'))).eq(8);
      player.megaCredits = 20;
      game.addTile(player, game.board.getSpaceOrThrow('05'), {tileType: TileType.CITY});
      const payment = game.deferredActions.peek();
      expect(payment).instanceOf(SelectPaymentDeferred);
      expect(cast(payment, SelectPaymentDeferred).amount).eq(8);
    });

    it('serializes glaciers and the melt count', () => {
      const glacier = addOcean(player);
      game.meltCount = 3;
      const restored = Game.deserialize(game.serialize());
      expect(restored.board.getSpaceOrThrow(glacier.id).tile?.frozen).is.true;
      expect(restored.meltCount).eq(3);
      expect(restored.getOxygenLevel()).eq(2);
    });
  });
});
