import {expect} from 'chai';
import {SupernovaExplosion} from '../../../src/server/cards/robantilles/SupernovaExplosion';
import {testGame} from '../../TestGame';
import {runAllActions} from '../../TestingUtils';

describe('SupernovaExplosion', () => {
  it('raises the temperature 3 steps and gives nothing else', () => {
    const card = new SupernovaExplosion();
    const [game, player] = testGame(2);
    card.play(player);
    runAllActions(game);
    expect(game.getTemperature()).eq(-24);
    expect(player.energy).eq(0);
    expect(player.heat).eq(0);
  });
});
