import {expect} from 'chai';
import {testGame} from '../TestGame';
import {TestPlayer} from '../TestPlayer';
import {addCity, addOcean, runAllActions} from '../TestingUtils';
import {IGame} from '@/server/IGame';
import {Game} from '@/server/Game';
import {Space} from '@/server/boards/Space';
import {layBonus} from '@/server/boards/stacking';
import {LeveeBreach} from '@/server/cards/eternity/LeveeBreach';
import {DeepSeaMiningRig} from '@/server/cards/postludes/DeepSeaMiningRig';
import {Desertron} from '@/server/cards/frenchopen/Desertron';
import {MiningDepot} from '@/server/cards/postludes/MiningDepot';
import {PostludeCard} from '@/server/cards/postludes/PostludeCard';
import {Tile} from '@/server/Tile';
import {ImmigrantCity} from '@/server/cards/base/ImmigrantCity';
import {SelectSpace} from '@/server/inputs/SelectSpace';
import {VenusPhase2Expansion} from '@/server/venus2/VenusPhase2Expansion';
import {SpaceBonus} from '@/common/boards/SpaceBonus';
import {SpaceType} from '@/common/boards/SpaceType';
import {Phase} from '@/common/Phase';
import {TileType} from '@/common/TileType';
import {cast} from '@/common/utils/utils';
import {Units} from '@/common/Units';

describe('StackedPlacementBonuses', () => {
  let game: IGame;
  let player: TestPlayer;
  let other: TestPlayer;

  beforeEach(() => {
    [game, player, other] = testGame(2, {expansions: {postludes: true, venus: true, venusphase2: true}, individualTracks: true});
    game.phase = Phase.ACTION;
  });

  function clearStock() {
    runAllActions(game);
    player.popWaitingFor();
    player.stock.override(Units.EMPTY);
  }

  function playPostlude(card: PostludeCard, space: Space) {
    cast(card.play(player), SelectSpace).cb(space);
    runAllActions(game);
  }

  /** An empty land area with no tiles around it. */
  function isolatedLand(): Space {
    return game.board.getAvailableSpacesOnLand(player).find((s) => game.board.getAdjacentSpaces(s).every((a) => a.tile === undefined))!;
  }

  /** Puts an ocean and a special tile next to `space`, not on `except`. */
  function surround(space: Space, except?: Space) {
    const [ocean, special] = game.board.getAdjacentSpaces(space).filter((s) => s !== except && s.tile === undefined);
    game.simpleAddTile(other, ocean, {tileType: TileType.OCEAN});
    game.simpleAddTile(other, special, {tileType: TileType.DEIMOS_DOWN});
    special.adjacency = {bonus: [SpaceBonus.STEEL]};
  }
  /** What `surround` gives whoever places a tile on the space. */
  const SURROUNDED = Units.of({megacredits: 2, steel: 1});

  for (const run of [
    {title: 'city on an ocean', under: TileType.OCEAN, tile: {tileType: TileType.OCEAN_CITY}},
    {title: 'special tile on a greenery', under: TileType.GREENERY, tile: {tileType: TileType.SUBURBS}},
    {title: 'special tile on a city', under: TileType.CITY, tile: {tileType: TileType.METROPOLIS}},
  ] as ReadonlyArray<{title: string, under: TileType, tile: Tile}>) {
    it('a tile on top gains the adjacency bonuses of oceans and special tiles: ' + run.title, () => {
      const space = isolatedLand();
      space.bonus = [];
      game.simpleAddTile(player, space, {tileType: run.under});
      surround(space);
      clearStock();
      game.addTile(player, space, {...run.tile, covers: space.tile});
      runAllActions(game);
      expect(player.stock.asUnits()).deep.eq(SURROUNDED);
    });
  }

  it('a postlude gains the adjacency bonuses of oceans and special tiles', () => {
    const space = isolatedLand();
    space.bonus = [];
    addCity(player, space.id);
    surround(space);
    clearStock();
    playPostlude(new MiningDepot(), space);
    expect(player.stock.asUnits()).deep.eq(SURROUNDED);
  });

  it('a tile moved by Desertron gains the adjacency bonuses of oceans and special tiles', () => {
    const from = isolatedLand();
    game.simpleAddTile(player, from, {tileType: TileType.MOHOLE_AREA});
    const desertron = new Desertron();
    const to = Desertron.targets(player, from)[0];
    to.bonus = [];
    surround(to, from);
    clearStock();
    cast(cast(desertron.action(player), SelectSpace).cb(from), SelectSpace).cb(to);
    runAllActions(game);
    expect(player.stock.asUnits()).deep.eq(SURROUNDED);
  });

  describe('Levee Breach', () => {
    function breach(bonus: Array<SpaceBonus>): {from: Space, to: Space} {
      const from = addOcean(other);
      const to = game.board.getAdjacentSpaces(from).find((s) => s.spaceType === SpaceType.LAND && s.tile === undefined)!;
      to.bonus = bonus;
      clearStock();
      const select = cast(new LeveeBreach().play(player), SelectSpace);
      cast(select.cb(from), SelectSpace).cb(to);
      runAllActions(game);
      return {from, to};
    }

    it('gains the bonus of the area the ocean moves to, but no TR', () => {
      const rating = player.terraformRating;
      const {from, to} = breach([SpaceBonus.STEEL, SpaceBonus.PLANT]);
      expect(from.tile).is.undefined;
      expect(to.tile?.tileType).eq(TileType.OCEAN);
      expect(player.stock.asUnits()).deep.eq(Units.of({steel: 1, plants: 1}));
      expect(player.terraformRating).eq(rating);
    });

    it('gains the adjacency bonuses of oceans and special tiles', () => {
      const from = addOcean(other);
      const to = game.board.getAdjacentSpaces(from).find((s) => s.spaceType === SpaceType.LAND && s.tile === undefined)!;
      to.bonus = [];
      surround(to, from);
      clearStock();
      cast(cast(new LeveeBreach().play(player), SelectSpace).cb(from), SelectSpace).cb(to);
      runAllActions(game);
      expect(player.stock.asUnits()).deep.eq(SURROUNDED);
    });

    it('goes without a bonus it can\'t pay for', () => {
      breach([SpaceBonus.OCEAN]);
      expect(player.popWaitingFor()).is.undefined;
      expect(game.board.getOceanSpaces()).has.length(1);
    });
  });

  it('a city postlude gains the area\'s bonus and the ocean bonus', () => {
    const space = isolatedLand();
    space.bonus = [SpaceBonus.TITANIUM];
    addCity(player, space.id);
    game.simpleAddTile(other, game.board.getAdjacentSpaces(space)[0], {tileType: TileType.OCEAN});
    clearStock();

    playPostlude(new MiningDepot(), space);

    expect(player.stock.asUnits()).deep.eq(Units.of({titanium: 1, megacredits: 2}));
  });

  it('an ocean postlude gains the area\'s bonus', () => {
    player.individualTracksData!.positions.oceans = 1;
    const space = addOcean(other);
    space.bonus = [SpaceBonus.PLANT];
    clearStock();

    playPostlude(new DeepSeaMiningRig(), space);

    expect(player.plants).eq(1);
  });

  it('a postlude on Venus gains the area\'s bonus', () => {
    const space = VenusPhase2Expansion.availableSpaces(player, TileType.CITY)[0];
    VenusPhase2Expansion.addCity(player, space.id);
    space.bonus = [SpaceBonus.HEAT];
    clearStock();

    playPostlude(new MiningDepot(), space);

    expect(player.heat).eq(1);
  });

  it('a postlude gains the adjacency bonus of the tiles next to it', () => {
    const space = isolatedLand();
    space.bonus = [];
    addCity(player, space.id);
    const rig = game.board.getAdjacentSpaces(space)[0];
    game.simpleAddTile(other, rig, {tileType: TileType.OCEAN, postlude: new DeepSeaMiningRig().name});
    clearStock();

    playPostlude(new MiningDepot(), space);

    expect(player.steel).eq(1);
  });

  it('a city postlude isn\'t a new city', () => {
    const space = isolatedLand();
    addCity(player, space.id);
    player.playedCards.push(new ImmigrantCity());
    const production = player.production.megacredits;

    playPostlude(new MiningDepot(), space);

    expect(player.production.megacredits).eq(production);
  });

  it('goes without a bonus it can\'t pay for', () => {
    const space = isolatedLand();
    space.bonus = [];
    addCity(player, space.id);
    space.bonus = [SpaceBonus.OCEAN];
    clearStock();

    playPostlude(new MiningDepot(), space);

    expect(player.popWaitingFor()).is.undefined;
    expect(space.tile?.postlude).eq(new MiningDepot().name);
  });

  it('a tile on a hazard doesn\'t gain the area\'s bonus', () => {
    const space = isolatedLand();
    space.bonus = [SpaceBonus.STEEL];
    space.tile = {tileType: TileType.EROSION_MILD};
    clearStock();
    game.addTile(player, space, {tileType: TileType.CITY});
    expect(player.steel).eq(0);
  });

  it('only the first tile gains a bonus laid on the area, also after reloading', () => {
    const space = isolatedLand();
    space.bonus = [SpaceBonus.PLANT];
    layBonus(space, SpaceBonus.STEEL);
    clearStock();
    addCity(player, space.id);
    expect(player.stock.asUnits()).deep.eq(Units.of({plants: 1, steel: 1}));

    const reloaded = Game.deserialize(JSON.parse(JSON.stringify(game.serialize())));
    const reloadedPlayer = reloaded.getPlayerById(player.id);
    const reloadedSpace = reloaded.board.getSpaceOrThrow(space.id);
    cast(new MiningDepot().play(reloadedPlayer), SelectSpace).cb(reloadedSpace);
    expect(reloadedPlayer.stock.asUnits()).deep.eq(Units.of({plants: 2, steel: 1}));
  });
});
