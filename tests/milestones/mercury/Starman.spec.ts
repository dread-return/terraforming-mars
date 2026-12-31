import {expect} from 'chai';
import {Starman} from '@/server/milestones/mercury/Starman';
import {testGame} from '../../TestGame';

describe('Starman', () => {
  for (const run of [
    {colonies: 0, extraFleets: 0, expected: {score: 1, canClaim: false}},
    {colonies: 4, extraFleets: 0, expected: {score: 3, canClaim: false}},
    {colonies: 1, extraFleets: 2, expected: {score: 3, canClaim: false}},
    {colonies: 2, extraFleets: 1, expected: {score: 4, canClaim: true}},
  ] as const) {
    it('needs both colonies and trade fleets ' + JSON.stringify(run), () => {
      const [game, player] = testGame(2, {expansions: {colonies: true}});
      for (let i = 0; i < run.colonies; i++) {
        game.colonies[i].colonies.push(player.id);
      }
      for (let i = 0; i < run.extraFleets; i++) {
        player.colonies.increaseFleetSize();
      }
      const milestone = new Starman();
      expect({score: milestone.getScore(player), canClaim: milestone.canClaim(player)}).deep.eq(run.expected);
    });
  }
});
