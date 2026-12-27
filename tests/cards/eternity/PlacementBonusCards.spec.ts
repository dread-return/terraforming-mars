import {expect} from 'chai';
import {SpaceBonus} from '@/common/boards/SpaceBonus';
import {TileType} from '@/common/TileType';
import {IGame} from '@/server/IGame';
import {MartianPlantFertilizer} from '@/server/cards/eternity/MartianPlantFertilizer';
import {MiningConversionTechnology} from '@/server/cards/eternity/MiningConversionTechnology';
import {Tardigrades} from '@/server/cards/base/Tardigrades';
import {MoonExpansion} from '@/server/moon/MoonExpansion';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';

describe('Eternity cards that react to placement bonuses', () => {
  let game: IGame;
  let player: TestPlayer;
  let other: TestPlayer;
  let technology: MiningConversionTechnology;

  beforeEach(() => {
    [game, player, other] = testGame(2, {expansions: {eternity: true, moon: true}});
    technology = new MiningConversionTechnology();
    player.playedCards.push(technology);
  });

  function placeOn(bonus: Array<SpaceBonus>, placer = player) {
    const space = game.board.getAvailableSpacesOnLand(placer)
      .find((s) => game.board.getAdjacentSpaces(s).every((a) => a.tile === undefined))!;
    space.bonus = bonus;
    game.addTile(placer, space, {tileType: TileType.GREENERY});
    runAllActions(game);
    return space;
  }

  for (const run of [
    {title: 'no bonus', bonus: [], expected: 0},
    {title: 'steel', bonus: [SpaceBonus.STEEL], expected: 1},
    {title: 'two titanium count once', bonus: [SpaceBonus.TITANIUM, SpaceBonus.TITANIUM], expected: 1},
    {title: 'different resources count once', bonus: [SpaceBonus.PLANT, SpaceBonus.STEEL], expected: 1},
    {title: 'a resource and a card', bonus: [SpaceBonus.HEAT, SpaceBonus.DRAW_CARD], expected: 1},
    {title: 'a standard resource of choice counts once', bonus: [SpaceBonus.STANDARD_RESOURCE], expected: 1},
    {title: 'only a card', bonus: [SpaceBonus.DRAW_CARD], expected: 0},
    {title: 'only production', bonus: [SpaceBonus.ENERGY_PRODUCTION], expected: 0},
    {title: 'a microbe with nowhere to go', bonus: [SpaceBonus.MICROBE], expected: 0},
  ]) {
    it('Mining Conversion Technology: ' + run.title, () => {
      placeOn(run.bonus);
      expect(technology.resourceCount).eq(run.expected);
    });
  }

  it('Mining Conversion Technology: a microbe on a card', () => {
    player.playedCards.push(new Tardigrades());
    placeOn([SpaceBonus.MICROBE]);
    expect(technology.resourceCount).eq(1);
  });

  it('Mining Conversion Technology: other players\' tiles do not count', () => {
    placeOn([SpaceBonus.STEEL], other);
    expect(technology.resourceCount).eq(0);
  });

  it('Mining Conversion Technology: M€ from an adjacent ocean counts', () => {
    const ocean = game.board.getAvailableSpacesForOcean(player)[0];
    game.simpleAddTile(player, ocean, {tileType: TileType.OCEAN});
    const space = game.board.getAdjacentSpaces(ocean).find((s) => s.tile === undefined)!;
    space.bonus = [];
    game.addTile(player, space, {tileType: TileType.OCEAN});
    expect(technology.resourceCount).eq(1);
  });

  it('Mining Conversion Technology: tiles on the Moon', () => {
    const space = MoonExpansion.moonData(game).moon.getAvailableSpacesOnLand(player)[0];
    space.bonus = [SpaceBonus.STEEL, SpaceBonus.STEEL];
    MoonExpansion.addTile(player, space.id, {tileType: TileType.MOON_ROAD});
    expect(technology.resourceCount).eq(1);
  });

  for (const run of [
    {title: 'one plant', bonus: [SpaceBonus.PLANT], expected: 2},
    {title: 'two plants', bonus: [SpaceBonus.PLANT, SpaceBonus.PLANT], expected: 3},
    {title: 'steel', bonus: [SpaceBonus.STEEL], expected: 0},
  ]) {
    it('Martian Plant Fertilizer: ' + run.title, () => {
      player.playedCards.push(new MartianPlantFertilizer());
      placeOn(run.bonus);
      expect(player.plants).eq(run.expected);
    });
  }
});
