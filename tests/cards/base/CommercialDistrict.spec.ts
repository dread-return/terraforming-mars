import {expect} from 'chai';
import {SpaceBonus} from '../../../src/common/boards/SpaceBonus';
import {CommercialDistrictAresEverywhere as CommercialDistrict} from '../../../src/server/cards/ares/AresEverywhere';
import {IGame} from '../../../src/server/IGame';
import {SelectSpace} from '../../../src/server/inputs/SelectSpace';
import {Resource} from '../../../src/common/Resource';
import {TileType} from '../../../src/common/TileType';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';
import {testGame} from '../../TestGame';
import {cast} from '../../../src/common/utils/utils';

describe('CommercialDistrict', () => {
  let card: CommercialDistrict;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new CommercialDistrict();
    [game, player] = testGame(2);
  });

  it('Can not play', () => {
    expect(card.canPlay(player)).is.not.true;
  });

  it('Should play', () => {
    player.production.add(Resource.ENERGY, 1);
    expect(card.canPlay(player)).is.true;

    card.play(player);
    runAllActions(game);
    const action = cast(player.popWaitingFor(), SelectSpace);
    action.cb(action.spaces[0]);

    expect(player.production.energy).to.eq(0);
    expect(player.production.megacredits).to.eq(4);

    const adjacent = game.board.getAdjacentSpaces(action.spaces[0]);
    adjacent[0].tile = {tileType: TileType.CITY, card: card.name};
    adjacent[0].player = player;
    expect(card.getVictoryPoints(player)).to.eq(1);
    // Fork: the Ares version is used in every game.
    expect(action.spaces[0].adjacency?.bonus).deep.eq([SpaceBonus.MEGACREDITS, SpaceBonus.MEGACREDITS]);
  });
});
