import {expect} from 'chai';
import {SpaceBonus} from '../../../src/common/boards/SpaceBonus';
import {MoholeAreaAresEverywhere as MoholeArea} from '../../../src/server/cards/ares/AresEverywhere';
import {testGame} from '../../TestGame';
import {SelectSpace} from '../../../src/server/inputs/SelectSpace';
import {TileType} from '../../../src/common/TileType';
import {runAllActions} from '../../TestingUtils';
import {cast} from '../../../src/common/utils/utils';

describe('MoholeArea', () => {
  it('Should play', () => {
    const card = new MoholeArea();
    const [game, player] = testGame(2);
    card.play(player);
    runAllActions(game);
    const action = cast(player.popWaitingFor(), SelectSpace);
    const space = action.spaces[0];
    action.cb(space);

    expect(space.tile?.tileType).to.eq(TileType.MOHOLE_AREA);
    expect(player.production.heat).to.eq(4);
    // Fork: the Ares version is used in every game.
    expect(space.adjacency?.bonus).deep.eq([SpaceBonus.HEAT, SpaceBonus.HEAT]);
  });
});
