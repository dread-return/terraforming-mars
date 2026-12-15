import {expect} from 'chai';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {IGame} from '../../../src/server/IGame';
import {addGreenery, fakeCard, runAllActions} from '../../TestingUtils';
import {cast} from '../../../src/common/utils/utils';
import {CardName} from '../../../src/common/cards/CardName';
import {Tag} from '../../../src/common/cards/Tag';
import {Phase} from '../../../src/common/Phase';
import {SpaceBonus} from '../../../src/common/boards/SpaceBonus';
import {SpaceType} from '../../../src/common/boards/SpaceType';
import {OrOptions} from '../../../src/server/inputs/OrOptions';
import {SelectAmount} from '../../../src/server/inputs/SelectAmount';
import {SelectCard} from '../../../src/server/inputs/SelectCard';
import {SelectSpace} from '../../../src/server/inputs/SelectSpace';
import {WindMeyer} from '../../../src/server/cards/epic/WindMeyer';
import {Space} from '../../../src/server/boards/Space';

/* The option whose title starts with `prefix`. */
function pick(options: OrOptions, prefix: string) {
  const option = options.options.find((o) => String(o.title).startsWith(prefix));
  if (option === undefined) {
    throw new Error(`No option starting with ${prefix}: ${options.options.map((o) => o.title).join(', ')}`);
  }
  return option;
}

describe('WindMeyer', () => {
  let card: WindMeyer;
  let game: IGame;
  let player: TestPlayer;

  /* Gives the player `n` power tags (Wind Meyer's own tag counts as 1). */
  function powerTags(n: number) {
    const extra = n - 1;
    if (extra > 0) {
      player.playedCards.push(fakeCard({name: 'power' as CardName, tags: Array(extra).fill(Tag.POWER)}));
    }
  }

  beforeEach(() => {
    card = new WindMeyer();
    [game, player] = testGame(2);
    player.playCorporationCard(card);
    runAllActions(game);
    game.phase = Phase.ACTION;
  });

  it('trade: pay 1 M€ to swap up to X of one resource for another', () => {
    powerTags(2);
    player.megaCredits = 5;
    player.heat = 3;
    const options = cast(card.action(player), OrOptions);
    const give = cast(pick(options, 'Trade').cb(), OrOptions);
    expect(player.megaCredits).eq(4);
    const get = cast(pick(give, 'Give heat').cb(), OrOptions);
    expect(get.options.map((o) => String(o.title))).not.includes('Get heat');
    const amount = cast(pick(get, 'Get steel').cb(), SelectAmount);
    expect(amount.max).eq(2);
    amount.cb(2);
    expect(player.heat).eq(1);
    expect(player.steel).eq(2);
  });

  it('trade is not offered without 1 M€, or with nothing to swap after paying it', () => {
    powerTags(2);
    // Purchase is then the only choice, so it is taken without asking.
    player.megaCredits = 0;
    expect(card.action(player)).is.undefined;
    expect(card.data.last).eq('purchase');

    card.data.last = undefined;
    player.megaCredits = 1;
    expect(card.action(player)).is.undefined;
    expect(card.data.last).eq('purchase');
    expect(player.megaCredits).eq(3);
  });

  it('production: takes the bonus of an empty space next to its tiles, X/2 times', () => {
    powerTags(2);
    // A land space with a plain steel or plant bonus next to it, where the player can put a greenery.
    let target: Space | undefined;
    let home: Space | undefined;
    for (const space of game.board.getAvailableSpacesOnLand(player)) {
      const next = game.board.getAdjacentSpaces(space).find((a) =>
        a.tile === undefined && a.spaceType === SpaceType.LAND && a.bonus.length > 0 && a.bonus.every((b) => b === SpaceBonus.STEEL));
      if (next !== undefined) {
        home = space;
        target = next;
        break;
      }
    }
    expect(target).is.not.undefined;
    addGreenery(player, home!.id);
    runAllActions(game);
    const steel = player.steel;

    const options = cast(card.action(player), OrOptions);
    const select = cast(pick(options, 'Production').cb(), SelectSpace);
    expect(select.spaces).includes(target);
    expect(select.spaces.every((s) => s.tile === undefined && s.bonus.length > 0)).is.true;
    // X = 2 gives 1 pick, so nothing more is asked.
    expect(select.cb(target!)).is.undefined;
    expect(player.steel).eq(steel + target!.bonus.length);
    expect(target!.tile).is.undefined;
  });

  it('production is not offered with no bonus spaces next to its tiles', () => {
    powerTags(4);
    const options = cast(card.action(player), OrOptions);
    expect(options.options.some((o) => String(o.title).startsWith('Production'))).is.false;
  });

  it('research: pay 3 M€ to draw X cards and keep 1', () => {
    powerTags(3);
    player.megaCredits = 10;
    const hand = player.cardsInHand.length;
    const options = cast(card.action(player), OrOptions);
    expect(pick(options, 'Research').cb()).is.undefined;
    runAllActions(game);
    const select = cast(player.popWaitingFor(), SelectCard);
    expect(select.cards).to.have.length(3);
    const kept = select.cards[0];
    const discarded = select.cards.slice(1);
    select.cb([kept]);
    runAllActions(game);
    expect(player.megaCredits).eq(7);
    expect(player.cardsInHand).to.have.length(hand + 1);
    expect(player.cardsInHand).includes(kept);
    for (const c of discarded) {
      expect(game.projectDeck.discardPile).includes(c);
    }
  });

  it('the same choice can\'t be made twice in a row', () => {
    powerTags(3);
    player.megaCredits = 10;
    pick(cast(card.action(player), OrOptions), 'Research').cb();
    runAllActions(game);
    const select = cast(player.popWaitingFor(), SelectCard);
    select.cb([select.cards[0]]);
    runAllActions(game);
    const next = cast(card.action(player), OrOptions);
    expect(next.options.some((o) => String(o.title).startsWith('Research'))).is.false;
    expect(next.options.some((o) => String(o.title).startsWith('Purchase'))).is.true;
  });

  it('with only one choice left, it is taken without asking', () => {
    // Wind Meyer's own power tag: X = 1. With 0 M€ only Purchase is possible.
    player.megaCredits = 0;
    expect(card.action(player)).is.undefined;
    expect(player.megaCredits).eq(1);
    expect(card.data.last).eq('purchase');
    // Trade would cost the only M€ with nothing to swap, so nothing is left: the action can't be used.
    expect(card.canAct(player)).is.false;
    expect(card.action(player)).is.undefined;
    expect(player.megaCredits).eq(1);
  });
});
