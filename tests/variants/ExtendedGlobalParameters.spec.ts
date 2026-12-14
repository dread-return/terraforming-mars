import {expect} from 'chai';
import {testGame} from '../TestGame';
import {TestPlayer} from '../TestPlayer';
import {IGame} from '../../src/server/IGame';
import {Game} from '../../src/server/Game';
import {cast} from '../../src/common/utils/utils';
import {maxOutOceans, runAllActions, setOxygenLevel, setTemperature} from '../TestingUtils';
import {PlaceOceanTile} from '../../src/server/deferredActions/PlaceOceanTile';
import {SelectSpace} from '../../src/server/inputs/SelectSpace';
import {AquiferStandardProject} from '../../src/server/cards/base/standardProjects/AquiferStandardProject';
import {IceAsteroid} from '../../src/server/cards/base/IceAsteroid';
import {BlueMars} from '../../src/server/cards/idesofmars/BlueMars';
import {ArcticAlgae} from '../../src/server/cards/base/ArcticAlgae';
import {Helion} from '../../src/server/cards/corporation/Helion';
import {ExtendedGlobalParameters} from '../../src/server/variants/ExtendedGlobalParameters';
import {BoardName} from '../../src/common/boards/BoardName';
import {MAX_OCEAN_TILES, MAX_OCEAN_TILES_GIGA} from '../../src/common/constants';
import {TileType} from '../../src/common/TileType';
import {gameOptionsFromConfig} from '../../src/server/game/GameOptionsFromConfig';
import {baseConfig} from '../../src/tools/botGameConfig';

describe('ExtendedGlobalParameters', () => {
  let game: IGame;
  let player: TestPlayer;
  let player2: TestPlayer;

  function placeOcean(p: TestPlayer = player): SelectSpace | undefined {
    game.defer(new PlaceOceanTile(p));
    runAllActions(game);
    const input = p.popWaitingFor();
    return input === undefined ? undefined : cast(input, SelectSpace);
  }

  describe('option off', () => {
    beforeEach(() => {
      [game, player, player2] = testGame(2);
    });

    it('places no ocean past the maximum', () => {
      maxOutOceans(player);
      expect(placeOcean()).is.undefined;
      expect(game.board.getOceanSpaces()).has.length(MAX_OCEAN_TILES);
    });

    it('heat is not M€, even at maximum temperature', () => {
      setTemperature(game, game.max.temperature);
      player.heat = 5;
      expect(player.canUseHeatAsMegaCredits).is.false;
      expect(player.spendableMegacredits()).eq(player.megaCredits);
    });
  });

  describe('option on', () => {
    beforeEach(() => {
      [game, player, player2] = testGame(2, {extraOceans: true, heatAtMaxTemperature: true});
    });

    it('oceans below the maximum work as usual', () => {
      const tr = player.terraformRating;
      const selectSpace = placeOcean();
      expect(selectSpace).is.not.undefined;
      selectSpace!.cb(selectSpace!.spaces[0]);
      expect(player.terraformRating).eq(tr + 1);
    });

    it('places an extra ocean past the maximum, with no TR', () => {
      maxOutOceans(player);
      const tr = player.terraformRating;
      const selectSpace = placeOcean();
      expect(selectSpace).is.not.undefined;
      expect(JSON.stringify(selectSpace!.title)).to.contain('extra ocean');
      selectSpace!.cb(selectSpace!.spaces[0]);
      runAllActions(game);
      expect(game.board.getOceanSpaces()).has.length(MAX_OCEAN_TILES + 1);
      expect(player.terraformRating).eq(tr);
      expect(game.marsIsTerraformed()).is.false; // temperature and oxygen aren't maxed
      expect(game.canAddOcean()).is.false;
    });

    it('extra oceans keep their adjacency bonus and ocean effects', () => {
      maxOutOceans(player);
      player2.playedCards.push(new ArcticAlgae());
      const selectSpace = placeOcean()!;
      const nextToOcean = selectSpace.spaces.find((space) =>
        game.board.getAdjacentSpaces(space).some((s) => s.tile?.tileType === TileType.OCEAN));
      expect(nextToOcean).is.not.undefined;
      player.megaCredits = 0;
      player2.plants = 0;
      selectSpace.cb(nextToOcean!);
      runAllActions(game);
      expect(player.megaCredits).is.greaterThanOrEqual(2);
      expect(player2.plants).eq(2);
    });

    it('stops when the ocean spaces run out', () => {
      maxOutOceans(player);
      while (game.board.getAvailableSpacesForOcean(player).length > 0) {
        game.addOcean(player, game.board.getAvailableSpacesForOcean(player)[0]);
      }
      expect(game.board.getOceanSpaces().length).is.greaterThan(MAX_OCEAN_TILES);
      expect(game.board.getAvailableSpacesForOcean(player)).is.empty;
      expect(placeOcean()).is.undefined;
      expect(ExtendedGlobalParameters.maxOceansWarning(player)).eq('maxoceans');
    });

    it('Ice Asteroid places 2 extra oceans', () => {
      maxOutOceans(player);
      const card = new IceAsteroid();
      expect(card.canPlay(player)).is.true;
      expect(card.warnings.has('extraoceans')).is.true;
      const tr = player.terraformRating;
      card.play(player);
      runAllActions(game);
      cast(player.popWaitingFor(), SelectSpace).cb(game.board.getAvailableSpacesForOcean(player)[0]);
      runAllActions(game);
      cast(player.popWaitingFor(), SelectSpace).cb(game.board.getAvailableSpacesForOcean(player)[0]);
      runAllActions(game);
      expect(game.board.getOceanSpaces()).has.length(MAX_OCEAN_TILES + 2);
      expect(player.terraformRating).eq(tr);
    });

    it('Aquifer stays usable and warns that the ocean is an extra one', () => {
      maxOutOceans(player);
      const aquifer = new AquiferStandardProject();
      player.megaCredits = 18;
      expect(aquifer.canAct(player)).is.true;
      expect(aquifer.warnings.has('extraoceans')).is.true;
      expect(aquifer.warnings.has('maxoceans')).is.false;
    });

    it('Blue Mars still raises TR instead', () => {
      maxOutOceans(player);
      player.playedCards.push(new BlueMars());
      const tr = player.terraformRating;
      expect(placeOcean()).is.undefined;
      expect(player.terraformRating).eq(tr + 1);
      expect(game.board.getOceanSpaces()).has.length(MAX_OCEAN_TILES);
    });

    it('extra oceans still count as maxed oceans for the end of the game', () => {
      maxOutOceans(player);
      placeOcean()!.cb(game.board.getAvailableSpacesForOcean(player)[0]);
      setTemperature(game, game.max.temperature);
      setOxygenLevel(game, game.max.oxygen);
      expect(game.marsIsTerraformed()).is.true;
    });

    it('heat becomes M€ for everyone once the temperature is maxed', () => {
      player.heat = 5;
      player.megaCredits = 3;
      expect(player.canUseHeatAsMegaCredits).is.false;
      setTemperature(game, game.max.temperature);
      expect(player.canUseHeatAsMegaCredits).is.true;
      expect(player2.canUseHeatAsMegaCredits).is.true;
      expect(player.spendableMegacredits()).eq(8);
      expect(player.paymentOptionsForCard(new IceAsteroid()).heat).is.true;
    });

    it('the heat rule is not saved as a Helion flag', () => {
      setTemperature(game, game.max.temperature);
      expect(player.serialize().canUseHeatAsMegaCredits).is.false;
      const restored = Game.deserialize(game.serialize());
      expect(restored.getPlayerById(player.id).canUseHeatAsMegaCredits).is.true;
    });

    it('Helion keeps its own flag', () => {
      player.playCorporationCard(new Helion());
      expect(player.canUseHeatAsMegaCredits).is.true;
      expect(player.serialize().canUseHeatAsMegaCredits).is.true;
    });
  });

  it('works on the GIGA board', () => {
    [game, player] = testGame(2, {extraOceans: true, heatAtMaxTemperature: true, boardName: BoardName.GIGA});
    maxOutOceans(player, MAX_OCEAN_TILES_GIGA);
    const tr = player.terraformRating;
    placeOcean()!.cb(game.board.getAvailableSpacesForOcean(player)[0]);
    expect(game.board.getOceanSpaces()).has.length(MAX_OCEAN_TILES_GIGA + 1);
    expect(player.terraformRating).eq(tr);
    setTemperature(game, game.max.temperature);
    expect(player.canUseHeatAsMegaCredits).is.true;
  });
  describe('the two halves are separate options', () => {
    it('extra oceans only: no heat as M€', () => {
      [game, player] = testGame(2, {extraOceans: true});
      maxOutOceans(player);
      const tr = player.terraformRating;
      placeOcean()!.cb(game.board.getAvailableSpacesForOcean(player)[0]);
      expect(game.board.getOceanSpaces()).has.length(MAX_OCEAN_TILES + 1);
      expect(player.terraformRating).eq(tr);
      setTemperature(game, game.max.temperature);
      expect(player.canUseHeatAsMegaCredits).is.false;
    });

    it('heat as M€ only: no extra oceans', () => {
      [game, player] = testGame(2, {heatAtMaxTemperature: true});
      maxOutOceans(player);
      expect(placeOcean()).is.undefined;
      expect(game.board.getOceanSpaces()).has.length(MAX_OCEAN_TILES);
      setTemperature(game, game.max.temperature);
      expect(player.canUseHeatAsMegaCredits).is.true;
    });

    it('a game saved with the old combined option gets both', () => {
      [game, player] = testGame(2);
      const serialized = game.serialize();
      const options = serialized.gameOptions as typeof serialized.gameOptions & {extendedGlobalParameters?: boolean};
      delete (options as Partial<typeof options>).extraOceans;
      delete (options as Partial<typeof options>).heatAtMaxTemperature;
      options.extendedGlobalParameters = true;
      const restored = Game.deserialize(serialized);
      expect(restored.gameOptions.extraOceans).is.true;
      expect(restored.gameOptions.heatAtMaxTemperature).is.true;
      expect('extendedGlobalParameters' in restored.gameOptions).is.false;
    });

    it('the old combined option in a new game config turns on both', () => {
      const options = gameOptionsFromConfig({...baseConfig(2), extendedGlobalParameters: true}, BoardName.THARSIS);
      expect(options.extraOceans).is.true;
      expect(options.heatAtMaxTemperature).is.true;
    });
  });
});
