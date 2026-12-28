import {expect} from 'chai';
import {Ecoplants} from '../../../src/server/cards/robantilles/Ecoplants';
import {SlowGrowthPlantation} from '../../../src/server/cards/betterments/SlowGrowthPlantation';
import {SyntheticGargantuaTrees} from '../../../src/server/cards/solaris/SyntheticGargantuaTrees';
import {testGame} from '../../TestGame';
import {fakeCard} from '../../TestingUtils';

describe('Ecoplants', () => {
  it('requires plant production and makes greeneries cheaper', () => {
    const card = new Ecoplants();
    const [/* game */, player] = testGame(2);
    expect(card.canPlay(player)).is.false;
    player.production.override({plants: 1});
    expect(card.canPlay(player)).is.true;
    card.play(player);
    expect(player.plantsNeededForGreenery).eq(7);
    expect(card.getCardDiscount(player, fakeCard({behavior: {greenery: {}}}))).eq(2);
    expect(card.getCardDiscount(player, fakeCard({}))).eq(0);
  });

  it('makes blue cards whose action places a greenery cheaper', () => {
    const [/* game */, player] = testGame(2);
    player.playedCards.push(new Ecoplants());
    expect(player.getCardCost(new SlowGrowthPlantation())).eq(10);
    expect(player.getCardCost(new SyntheticGargantuaTrees())).eq(66);
  });
});
