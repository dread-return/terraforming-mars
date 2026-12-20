import {expect} from 'chai';
import {testGame} from '../TestGame';
import {HeuristicBot} from '../../src/server/bots/HeuristicBot';
import {waitFor} from '../../src/server/bots/CardPricer';
import {generationsLeft} from '../../src/server/bots/StateValue';
import {AcquiredCompany} from '../../src/server/cards/base/AcquiredCompany';
import {Capital} from '../../src/server/cards/base/Capital';
import {ColonizerTrainingCamp} from '../../src/server/cards/base/ColonizerTrainingCamp';
import {Asteroid} from '../../src/server/cards/base/Asteroid';
import {EarthOffice} from '../../src/server/cards/base/EarthOffice';
import {PointLuna} from '../../src/server/cards/prelude/PointLuna';
import {CrediCor} from '../../src/server/cards/corporation/CrediCor';
import {setOxygenLevel} from '../TestingUtils';
import {CardName} from '../../src/common/cards/CardName';
import {CardPricer} from '../../src/server/bots/CardPricer';

describe('CardPricer', () => {
  it('a good production card early is worth more than it costs', () => {
    const [game, player] = testGame(2);
    const bot = new HeuristicBot();
    const price = bot.pricer.price(game, player, new AcquiredCompany());
    expect(price.wait).eq(0);
    expect(price.net).gt(3);
  });

  it('a card past its maximum requirement is worth nothing', () => {
    const [game, player] = testGame(2);
    setOxygenLevel(game, 10);
    // Colonizer Training Camp: oxygen 5% or less.
    expect(waitFor(game, player, new ColonizerTrainingCamp(), generationsLeft(game))).eq(Infinity);
    expect(new HeuristicBot().pricer.price(game, player, new ColonizerTrainingCamp()).net).eq(0);
  });

  it('a card waiting on a requirement is priced for later', () => {
    const [game, player] = testGame(2);
    // Capital: 4 oceans.
    const wait = waitFor(game, player, new Capital(), generationsLeft(game));
    expect(wait).gt(0);
    expect(wait).lt(generationsLeft(game));
  });

  for (const run of [
    {cardName: CardName.SHIPMENT_TO_EARTH, give: {plants: 3, steel: 3}},
    {cardName: CardName.LOCAL_HEAT_TRAPPING, give: {heat: 5, megacredits: 1}},
  ] as const) {
    it('has no effect without what the card spends ' + JSON.stringify(run), () => {
      const [game, player] = testGame(2);
      const pricer = new HeuristicBot().pricer;
      const left = generationsLeft(game);
      expect(pricer.effect(CardPricer.base(game), game, player, run.cardName, left)).is.undefined;
      player.stock.override(run.give);
      // A new cache key, since the first answer is cached.
      expect(pricer.effect(CardPricer.base(game), game, player, run.cardName, left, 'stocked')).is.not.undefined;
    });
  }

  it('a terraforming event is worth about its TR less its cost', () => {
    const [game, player] = testGame(2);
    const price = new HeuristicBot().pricer.price(game, player, new Asteroid());
    // 14 M€ for a TR (about 9-10 M€ early) and 2 titanium: a little under even.
    expect(price.net).within(-6, 2);
  });

  it('a corporation\'s effects count through the cards that suit it', () => {
    const [game, player] = testGame(2);
    const bot = new HeuristicBot();
    const luna = bot.pricer.withCorporation(game, player, new PointLuna());
    const credicor = bot.pricer.withCorporation(game, player, new CrediCor());
    expect(luna).not.undefined;
    expect(credicor).not.undefined;
    // Earth Office (an Earth tag) draws Point Luna a card.
    const office = new EarthOffice();
    const withLuna = bot.pricer.price(game, player, office, luna!.base, 'luna').net;
    const withCredicor = bot.pricer.price(game, player, office, credicor!.base, 'credicor').net;
    expect(withLuna).gt(withCredicor);
  });
});
