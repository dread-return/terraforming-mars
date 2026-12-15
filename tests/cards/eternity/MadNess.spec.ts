import {expect} from 'chai';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {IGame} from '../../../src/server/IGame';
import {fakeCard, runAllActions} from '../../TestingUtils';
import {cast} from '../../../src/common/utils/utils';
import {Tag} from '../../../src/common/cards/Tag';
import {CardType} from '../../../src/common/cards/CardType';
import {MadNess} from '../../../src/server/cards/eternity/MadNess';
import {SelectCard} from '../../../src/server/inputs/SelectCard';

describe('MadNess', () => {
  let card: MadNess;
  let game: IGame;
  let player: TestPlayer;

  beforeEach(() => {
    card = new MadNess();
    [game, player] = testGame(2);
    player.playCorporationCard(card);
    runAllActions(game);
  });

  it('starts with 29 M€, and buying cards costs 2 M€', () => {
    expect(player.megaCredits).eq(29);
    expect(player.cardCost).eq(2);
  });

  it('first action: discards the top card and raises a production for each matching tag', () => {
    const top = fakeCard({tags: [Tag.BUILDING, Tag.POWER, Tag.SCIENCE]});
    game.projectDeck.drawPile.push(top);
    card.initialAction(player);
    expect(game.projectDeck.discardPile).includes(top);
    expect(player.production.asUnits()).deep.eq({megacredits: 0, steel: 1, titanium: 0, plants: 0, energy: 1, heat: 0});
  });

  it('first action: a card with none of those tags gives 1 M€ production', () => {
    game.projectDeck.drawPile.push(fakeCard({tags: [Tag.EARTH], type: CardType.EVENT}));
    card.initialAction(player);
    expect(player.production.megacredits).eq(1);
    expect(player.production.steel + player.production.energy + player.production.titanium + player.production.plants).eq(0);
  });

  it('first action: does nothing when the deck is empty', () => {
    game.projectDeck.drawPile.length = 0;
    game.projectDeck.discardPile.length = 0;
    expect(card.initialAction(player)).is.undefined;
    expect(player.production.megacredits).eq(0);
  });

  it('action needs a card in hand and 5 M€', () => {
    player.cardsInHand.length = 0;
    player.megaCredits = 10;
    expect(card.canAct(player)).is.false;
    player.cardsInHand.push(fakeCard());
    expect(card.canAct(player)).is.true;
    player.megaCredits = 4;
    expect(card.canAct(player)).is.false;
  });

  it('action: pay 5 M€, discard a card, raise a production for each space or plant tag on it', () => {
    const discarded = fakeCard({tags: [Tag.SPACE, Tag.PLANT, Tag.PLANT]});
    const kept = fakeCard();
    player.cardsInHand.push(discarded, kept);
    player.megaCredits = 10;
    const select = cast(card.action(player), SelectCard);
    select.cb([discarded]);
    expect(player.megaCredits).eq(5);
    expect(player.cardsInHand).not.includes(discarded);
    expect(player.cardsInHand).includes(kept);
    expect(game.projectDeck.discardPile).includes(discarded);
    expect(player.production.titanium).eq(1);
    expect(player.production.plants).eq(2);
  });

  it('action: a card with none of those tags gives nothing (unlike the first action)', () => {
    const discarded = fakeCard({tags: [Tag.JOVIAN]});
    player.cardsInHand.push(discarded);
    player.megaCredits = 5;
    cast(card.action(player), SelectCard).cb([discarded]);
    expect(player.megaCredits).eq(0);
    expect(player.production.megacredits).eq(0);
  });
});
