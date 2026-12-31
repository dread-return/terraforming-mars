import {expect} from 'chai';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {addGreenery, runAllActions} from '../../TestingUtils';
import {IGame} from '@/server/IGame';
import {Game} from '@/server/Game';
import {ICorporationCard} from '@/server/cards/corporation/ICorporationCard';
import {NewTech} from '@/server/cards/epic/NewTech';
import {KongInc} from '@/server/cards/epic/KongInc';
import {Tron} from '@/server/cards/epic/Tron';
import {WingspearsCorp} from '@/server/cards/eternity/WingspearsCorp';
import {Vipers} from '@/server/cards/eternity/Vipers';
import {OrOptions} from '@/server/inputs/OrOptions';
import {SelectCard} from '@/server/inputs/SelectCard';
import {Phase} from '@/common/Phase';
import {Tag} from '@/common/cards/Tag';
import {cast} from '@/common/utils/utils';

/** Corporations that depend on which action their owner is taking, tested by playing real turns. */
describe('ActionOrder', () => {
  let game: IGame;
  let player: TestPlayer;
  let other: TestPlayer;

  beforeEach(() => {
    [game, player, other] = testGame(2);
    game.phase = Phase.ACTION;
    player.megaCredits = 100;
    other.megaCredits = 100;
  });

  function playCorporation(owner: TestPlayer, corp: ICorporationCard) {
    owner.playCorporationCard(corp);
    owner.pendingInitialActions = [];
    runAllActions(game);
    owner.popWaitingFor();
  }

  function startTurn(p: TestPlayer) {
    player.popWaitingFor();
    other.popWaitingFor();
    (game as Game)['startActionsForPlayer'](p);
  }

  function menu(p: TestPlayer): OrOptions {
    return cast(p.getWaitingFor(), OrOptions);
  }

  function optionIndex(p: TestPlayer, title: string): number {
    return menu(p).options.findIndex((o) => (typeof o.title === 'string' ? o.title : o.title.message) === title);
  }

  function choose(p: TestPlayer, title: string) {
    p.process({type: 'or', index: optionIndex(p, title), response: {type: 'option'}});
  }

  /** Takes an action that does nothing else. */
  function takeAction(p: TestPlayer) {
    p.popWaitingFor();
    p['finishAction'](false);
  }

  function offersAction(p: TestPlayer, corp: ICorporationCard): boolean {
    const idx = optionIndex(p, 'Perform an action from a played card');
    return idx !== -1 && cast(menu(p).options[idx], SelectCard).cards.some((c) => c.name === corp.name);
  }

  it('New Tech: only the first action of each generation', () => {
    const newTech = new NewTech();
    playCorporation(player, newTech);

    for (let generation = 1; generation <= 3; generation++) {
      game.generation = generation;
      player.runProductionPhase();
      player.megaCredits = 100;

      // Opponents acting first doesn't matter.
      startTurn(other);
      takeAction(other);

      startTurn(player);
      expect(offersAction(player, newTech), `generation ${generation}`).is.true;
      takeAction(player);
      expect(offersAction(player, newTech)).is.false;
      startTurn(player);
      expect(offersAction(player, newTech)).is.false;
    }
  });

  it('New Tech: pays 1 M€ for a science card', () => {
    const newTech = new NewTech();
    playCorporation(player, newTech);
    player.megaCredits = 100;
    player.cardsInHand = [];
    startTurn(player);

    player.process({
      type: 'or',
      index: optionIndex(player, 'Perform an action from a played card'),
      response: {type: 'card', cards: [newTech.name]},
    });

    expect(player.megaCredits).eq(99);
    expect(player.cardsInHand).has.length(1);
    expect(player.cardsInHand[0].tags).includes(Tag.SCIENCE);
    expect(offersAction(player, newTech)).is.false;
  });

  for (const run of [
    {title: 'as the first action of a turn', actionsBefore: 0},
    {title: 'as the last action of a turn', actionsBefore: 1},
  ] as const) {
    it('Wingspears Corp: the action after a greenery ignores global requirements, ' + run.title, () => {
      playCorporation(player, new WingspearsCorp());
      const animal = new Vipers();
      startTurn(player);
      for (let i = 0; i < run.actionsBefore; i++) {
        takeAction(player);
      }
      addGreenery(player);
      expect(animal.canPlay(player)).is.false;
      takeAction(player);
      if (run.actionsBefore === 1) {
        startTurn(player);
      }
      expect(animal.canPlay(player)).is.true;
      takeAction(player);
      expect(animal.canPlay(player)).is.false;
    });
  }

  it('Wingspears Corp: ending the turn keeps the effect for the next action', () => {
    playCorporation(player, new WingspearsCorp());
    startTurn(player);
    addGreenery(player);
    takeAction(player);
    choose(player, 'End Turn');
    startTurn(player);
    expect(new Vipers().canPlay(player)).is.true;
  });

  it('Kong.Inc: every action costs a plant once the others have passed', () => {
    playCorporation(player, new KongInc());
    player.plants = 5;
    game.playerHasPassed(other);
    startTurn(player);
    for (let i = 0; i < 4; i++) {
      takeAction(player);
    }
    expect(player.plants).eq(1);
  });

  it('TRON: every action of the last player counts', () => {
    const tron = new Tron();
    playCorporation(player, tron);
    const before = tron.resourceCount;
    game.playerHasPassed(player);
    startTurn(other);
    other.megaCredits = 0;
    for (let i = 0; i < 4; i++) {
      takeAction(other);
    }
    expect(tron.resourceCount).eq(before + 4);
  });
});
