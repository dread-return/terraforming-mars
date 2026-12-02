import {expect} from 'chai';
import {DEFAULT_GAME_OPTIONS} from '@/server/game/GameOptions';
import {LegacyProximaBoard} from '@/server/boards/LegacyProximaBoard';
import {SeededRandom} from '@/common/utils/Random';
import {SpaceType} from '@/common/boards/SpaceType';
import {SpaceBonus} from '@/common/boards/SpaceBonus';
import {BoardName} from '@/common/boards/BoardName';
import {TileType} from '@/common/TileType';
import {CardName} from '@/common/cards/CardName';
import {proximaZone, PROXIMA_TILES_PER_ROW} from '@/common/boards/proxima';
import {testGame} from '../TestGame';
import {TestPlayer} from '../TestPlayer';
import {IGame} from '@/server/IGame';
import {runAllActions, setOxygenLevel} from '../TestingUtils';
import {cast} from '@/common/utils/utils';
import {SelectSpace} from '@/server/inputs/SelectSpace';
import {OrOptions} from '@/server/inputs/OrOptions';
import {SelectOption} from '@/server/inputs/SelectOption';
import {Payment} from '@/common/inputs/Payment';
import {Radiation} from '@/server/boards/Radiation';
import {Orbit} from '@/server/boards/Orbit';
import {Lichen} from '@/server/cards/base/Lichen';
import {ArcticAlgae} from '@/server/cards/base/ArcticAlgae';
import {ProtectionStandardProject} from '@/server/cards/base/standardProjects/ProtectionStandardProject';
import {PowerPlantStandardProject} from '@/server/cards/base/standardProjects/PowerPlantStandardProject';
import {TwilightFarming} from '@/server/cards/base/standardActions/TwilightFarming';
import {calculateVictoryPoints} from '@/server/game/calculateVictoryPoints';
import {Space} from '@/server/boards/Space';

describe('LegacyProximaBoard', () => {
  const board = LegacyProximaBoard.newInstance(DEFAULT_GAME_OPTIONS, new SeededRandom(0));
  const planet = board.spaces.filter((s) => s.spaceType !== SpaceType.COLONY);

  it('has 78 spaces in rows of 6 to 11 and back to 8', () => {
    expect(planet).has.length(78);
    for (let y = 0; y < PROXIMA_TILES_PER_ROW.length; y++) {
      expect(planet.filter((s) => s.y === y)).has.length(PROXIMA_TILES_PER_ROW[y]);
    }
    expect(board.getSpaces(SpaceType.OCEAN)).has.length(16);
    expect(board.volcanicSpaceIds).has.length(6);
    expect(board.getSpaceOrThrow('14').bonus).deep.eq([SpaceBonus.HEAT_PRODUCTION]);
  });

  it('connects its spaces as a hex map, widening to its sixth row', () => {
    // The first space of the widest row (y=5) touches the first spaces of the rows around it.
    const widestFirst = planet.find((s) => s.y === 5 && s.x === 0)!;
    const neighbours = board.getAdjacentSpaces(widestFirst).map((s) => s.id);
    const above = planet.find((s) => s.y === 4 && s.x === 1)!;
    const below = planet.find((s) => s.y === 6 && s.x === 1)!;
    expect(neighbours).includes(above.id);
    expect(neighbours).includes(below.id);
    expect(neighbours).has.length(3);
    // Inner spaces have 6 neighbours, and adjacency goes both ways.
    for (const space of planet) {
      for (const adjacent of board.getAdjacentSpaces(space)) {
        expect(board.getAdjacentSpaces(adjacent)).includes(space);
      }
      if (!space.edge) {
        expect(board.getAdjacentSpaces(space)).has.length(6);
      }
    }
  });

  it('randomizes within the zones', () => {
    const layouts = new Set<string>();
    for (const seed of [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) {
      const shuffled = LegacyProximaBoard.newInstance({...DEFAULT_GAME_OPTIONS, shuffleMapOption: true}, new SeededRandom(seed));
      const oceans = shuffled.getSpaces(SpaceType.OCEAN);
      expect(oceans).has.length(16);
      expect(oceans.filter((s) => proximaZone(s.id) === 'furnace')).is.empty;
      expect(oceans.filter((s) => proximaZone(s.id) === 'twilight')).has.length(2);
      expect(shuffled.volcanicSpaceIds).has.length(6);
      expect(shuffled.volcanicSpaceIds.every((id) => proximaZone(id) === 'furnace')).is.true;
      // Every bonus is still on the map somewhere.
      const all = shuffled.spaces.filter((s) => proximaZone(s.id) !== undefined).flatMap((s) => s.bonus);
      expect(all.filter((b) => b === SpaceBonus.HEAT_PRODUCTION)).has.length(1);
      layouts.add(oceans.map((s) => s.id).join() + '|' + shuffled.volcanicSpaceIds.join());
    }
    expect(layouts.size).is.greaterThan(1);
  });

  it('puts every space in its zone', () => {
    expect(proximaZone('03')).eq('furnace');
    expect(proximaZone('15')).eq('furnace');
    expect(proximaZone('16')).eq('desert');
    expect(proximaZone('33')).eq('twilight');
    expect(proximaZone('53')).eq('twilight');
    expect(proximaZone('54')).eq('frozen');
    expect(proximaZone('80')).eq('frozen');
    expect(proximaZone('81')).is.undefined;
  });

  describe('in a game', () => {
    let game: IGame;
    let player: TestPlayer;
    let player2: TestPlayer;
    const space = (id: string): Space => game.board.getSpaceOrThrow(id as Space['id']);

    beforeEach(() => {
      [game, player, player2] = testGame(2, {boardName: BoardName.LEGACY_PROXIMA});
    });

    it('has its own tracks: no temperature, radiation 0 to 32', () => {
      expect(game.getOxygenLevel()).eq(0);
      expect(game.radiation).eq(0);
      expect(game.max.oceans).eq(11);
      expect(Radiation.stepsLeft(game)).eq(16);
      // Temperature requirements count as met.
      expect(new Lichen().canPlay(player)).is.true;
      // Raising the temperature does nothing.
      const tr = player.terraformRating;
      game.increaseTemperature(player, 1);
      expect(player.terraformRating).eq(tr);
    });

    it('only lets you build in the Furnace Zone on your own reservation', () => {
      const furnace = space('05');
      expect(game.board.getAvailableSpacesOnLand(player)).not.includes(furnace);
      furnace.player = player;
      expect(game.board.getAvailableSpacesOnLand(player)).includes(furnace);
      expect(game.board.getAvailableSpacesOnLand(player2)).not.includes(furnace);
    });

    it('only allows greenery in the Twilight Zone', () => {
      const spaces = game.board.getAvailableSpacesForGreenery(player);
      expect(spaces.length).is.greaterThan(0);
      expect(spaces.every((s) => proximaZone(s.id) === 'twilight')).is.true;
      // Even next to your own tile outside it.
      const desert = game.board.getAvailableSpacesOnLand(player).find((s) => proximaZone(s.id) === 'desert')!;
      game.simpleAddTile(player, desert, {tileType: TileType.CITY});
      expect(game.board.getAvailableSpacesForGreenery(player).every((s) => proximaZone(s.id) === 'twilight')).is.true;
    });

    it('freezes oceans in the Frozen Zone only', () => {
      const frozen = game.board.getAvailableSpacesForOcean(player).find((s) => proximaZone(s.id) === 'frozen')!;
      const desert = game.board.getAvailableSpacesForOcean(player).find((s) => proximaZone(s.id) === 'desert')!;
      const tr = player.terraformRating;
      game.addOcean(player, frozen);
      game.addOcean(player, desert);
      expect(frozen.tile?.frozen).is.true;
      expect(desert.tile?.frozen).is.undefined;
      // Both are oceans, with TR.
      expect(player.terraformRating).eq(tr + 2);
      expect(game.board.getOceanSpaces()).has.length(2);
    });

    it('scores cities for adjacent oceans as well as greeneries', () => {
      const city = game.board.getAvailableSpacesOnLand(player).find((s) =>
        game.board.getAdjacentSpaces(s).filter((a) => a.spaceType === SpaceType.OCEAN).length >= 2)!;
      const before = calculateVictoryPoints(player).city;
      game.simpleAddTile(player, city, {tileType: TileType.CITY});
      for (const ocean of game.board.getAdjacentSpaces(city).filter((a) => a.spaceType === SpaceType.OCEAN).slice(0, 2)) {
        game.simpleAddTile(player2, ocean, {tileType: TileType.OCEAN});
      }
      expect(calculateVictoryPoints(player).city).eq(before + 2);
    });

    it('reserves a space outside the Twilight Zone with Protection', () => {
      const project = new ProtectionStandardProject();
      player.megaCredits = 5;
      expect(project.canAct(player)).is.false;
      player.energy = 1;
      expect(project.canAct(player)).is.true;
      project.payAndExecute(player, Payment.of({megacredits: 5}));
      runAllActions(game);
      const selectSpace = cast(player.popWaitingFor(), SelectSpace);
      expect(selectSpace.spaces.some((s) => proximaZone(s.id) === 'twilight')).is.false;
      expect(selectSpace.spaces.some((s) => proximaZone(s.id) === 'furnace')).is.true;
      const furnace = selectSpace.spaces.find((s) => proximaZone(s.id) === 'furnace')!;
      selectSpace.cb(furnace);
      expect(furnace.player).eq(player);
      expect(player.energy).eq(0);
      expect(player.megaCredits).eq(0);
      expect(game.board.getAvailableSpacesOnLand(player)).includes(furnace);
    });

    it('has its own standard projects and actions', () => {
      const names = player.getStandardProjectOption().cards.map((c) => c.name);
      expect(names).includes(CardName.PROTECTION_STANDARD_PROJECT);
      expect(names).includes(CardName.RADIATION_PROTECTION_STANDARD_PROJECT);
      expect(names).includes(CardName.AQUIFER_STANDARD_PROJECT);
      expect(names).not.includes(CardName.ASTEROID_STANDARD_PROJECT);
      expect(names).not.includes(CardName.MOHOLE_STANDARD_PROJECT);
      expect(new PowerPlantStandardProject().getAdjustedCost(player)).eq(10);
    });

    it('turns 4 heat into 2 plants with Twilight farming, instead of converting heat', () => {
      player.heat = 9;
      const actions = cast(player.getActions(), OrOptions);
      const titles = actions.options.map((o) => String(o.title));
      expect(titles.some((t) => t.includes('Twilight farming'))).is.true;
      expect(titles.some((t) => t.includes('Convert 8 heat'))).is.false;
      new TwilightFarming().action(player);
      runAllActions(game);
      expect(player.heat).eq(5);
      expect(player.plants).eq(2);
    });

    it('raises radiation with the oxygen bonuses, with plant production at 6 µT', () => {
      setOxygenLevel(game, 5);
      game.increaseOxygenLevel(player, 1);
      expect(game.radiation).eq(2);
      game.radiation = 4;
      Radiation.increase(player, 1);
      expect(player.production.plants).eq(1);
    });

    it('needs radiation maxed to end, but not temperature', () => {
      setOxygenLevel(game, 14);
      for (const ocean of game.board.getAvailableSpacesForOcean(player).slice(0, 11)) {
        game.simpleAddTile(player, ocean, {tileType: TileType.OCEAN});
      }
      expect(game.marsIsTerraformed()).is.false;
      game.radiation = 32;
      expect(game.marsIsTerraformed()).is.true;
    });

    it('counts a placed ocean for ocean cards as usual', () => {
      player2.playedCards.push(new ArcticAlgae());
      player2.plants = 0;
      game.addOcean(player, game.board.getAvailableSpacesForOcean(player)[0]);
      runAllActions(game);
      expect(player2.plants).eq(2);
    });

    it('has a 2-step orbit track and Medea in orbit', () => {
      expect(Orbit.trackSteps(game)).eq(2);
      Orbit.advance(player);
      Orbit.advance(player);
      expect(Orbit.hasArrived(player)).is.true;
      player.megaCredits = 6;
      const visit = cast(Orbit.visit(player, 'medea'), OrOptions);
      expect(visit.options).has.length(1);
      cast(visit.options[0], SelectOption).cb(undefined);
      runAllActions(game);
      expect(player.megaCredits).eq(8);
    });
  });
});
