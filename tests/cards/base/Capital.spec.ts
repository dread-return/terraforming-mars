import {expect} from 'chai';
import {SpaceBonus} from '../../../src/common/boards/SpaceBonus';
import {CapitalAresEverywhere as Capital} from '../../../src/server/cards/ares/AresEverywhere';
import {TestPlayer} from '../../TestPlayer';
import {IGame} from '../../../src/server/IGame';
import {SpaceType} from '../../../src/common/boards/SpaceType';
import {TileType} from '../../../src/common/TileType';
import {SelectSpace} from '../../../src/server/inputs/SelectSpace';
import {Resource} from '../../../src/common/Resource';
import {maxOutOceans, runAllActions} from '../../TestingUtils';
import {Board} from '../../../src/server/boards/Board';
import {testGame} from '../../TestGame';
import {cast} from '../../../src/common/utils/utils';

describe('Capital', () => {
  let card: Capital;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new Capital();
    [game, player] = testGame(2);
  });

  it('Cannot play without 2 energy production', () => {
    maxOutOceans(player, 4);
    player.production.add(Resource.ENERGY, 1);
    expect(card.canPlay(player)).is.not.true;
  });

  it('Cannot play if oceans requirement not met', () => {
    maxOutOceans(player, 3);
    player.production.add(Resource.ENERGY, 2);
    expect(card.canPlay(player)).is.not.true;
  });

  it('Can play', () => {
    maxOutOceans(player, 4);
    player.production.add(Resource.ENERGY, 2);
    expect(card.canPlay(player)).is.true;
  });

  it('Should play', () => {
    const oceanSpaces = game.board.getAvailableSpacesForOcean(player);
    for (let i = 0; i < 4; i++) {
      oceanSpaces[i].tile = {tileType: TileType.OCEAN};
    }
    player.production.add(Resource.ENERGY, 2);
    expect(card.canPlay(player)).is.true;

    card.play(player);
    runAllActions(game);
    const action = cast(player.popWaitingFor(), SelectSpace);
    expect(player.production.energy).to.eq(0);
    expect(player.production.megacredits).to.eq(5);

    const citySpace = game.board.getAdjacentSpaces(oceanSpaces[0])[1];
    expect(citySpace.spaceType).to.eq(SpaceType.LAND);
    action.cb(citySpace);

    expect(citySpace.player).to.eq(player);
    expect(citySpace.tile?.tileType).to.eq(TileType.CAPITAL);
    expect(card.getVictoryPoints(player)).to.eq(1);
    // Fork: the Ares version is used in every game.
    expect(citySpace.adjacency?.bonus).deep.eq([SpaceBonus.MEGACREDITS, SpaceBonus.MEGACREDITS]);
  });

  it('Capital special tile counts as a city', () => {
    const space = game.board.getSpaceOrThrow('08');
    game.addTile(player, space, {
      tileType: TileType.CAPITAL,
      card: card.name,
    });

    // cover main functions
    expect(Board.isCitySpace(space)).is.true;
    expect(game.board.getCitiesOnMars()).has.length(1);
    expect(game.board.getCities()).has.length(1);

    // check VP
    const greenerySpace = game.board.getAdjacentSpaces(space).find((space) => space.spaceType === SpaceType.LAND);
    game.addGreenery(player, greenerySpace!);
    expect(player.getVictoryPoints().city).to.eq(1); // 1 VP for Capital city
  });
});
