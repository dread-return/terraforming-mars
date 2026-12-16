import {expect} from 'chai';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {IGame} from '../../../src/server/IGame';
import {fakeCard, runAllActions} from '../../TestingUtils';
import {cast} from '../../../src/common/utils/utils';
import {OrOptions} from '../../../src/server/inputs/OrOptions';
import {SelectCard} from '../../../src/server/inputs/SelectCard';
import {SelectOption} from '../../../src/server/inputs/SelectOption';
import {Scavenger} from '../../../src/server/cards/epic/Scavenger';
import {IPreludeCard} from '../../../src/server/cards/prelude/IPreludeCard';
import {Donation} from '../../../src/server/cards/prelude/Donation';
import {Loan} from '../../../src/server/cards/prelude/Loan';
import {BusinessEmpire} from '../../../src/server/cards/prelude/BusinessEmpire';
import {AlliedBanks} from '../../../src/server/cards/prelude/AlliedBanks';

describe('Scavenger', () => {
  let card: Scavenger;
  let game: IGame;
  let player: TestPlayer;

  beforeEach(() => {
    card = new Scavenger();
    [game, player] = testGame(2, {expansions: {prelude: true}});
    player.playCorporationCard(card);
    runAllActions(game);
    game.projectDeck.discardPile.length = 0;
    game.preludeDeck.discardPile.length = 0;
  });

  /* Answers "play another discarded prelude?" with yes and picks `prelude`. */
  function playPrelude(input: unknown, prelude: IPreludeCard) {
    const options = cast(input, OrOptions);
    const select = cast(options.options[0].cb(), SelectCard<IPreludeCard>);
    expect(select.cb([prelude])).is.undefined;
    runAllActions(game);
  }

  it('starts with 0 M€', () => {
    expect(player.megaCredits).eq(0);
  });

  it('first action: takes any discarded project cards for free', () => {
    const a = fakeCard();
    const b = fakeCard();
    game.projectDeck.discardPile.push(a, b);
    const select = cast(card.initialAction(player), SelectCard);
    expect(select.cards).deep.eq([a, b]);
    select.cb([b]);
    expect(player.cardsInHand).includes(b);
    expect(player.cardsInHand).not.includes(a);
    expect(game.projectDeck.discardPile).deep.eq([a]);
    expect(player.megaCredits).eq(0);
  });

  it('first action: with no discarded project cards, goes straight to the preludes', () => {
    game.preludeDeck.discardPile.push(new Donation());
    const options = cast(card.initialAction(player), OrOptions);
    expect(options.options).to.have.length(2);
  });

  it('first action: plays up to 3 discarded preludes, one at a time, and takes them out of the discard pile', () => {
    const donation = new Donation();
    const loan = new Loan();
    const empire = new BusinessEmpire();
    const bank = new AlliedBanks();
    game.preludeDeck.discardPile.push(donation, loan, empire, bank);

    playPrelude(card.initialAction(player), donation);
    expect(player.megaCredits).eq(21);
    expect(game.preludeDeck.discardPile).not.includes(donation);

    playPrelude(player.popWaitingFor(), loan);
    expect(player.megaCredits).eq(51);
    expect(player.production.megacredits).eq(-2);

    playPrelude(player.popWaitingFor(), bank);
    expect(player.production.megacredits).eq(2);
    expect(game.preludeDeck.discardPile).deep.eq([empire]);

    // Three played: no more are offered.
    expect(player.popWaitingFor()).is.undefined;
    for (const prelude of [donation, loan, bank]) {
      expect(player.playedCards.asArray()).includes(prelude);
    }
  });

  it('first action: may stop playing preludes early', () => {
    game.preludeDeck.discardPile.push(new Donation(), new Loan());
    const options = cast(card.initialAction(player), OrOptions);
    expect(cast(options.options[1], SelectOption).cb(undefined)).is.undefined;
    runAllActions(game);
    expect(player.popWaitingFor()).is.undefined;
    expect(game.preludeDeck.discardPile).to.have.length(2);
  });

  it('first action: no preludes without the Prelude expansion', () => {
    const [plainGame, plainPlayer] = testGame(2);
    const scavenger = new Scavenger();
    plainPlayer.playCorporationCard(scavenger);
    runAllActions(plainGame);
    plainGame.projectDeck.discardPile.length = 0;
    plainGame.preludeDeck.discardPile.push(new Donation());
    expect(scavenger.initialAction(plainPlayer)).is.undefined;
  });

  it('research: with nothing to buy, just moves on', () => {
    let done = false;
    const option = cast(Scavenger.research(player, () => done = true), SelectOption);
    option.cb(undefined);
    expect(done).is.true;
  });

  it('research: with no M€ after generation 1, there is nothing to buy', () => {
    game.generation = 2;
    player.megaCredits = 0;
    game.projectDeck.discardPile.push(fakeCard());
    let done = false;
    cast(Scavenger.research(player, () => done = true), SelectOption).cb(undefined);
    expect(done).is.true;
    expect(player.cardsInHand).is.empty;
  });
});
