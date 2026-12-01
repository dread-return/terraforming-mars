import {expect} from 'chai';
import {SpaceBonus} from '../../../src/common/boards/SpaceBonus';
import {RestrictedAreaAresEverywhere as RestrictedArea} from '../../../src/server/cards/ares/AresEverywhere';
import {IGame} from '../../../src/server/IGame';
import {TileType} from '../../../src/common/TileType';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';
import {SelectSpace} from '../../../src/server/inputs/SelectSpace';
import {testGame} from '../../TestGame';
import {cast} from '../../../src/common/utils/utils';

describe('RestrictedArea', () => {
  let card: RestrictedArea;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new RestrictedArea();
    [game, player] = testGame(2);
  });

  it('Can not act if not enough MC', () => {
    player.megaCredits = 1;
    expect(card.canAct(player)).is.not.true;
  });

  it('Should play', () => {
    card.play(player);
    runAllActions(game);
    const action = cast(player.popWaitingFor(), SelectSpace);
    const space = action.spaces[0];
    action.cb(space);

    expect(space.tile?.tileType).to.eq(TileType.RESTRICTED_AREA);
    // Fork: the Ares version is used in every game.
    expect(space.adjacency?.bonus).deep.eq([SpaceBonus.DRAW_CARD]);
  });

  it('Should act', () => {
    player.megaCredits = 2;
    expect(card.canAct(player)).is.true;
    card.action(player);

    game.deferredActions.runNext();
    expect(player.megaCredits).to.eq(0);
    expect(player.cardsInHand).has.lengthOf(1);
  });
});
