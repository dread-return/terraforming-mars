import {expect} from 'chai';
import {testGame} from '../TestGame';
import {TestPlayer} from '../TestPlayer';
import {IGame} from '@/server/IGame';
import {newCard} from '@/server/createCard';
import {CardName} from '@/common/cards/CardName';
import {CardDiscount} from '@/common/cards/Types';
import {Tag} from '@/common/cards/Tag';
import {Server} from '@/server/models/ServerModel';
import {cast} from '@/common/utils/utils';
import {InvestmentInResearch} from '@/server/cards/frenchopen/InvestmentInResearch';
import {fakeCard} from '../TestingUtils';

describe('DiscountsInEffect', () => {
  let game: IGame;
  let player: TestPlayer;

  beforeEach(() => {
    [game, player] = testGame(2);
  });

  function shownDiscount(cardName: CardName): ReadonlyArray<CardDiscount> | undefined {
    return Server.getPlayer(player, true).tableau.find((c) => c.name === cardName)?.discount;
  }

  for (const run of [
    {cardName: CardName.INVESTMENT_IN_RESEARCH, expected: [{amount: 2}]},
    {cardName: CardName.CRYPTO_PONZI_SCHEME, expected: [{amount: 3}]},
    {cardName: CardName.NUCLEAR_MARTIAN_SUMMIT, expected: [{amount: 1}, {tag: Tag.EVENT, amount: 2}]},
  ] as const) {
    it('shows only in the generation it is played ' + JSON.stringify(run), () => {
      const card = newCard(run.cardName)!;
      player.playedCards.push(card);
      expect(shownDiscount(run.cardName)).is.undefined;

      card.generationUsed = game.generation;
      expect(shownDiscount(run.cardName)).deep.eq(run.expected);
      expect(player.getCardCost(fakeCard({cost: 20}))).eq(20 - run.expected[0].amount);

      game.generation++;
      expect(shownDiscount(run.cardName)).is.undefined;
      expect(player.getCardCost(fakeCard({cost: 20}))).eq(20);
    });
  }

  for (const run of [
    {cardName: CardName.INDENTURED_WORKERS, expected: 8},
    {cardName: CardName.CONSCRIPTION, expected: 16},
    {cardName: CardName.ECCENTRIC_SPONSOR, expected: 25},
  ] as const) {
    it('shows only for the next card ' + JSON.stringify(run), () => {
      player.playedCards.push(newCard(run.cardName)!);
      player.lastCardPlayed = run.cardName;
      expect(shownDiscount(run.cardName)).deep.eq([{amount: run.expected}]);
      expect(player.getCardCost(fakeCard({cost: 30}))).eq(30 - run.expected);

      player.lastCardPlayed = CardName.ANTS;
      expect(shownDiscount(run.cardName)).is.undefined;
    });
  }

  it('shows the doubled discount of the card held by Thieves\' Guild', () => {
    const guild = newCard(CardName.THIEVES_GUILD)!;
    guild.data = {held: CardName.EARTH_OFFICE};
    player.playedCards.push(guild, newCard(CardName.EARTH_OFFICE)!);
    expect(shownDiscount(CardName.EARTH_OFFICE)).deep.eq([{tag: Tag.EARTH, amount: 6}]);
  });

  it('shows the discount of a replayed event', () => {
    const card = cast(newCard(CardName.INVESTMENT_IN_RESEARCH), InvestmentInResearch);
    card.generationUsed = game.generation;
    player.removedFromPlayCards.push(card);
    expect(Server.getPlayer(player, true).cardDiscount).eq(2);
  });
});
