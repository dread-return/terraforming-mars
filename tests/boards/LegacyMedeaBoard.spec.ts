import {expect} from 'chai';
import {DEFAULT_GAME_OPTIONS} from '@/server/game/GameOptions';
import {LegacyMedeaBoard} from '@/server/boards/LegacyMedeaBoard';
import {SeededRandom} from '@/common/utils/Random';
import {SpaceType} from '@/common/boards/SpaceType';
import {SpaceBonus} from '@/common/boards/SpaceBonus';
import {BoardName} from '@/common/boards/BoardName';
import {TileType} from '@/common/TileType';
import {CardName} from '@/common/cards/CardName';
import {testGame} from '../TestGame';
import {TestPlayer} from '../TestPlayer';
import {IGame} from '@/server/IGame';
import {runAllActions, setOxygenLevel, setTemperature} from '../TestingUtils';
import {cast} from '@/common/utils/utils';
import {SelectSpace} from '@/server/inputs/SelectSpace';
import {PlaceOceanTile} from '@/server/deferredActions/PlaceOceanTile';
import {Glaciers} from '@/server/boards/Glaciers';
import {Radiation} from '@/server/boards/Radiation';
import {Orbit} from '@/server/boards/Orbit';
import {Game} from '@/server/Game';
import {Lichen} from '@/server/cards/base/Lichen';
import {Algae} from '@/server/cards/base/Algae';
import {ArcticAlgae} from '@/server/cards/base/ArcticAlgae';
import {MagneticFieldGenerators} from '@/server/cards/base/MagneticFieldGenerators';
import {RadiationShielding} from '@/server/cards/nuclear/RadiationShielding';
import {Nuclear} from '@/server/cards/nuclear/Nuclear';
import {RadiationProtectionStandardProject} from '@/server/cards/base/standardProjects/RadiationProtectionStandardProject';
import {TitaniumMiningAreaStandardProject} from '@/server/cards/base/standardProjects/TitaniumMiningAreaStandardProject';
import {MoholeStandardProject} from '@/server/cards/base/standardProjects/MoholeStandardProject';
import {LEGACY_MEDEA_STARTING_GLACIERS} from '@/common/boards/legacyMaps';
import {Payment} from '@/common/inputs/Payment';
import {SelectAmount} from '@/server/inputs/SelectAmount';

describe('LegacyMedeaBoard', () => {
  const board = LegacyMedeaBoard.newInstance(DEFAULT_GAME_OPTIONS, new SeededRandom(0));

  it('has the standard shape, 8 volcanic areas and no ocean areas', () => {
    const planet = board.spaces.filter((s) => s.spaceType !== SpaceType.COLONY);
    expect(planet).has.length(61);
    expect(board.getSpaces(SpaceType.OCEAN)).is.empty;
    expect(board.volcanicSpaceIds).has.length(8);
    expect(board.getSpaceOrThrow('04').bonus).deep.eq([SpaceBonus.DRAW_CARD]);
  });

  it(`starts with ${LEGACY_MEDEA_STARTING_GLACIERS} glaciers on random land spaces`, () => {
    const glaciers = board.spaces.filter((s) => s.tile?.tileType === TileType.OCEAN);
    expect(glaciers).has.length(LEGACY_MEDEA_STARTING_GLACIERS);
    for (const space of glaciers) {
      expect(space.tile?.frozen).is.true;
      expect(space.spaceType).eq(SpaceType.LAND);
      expect(board.volcanicSpaceIds).not.includes(space.id);
    }
    const other = LegacyMedeaBoard.newInstance(DEFAULT_GAME_OPTIONS, new SeededRandom(0.7));
    const otherIds = other.spaces.filter((s) => s.tile?.tileType === TileType.OCEAN).map((s) => s.id);
    expect(otherIds).not.deep.eq(glaciers.map((s) => s.id));
  });

  describe('in a game', () => {
    let game: IGame;
    let player: TestPlayer;
    let player2: TestPlayer;

    beforeEach(() => {
      [game, player, player2] = testGame(2, {boardName: BoardName.LEGACY_MEDEA});
    });

    it('has its own tracks', () => {
      expect(game.getOxygenLevel()).eq(7);
      expect(game.getTemperature()).eq(-20);
      expect(game.radiation).eq(10);
      expect(game.max.oceans).eq(0);
      expect(Radiation.stepsLeft(game)).eq(13);
    });

    it('reads requirements by track position', () => {
      // Lichen needs -24 °C: 3 of Tharsis's 19 steps, about 2.2 of Medea's 14.
      const lichen = new Lichen();
      expect(lichen.canPlay(player)).is.false;
      setTemperature(game, -16);
      expect(lichen.canPlay(player)).is.false;
      setTemperature(game, -14);
      expect(lichen.canPlay(player)).is.true;
      // Oceans: there is no ocean track, so ocean requirements are met.
      expect(new Algae().canPlay(player)).is.true;
    });

    it('places an ocean on any empty land space, with placement bonuses but no TR', () => {
      const tr = player.terraformRating;
      game.defer(new PlaceOceanTile(player));
      runAllActions(game);
      const selectSpace = cast(player.popWaitingFor(), SelectSpace);
      expect(selectSpace.spaces.every((s) => s.spaceType === SpaceType.LAND && s.tile === undefined)).is.true;
      const space = selectSpace.spaces.find((s) => s.bonus.includes(SpaceBonus.STEEL));
      if (space === undefined) {
        throw new Error('no steel space');
      }
      selectSpace.cb(space);
      runAllActions(game);
      expect(space.tile?.tileType).eq(TileType.OCEAN);
      // Below 0 °C it freezes.
      expect(space.tile?.frozen).is.true;
      expect(player.terraformRating).eq(tr);
      expect(player.steel).is.greaterThan(0);
    });

    it('melts a glacier with every temperature raise from 0 °C', () => {
      setTemperature(game, -2);
      const glaciers = Glaciers.glaciers(game).length;
      game.increaseTemperature(player, 1);
      runAllActions(game);
      const selectSpace = cast(player.popWaitingFor(), SelectSpace);
      const glacier = selectSpace.spaces[0];
      selectSpace.cb(glacier);
      expect(glacier.tile?.frozen).is.undefined;
      expect(Glaciers.glaciers(game)).has.length(glaciers - 1);
      game.increaseTemperature(player2, 1);
      runAllActions(game);
      expect(cast(player2.popWaitingFor(), SelectSpace).spaces).has.length(glaciers - 1);
    });

    it('a melt is not an ocean placement', () => {
      player2.playedCards.push(new ArcticAlgae());
      player2.plants = 0;
      player.plants = 0;
      setTemperature(game, -2);
      game.increaseTemperature(player, 1);
      runAllActions(game);
      const selectSpace = cast(player.popWaitingFor(), SelectSpace);
      selectSpace.cb(selectSpace.spaces[0]);
      runAllActions(game);
      expect(player.plants).is.greaterThanOrEqual(1);
      expect(player2.plants).eq(0);
    });

    it('gives the ocean adjacency bonus for glaciers', () => {
      const next = Glaciers.glaciers(game)
        .flatMap((glacier) => game.board.getAdjacentSpaces(glacier))
        .find((s) => s.tile === undefined && s.spaceType === SpaceType.LAND);
      if (next === undefined) {
        throw new Error('no empty space next to a glacier');
      }
      player.megaCredits = 0;
      const oceans = game.board.getAdjacentSpaces(next).filter((s) => s.tile?.tileType === TileType.OCEAN).length;
      game.addTile(player, next, {tileType: TileType.GREENERY});
      expect(oceans).is.greaterThan(0);
      expect(player.megaCredits).eq(2 * oceans);
    });

    it('only ends when radiation protection is maxed', () => {
      setOxygenLevel(game, 23);
      setTemperature(game, 8);
      expect(game.marsIsTerraformed()).is.false;
      game.radiation = 36;
      expect(game.marsIsTerraformed()).is.true;
    });

    it('grants the radiation track bonuses', () => {
      game.radiation = 12;
      const tr = player.terraformRating;
      player.plants = 0;
      Radiation.increase(player, 1);
      expect(game.radiation).eq(14);
      expect(player.terraformRating).eq(tr + 1);
      expect(player.plants).eq(1);
    });

    it('raises radiation 1 step with the oxygen bonus at 16%', () => {
      setOxygenLevel(game, 15);
      game.increaseOxygenLevel(player, 1);
      expect(game.radiation).eq(12);
    });

    it('has its own standard projects', () => {
      const names = player.getStandardProjectOption().cards.map((c) => c.name);
      expect(names).includes(CardName.RADIATION_PROTECTION_STANDARD_PROJECT);
      expect(names).includes(CardName.TITANIUM_MINING_AREA_STANDARD_PROJECT);
      expect(names).includes(CardName.MOHOLE_STANDARD_PROJECT);
      expect(names).not.includes(CardName.ASTEROID_STANDARD_PROJECT);
      expect(names).not.includes(CardName.AQUIFER_STANDARD_PROJECT);
    });

    it('raises radiation with the standard project', () => {
      const project = new RadiationProtectionStandardProject();
      player.megaCredits = 16;
      expect(project.canAct(player)).is.true;
      project.payAndExecute(player, Payment.of({megacredits: project.cost}));
      runAllActions(game);
      expect(game.radiation).eq(12);
      expect(player.megaCredits).eq(0);
    });

    it('turns 5 M€ into 3 heat with Mohole', () => {
      const project = new MoholeStandardProject();
      player.megaCredits = 5;
      project.payAndExecute(player, Payment.of({megacredits: project.cost}));
      runAllActions(game);
      expect(player.heat).eq(3);
    });

    it('places a titanium mining area next to your tile', () => {
      const project = new TitaniumMiningAreaStandardProject();
      player.megaCredits = 12;
      expect(project.canAct(player)).is.false;
      const titaniumSpace = game.board.spaces.find((s) => s.bonus.includes(SpaceBonus.TITANIUM) && s.tile === undefined && s.spaceType === SpaceType.LAND &&
        game.board.getAdjacentSpaces(s).some((a) => a.tile === undefined && a.spaceType === SpaceType.LAND));
      if (titaniumSpace === undefined) {
        throw new Error('no titanium space');
      }
      const neighbour = game.board.getAdjacentSpaces(titaniumSpace).find((a) => a.tile === undefined && a.spaceType === SpaceType.LAND)!;
      game.simpleAddTile(player, neighbour, {tileType: TileType.GREENERY});
      expect(project.canAct(player)).is.true;
      project.payAndExecute(player, Payment.of({megacredits: project.cost}));
      runAllActions(game);
      const selectSpace = cast(player.popWaitingFor(), SelectSpace);
      expect(selectSpace.spaces).includes(titaniumSpace);
      selectSpace.cb(titaniumSpace);
      expect(titaniumSpace.tile?.tileType).eq(TileType.MINING_AREA);
      expect(player.production.titanium).eq(1);
    });

    it('turns magnetic-field TR into radiation steps here only', () => {
      const card = new MagneticFieldGenerators();
      player.production.override({energy: 4});
      const tr = player.terraformRating;
      card.play(player);
      runAllActions(game);
      expect(game.radiation).eq(16);
      expect(player.terraformRating).eq(tr + 3);

      const [, tharsisPlayer] = testGame(2);
      tharsisPlayer.production.override({energy: 4});
      const tharsisTr = tharsisPlayer.terraformRating;
      new MagneticFieldGenerators().play(tharsisPlayer);
      runAllActions(tharsisPlayer.game);
      expect(tharsisPlayer.terraformRating).eq(tharsisTr + 3);
      expect(Radiation.inPlay(tharsisPlayer.game)).is.false;
    });

    it('raises radiation when a shielding card is played here', () => {
      player.playCard(new RadiationShielding());
      runAllActions(game);
      expect(game.radiation).eq(12);
    });

    it('raises radiation with each contamination step', () => {
      Nuclear.raiseContamination(player, 2);
      expect(game.radiation).eq(14);
      const [tharsis, tharsisPlayer] = testGame(2);
      Nuclear.raiseContamination(tharsisPlayer, 2);
      expect(tharsis.radiation).eq(0);
    });

    it('needs the ship to cross the orbit track before visiting', () => {
      player.titanium = 2;
      for (let i = 0; i < 3; i++) {
        const action = Orbit.visitAction(player);
        expect(action?.title).eq('Orbit');
        action?.options[0].cb(undefined);
      }
      expect(Orbit.hasArrived(player)).is.true;
      expect(Orbit.visitAction(player)?.title).eq('Visit a planet in orbit');
      // The orbit bonus at -6 °C moves the ship too.
      setTemperature(game, -8);
      game.increaseTemperature(player2, 1);
      expect(Orbit.position(player2)).eq(1);
    });

    it('trades on Tau Ceti and Triton', () => {
      player.titanium = 3;
      const tr = player.terraformRating;
      Orbit.visit(player, 'tauceti');
      expect(player.titanium).eq(1);
      expect(game.radiation).eq(12);
      expect(player.terraformRating).eq(tr + 1);

      player2.titanium = 2;
      const select = cast(Orbit.visit(player2, 'triton'), SelectAmount);
      select.cb(2);
      expect(player2.titanium).eq(0);
      expect(player2.megaCredits).eq(6);
    });

    it('saves and loads radiation and the ships', () => {
      game.radiation = 20;
      Orbit.advance(player);
      const restored = Game.deserialize(game.serialize());
      expect(restored.radiation).eq(20);
      expect(Orbit.position(restored.players[0])).eq(1);
    });
  });
});
