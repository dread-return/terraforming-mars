import {expect} from 'chai';
import {testGame} from '../TestGame';
import {addCity, addGreenery, addOcean} from '../TestingUtils';
import {Board} from '../../src/server/boards/Board';
import {TileType} from '../../src/common/TileType';
import {CardName} from '../../src/common/cards/CardName';
import {Postludes} from '../../src/server/postludes/Postludes';
import {DomesWilderness} from '../../src/server/domesWilderness/DomesWilderness';
import {EpicHooks} from '../../src/server/cards/epic/EpicHooks';

/** Leo, 2026-12-16: only a plain ocean (glaciers too), city or greenery can be built on, and only once. */
describe('Tile stacking', () => {
  it('only plain oceans, cities and greeneries can be built on', () => {
    const [/* game */, player] = testGame(2);
    const ocean = addOcean(player);
    const city = addCity(player);
    const greenery = addGreenery(player);
    expect(Board.canStackOn(ocean)).is.true;
    expect(Board.canStackOn(city)).is.true;
    expect(Board.canStackOn(greenery)).is.true;

    // A glacier is just an ocean.
    ocean.tile!.frozen = true;
    expect(Board.canStackOn(ocean)).is.true;
  });

  it('nothing goes on top of a tile that is already on top of another, upgraded, or holding a postlude', () => {
    const [/* game */, player] = testGame(2);
    const ocean = addOcean(player);
    const oceanCity = {tileType: TileType.OCEAN_CITY, covers: ocean.tile};
    ocean.tile = oceanCity;
    expect(Board.canStackOn(ocean)).is.false;

    const city = addCity(player);
    city.tile!.upgrade = 'dome';
    expect(Board.canStackOn(city)).is.false;

    const greenery = addGreenery(player);
    greenery.tile!.postlude = CardName.MERGER;
    expect(Board.canStackOn(greenery)).is.false;
  });

  it('a postlude never goes on an ocean city', () => {
    const [game, player] = testGame(2, {expansions: {postludes: true}});
    const plain = addCity(player);
    const ocean = addOcean(player);
    game.addTile(player, ocean, {tileType: TileType.OCEAN_CITY, covers: ocean.tile});
    ocean.player = player;
    const cities = Postludes.spacesFor(player, 'city');
    expect(cities).includes(plain);
    expect(cities).does.not.include(ocean);
  });

  it('ocean cities and the like only go on plain oceans', () => {
    const [game, player] = testGame(2);
    const plain = addOcean(player);
    const withPostlude = addOcean(player);
    withPostlude.tile!.postlude = CardName.MERGER;
    const frozen = addOcean(player);
    frozen.tile!.frozen = true;
    const spaces = game.board.getAvailableSpacesForType(player, 'upgradeable-ocean');
    expect(spaces).includes(plain);
    expect(spaces).includes(frozen);
    expect(spaces).does.not.include(withPostlude);
    expect(EpicHooks.plainOceans([plain, withPostlude])).deep.eq([plain]);
  });

  it('domes only go on plain cities', () => {
    const [game, player] = testGame(2, {domesWilderness: true});
    const plain = addCity(player);
    const ocean = addOcean(player);
    game.addTile(player, ocean, {tileType: TileType.OCEAN_CITY, covers: ocean.tile});
    ocean.player = player;
    const cities = DomesWilderness.upgradeableCities(player);
    expect(cities).includes(plain);
    expect(cities).does.not.include(ocean);
  });
});
