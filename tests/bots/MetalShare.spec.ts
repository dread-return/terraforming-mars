import {expect} from 'chai';
import {testGame} from '../TestGame';
import {metalShare, playerValue, WEIGHTS} from '../../src/server/bots/StateValue';
import {paidCost} from '../../src/server/bots/CardPricer';
import {Capital} from '../../src/server/cards/base/Capital';
import {SpaceElevator} from '../../src/server/cards/base/SpaceElevator';

describe('MetalShare', () => {
  it('counts steel fully while there are cards to spend it on', () => {
    const [/* game */, player] = testGame(2);
    player.steel = 10;
    player.cardsInHand.push(new Capital());
    // Capital costs 26: 13 steel's worth, and the player can afford a couple more cards this generation.
    expect(metalShare(player, 'steel', 1)).eq(1);
    // Early on, a few steel a generation are expected to go to cards not drawn yet.
    player.cardsInHand.length = 0;
    expect(metalShare(player, 'steel', 6)).eq(1);
  });

  it('counts steel nobody can spend for little in the last generation', () => {
    const [/* game */, player] = testGame(2);
    player.steel = 20;
    const twenty = metalShare(player, 'steel', 1);
    expect(twenty).lessThan(0.6);
    player.steel = 60;
    expect(metalShare(player, 'steel', 1)).lessThan(twenty);
    expect(metalShare(player, 'steel', 1)).greaterThan(WEIGHTS.excessMetal);
  });

  it('only counts the building cards the player can afford to play', () => {
    const [/* game */, player] = testGame(2);
    player.steel = 30;
    // A dozen Capitals would take 156 steel, but there's money for about three cards before the end.
    for (let i = 0; i < 12; i++) {
      player.cardsInHand.push(new Capital());
    }
    expect(metalShare(player, 'steel', 2)).lessThan(1);
  });

  it('values steel production less when it piles up', () => {
    const [game, player] = testGame(2);
    const before = playerValue(game, player, 8);
    player.production.override({steel: 10});
    const withLots = playerValue(game, player, 8) - before;
    player.production.override({steel: 1});
    const withOne = playerValue(game, player, 8) - before;
    expect(withLots).lessThan(10 * withOne);
  });

  it('can be turned off', () => {
    const [/* game */, player] = testGame(2);
    player.titanium = 30;
    WEIGHTS.metalUse = 0;
    try {
      expect(metalShare(player, 'titanium', 1)).eq(1);
    } finally {
      WEIGHTS.metalUse = 1;
    }
  });

  it('prices a card paid with spare metal as cheap', () => {
    const [/* game */, player] = testGame(2);
    player.megaCredits = 50;
    const elevator = new SpaceElevator();
    const cash = paidCost(player, elevator, 27, 1);
    player.titanium = 30;
    const metal = paidCost(player, elevator, 27, 1);
    expect(metal).lessThan(cash);
  });
});
