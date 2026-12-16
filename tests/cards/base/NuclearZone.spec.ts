import {expect} from 'chai';
import {NuclearZoneAresEverywhere as NuclearZone} from '../../../src/server/cards/ares/AresEverywhere';
import {testGame} from '../../TestGame';
import {TileType} from '../../../src/common/TileType';
import {SelectSpace} from '../../../src/server/inputs/SelectSpace';
import {runAllActions, setTemperature, testRedsCosts} from '../../TestingUtils';
import {cast} from '../../../src/common/utils/utils';

describe('NuclearZone', () => {
  it('Should play', () => {
    const card = new NuclearZone();
    const [game, player] = testGame(2);
    card.play(player);
    runAllActions(game);
    const action = cast(player.popWaitingFor(), SelectSpace);
    const space = action.spaces[0];
    action.cb(space);
    expect(space.tile?.tileType).to.eq(TileType.NUCLEAR_ZONE);
    expect(card.getVictoryPoints(player)).to.eq(-2);
    // Fork: the Ares version is used in every game.
    expect(space.adjacency?.cost).eq(2);
    expect(game.getTemperature()).to.eq(-26);
  });

  const redsRuns = [
    {temperature: 2, expected: 6},
    {temperature: 6, expected: 3},
    {temperature: 8, expected: 0},
  ] as const;

  for (const run of redsRuns) {
    it('Works with reds ' + JSON.stringify(run), () => {
      const card = new NuclearZone();
      const [game, player/* , player2 */] = testGame(2, {expansions: {turmoil: true}});
      setTemperature(game, run.temperature);
      testRedsCosts(() => player.canPlay(card), player, card.cost, run.expected);
    });
  }
});
