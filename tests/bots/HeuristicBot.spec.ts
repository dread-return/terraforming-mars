import {expect} from 'chai';
import {OrOptionsResponse} from '../../src/common/inputs/InputResponse';
import {BoardName} from '../../src/common/boards/BoardName';
import {Phase} from '../../src/common/Phase';
import {PLAYER_COLORS} from '../../src/common/Color';
import {SeededRandom} from '../../src/common/utils/Random';
import {isGameId, isPlayerId, isSpectatorId, safeCast} from '../../src/common/Types';
import {BotDriver} from '../../src/server/bots/BotDriver';
import {EASY_STYLE, HeuristicBot, MEDIUM_STYLE, trimDecks} from '../../src/server/bots/HeuristicBot';
import * as StateValue from '../../src/server/bots/StateValue';
import {RandomBot} from '../../src/server/bots/RandomBot';
import {Database} from '../../src/server/database/Database';
import {Game} from '../../src/server/Game';
import {gameOptionsFromConfig} from '../../src/server/game/GameOptionsFromConfig';
import {Simulation} from '../../src/server/game/Simulation';
import {IGame} from '../../src/server/IGame';
import {IPlayer} from '../../src/server/IPlayer';
import {OrOptions} from '../../src/server/inputs/OrOptions';
import {SelectOption} from '../../src/server/inputs/SelectOption';
import {Player} from '../../src/server/Player';
import {generateRandomId} from '../../src/server/utils/server-ids';
import {baseConfig} from '../../src/tools/botGameConfig';
import {BotDifficulty} from '../../src/common/game/NewGameConfig';
import {testGame} from '../TestGame';
import {RelativisticReverberation} from '../../src/server/cards/eternity/RelativisticReverberation';
import {DomeValley} from '../../src/server/cards/eternity/DomeValley';
import {Merger} from '../../src/server/cards/promo/Merger';
import {Donation} from '../../src/server/cards/prelude/Donation';
import {SelectCard} from '../../src/server/inputs/SelectCard';
import {PreludesExpansion} from '../../src/server/preludes/PreludesExpansion';
import {IPreludeCard} from '../../src/server/cards/prelude/IPreludeCard';

function newBotGame(levels: ReadonlyArray<BotDifficulty>): IGame {
  const config = baseConfig(levels.length);
  const players = config.players.map((p, i) => {
    const player = new Player(p.name, p.color ?? PLAYER_COLORS[i], false, 0, safeCast(generateRandomId('p'), isPlayerId));
    player.botDifficulty = levels[i];
    return player;
  });
  return Game.newInstance(
    safeCast(generateRandomId('g'), isGameId), players, players[0].id, safeCast(generateRandomId('s'), isSpectatorId),
    gameOptionsFromConfig(config, BoardName.THARSIS), new SeededRandom(0.42));
}

function isActionMenu(player: IPlayer): boolean {
  const input = player.getWaitingFor();
  return input instanceof OrOptions && input.options.some((o) => o instanceof SelectOption && o.title === 'Pass for this generation');
}

/** Plays with easy bots until a medium bot is looking at its action menu in generation 3. */
function gameAtAMediumMenu(): {game: IGame, player: IPlayer, driver: BotDriver} {
  const game = newBotGame(['medium', 'easy']);
  const driver = new BotDriver({easy: new RandomBot(new SeededRandom(0.3)), medium: new HeuristicBot(new SeededRandom(0.4))});
  // Let the medium bot's own turns be played by easy until generation 3 so the test is about one decision.
  const easyDriver = new BotDriver({easy: new RandomBot(new SeededRandom(0.3)), medium: new RandomBot(new SeededRandom(0.3))});
  for (let i = 0; i < 20000; i++) {
    const waiting = BotDriver.waitingBot(game);
    if (waiting === undefined) {
      break;
    }
    if (game.generation >= 3 && waiting.botDifficulty === 'medium' && isActionMenu(waiting)) {
      return {game, player: waiting, driver};
    }
    easyDriver.step(game);
  }
  throw new Error('never reached a medium action menu');
}

describe('HeuristicBot', () => {
  it('tries every menu entry before a second variant of any, so one entry with many free variants cannot crowd out the rest', () => {
    const or = (index: number, card: string) => ({type: 'or', index, response: {type: 'card', cards: [card]}} as unknown as OrOptionsResponse);
    // 30 free ways to take entry 8 (one per card to discard), and one standard project that costs 14.
    const trials = [
      ...Array.from({length: 30}, (_, i) => ({response: or(8, `card ${i}`), cost: 0})),
      {response: or(7, 'Asteroid:SP'), cost: 14},
    ];
    const ordered = HeuristicBot.roundRobin(trials).slice(0, 24);
    expect(ordered.map((t) => (t.response as {index: number}).index)).includes(7);
    expect(ordered[0].cost).eq(0);
    expect((ordered[1].response as {index: number}).index).eq(7);
  });

  it('answers the copy\'s menu by entry name when the copy lists its entries differently', () => {
    const real = ['Perform an action from a played card', 'Play project card', 'Standard projects'];
    const copy = new OrOptions(new SelectOption('Play project card'), new SelectOption('Standard projects'));
    const response = HeuristicBot.matchMenu({type: 'or', index: 2, response: {type: 'option'}}, real, copy);
    expect((response as {index: number}).index).eq(1);
  });

  it('keeps the top of the discard pile on its copies (Black Hole Probe and Junk Ventures act on it)', () => {
    const [game] = testGame(2);
    game.projectDeck.discardPile.push(...game.projectDeck.drawPile.splice(0, 5));
    expect(trimDecks(game.serialize()).projectDeck.discardPile).has.length(5);
  });

  it('takes a pending first action even when it gains nothing, instead of passing every generation', () => {
    const [game, player] = testGame(2, {expansions: {eternity: true, prelude: true}});
    game.phase = Phase.ACTION;
    // Nothing for Relativistic Reverberation to copy, so its first action is worth nothing.
    player.pendingInitialActions.push(new RelativisticReverberation() as never);
    player.takeAction();
    const menu = player.getWaitingFor() as OrOptions;
    const first = menu.options.findIndex((o) => o instanceof SelectOption && typeof o.title !== 'string' && o.title.message.startsWith('Take first action'));
    expect(first).gte(0);
    const response = new HeuristicBot(new SeededRandom(0.5)).decide(menu, player, 0);
    expect((response as {index: number}).index).eq(first);
  });

  it('plays a few generations against a random bot without the engine rejecting anything', () => {
    const game = newBotGame(['medium', 'easy']);
    const driver = new BotDriver({easy: new RandomBot(new SeededRandom(0.3)), medium: new HeuristicBot(new SeededRandom(0.4))});

    let steps = 0;
    while (game.phase !== Phase.END && game.generation < 4 && driver.step(game) !== undefined) {
      steps++;
      expect(steps).lt(5000);
    }
    expect(game.generation).gte(4);
    // Anything the engine refused (a plan that no longer fit, a payment that fell short) shows up here.
    expect(driver.rejections.size).eq(0);
  });

  it('does not simply pass when it holds a cheap card that pays off', () => {
    const {player} = gameAtAMediumMenu();
    const menu = player.getWaitingFor() as OrOptions;
    const pass = menu.options.findIndex((o) => o instanceof SelectOption && o.title === 'Pass for this generation');
    // Everyone has something worth doing by generation 3, so a bot that ever acts will act here.
    const decisions = new Set<number>();
    for (let seed = 1; seed <= 3; seed++) {
      const response = new HeuristicBot(new SeededRandom(seed / 10)).decide(menu, player, 0);
      decisions.add((response as {index: number}).index);
    }
    expect(decisions.has(pass) && decisions.size === 1, `decisions: ${[...decisions]}`).is.false;
  });

  it('does not save or change the real game while it thinks', () => {
    const {game, player} = gameAtAMediumMenu();
    const menu = player.getWaitingFor()!;

    let saves = 0;
    const original = Database.getInstance;
    (Database as unknown as {getInstance: () => unknown}).getInstance = () => new Proxy({}, {
      get: (_, name: string) => name === 'saveGame' ?
        () => {
          saves++;
          return Promise.resolve();
        } :
        () => Promise.resolve(undefined),
    });
    try {
      const before = JSON.stringify(game.serialize());
      new HeuristicBot(new SeededRandom(0.5)).decide(menu, player, 0);
      expect(saves).eq(0);
      expect(JSON.stringify(game.serialize())).eq(before);
      expect(Simulation.active).is.false;
    } finally {
      (Database as unknown as {getInstance: unknown}).getInstance = original;
    }
  });

  it('carries out an action it planned without the engine refusing a step', () => {
    const {game, player, driver} = gameAtAMediumMenu();
    const generation = game.generation;
    // The menu, then whatever the chosen action asks, until it is someone else's turn or the next menu.
    let answered = 0;
    do {
      driver.step(game);
      answered++;
    } while (answered < 40 && BotDriver.waitingBot(game) === player && !isActionMenu(player) && game.generation === generation);
    expect(answered).gt(0);
    expect(driver.rejections.size).eq(0);
  });
});

describe('bots and leftover resources', () => {
  for (const level of ['easy', 'medium'] as const) {
    it(`${level}: converts heat into temperature instead of passing with it`, () => {
      const {game, player} = gameAtAMediumMenu();
      // Nothing to do but convert heat: no money, no cards, no plants, temperature not maxed.
      player.heat = 9;
      player.megaCredits = 0;
      player.plants = 0;
      player.cardsInHand.length = 0;
      expect(game.getTemperature()).lt(game.max.temperature);
      player.takeAction();
      const menu = player.getWaitingFor() as OrOptions;
      const convert = menu.options.findIndex((o) => o.title === 'Convert 8 heat into temperature');
      expect(convert).gte(0);
      const bot = level === 'easy' ?
        new HeuristicBot(new SeededRandom(0.5), 50, undefined, EASY_STYLE) :
        new HeuristicBot(new SeededRandom(0.5), 50);
      const response = bot.decide(menu, player, 0) as {index: number};
      expect(response.index).eq(convert);
    });
  }
});

describe('bots and leftover resources, when nothing else got tried', () => {
  it('converts heat before passing even if the conversion was never among the options it had time for', () => {
    const {game, player} = gameAtAMediumMenu();
    player.heat = 9;
    player.plants = 0;
    expect(game.getTemperature()).lt(game.max.temperature);
    player.takeAction();
    const menu = player.getWaitingFor() as OrOptions;
    const convert = menu.options.findIndex((o) => o.title === 'Convert 8 heat into temperature');
    expect(convert).gte(0);
    // A bot that runs out of time before trying anything.
    const bot = new HeuristicBot(new SeededRandom(0.5), 50, undefined, {...MEDIUM_STYLE, maxTrials: 0});
    const response = bot.decide(menu, player, 0) as {index: number};
    expect(response.index).eq(convert);
  });
});

describe('bots and awards', () => {
  it('only funds an award it clearly leads', () => {
    const [/* game */, player, other] = testGame(2);
    const scores = new Map<IPlayer, number>();
    const award = {getScore: (p: IPlayer) => scores.get(p) ?? 0};
    scores.set(player, 5).set(other, 5);
    expect(HeuristicBot.leadsAward(award, player, 3), 'tied').is.false;
    scores.set(player, 6);
    expect(HeuristicBot.leadsAward(award, player, 3), 'ahead by 1').is.false;
    expect(HeuristicBot.leadsAward(award, player, 1), 'ahead by 1 in the last generation').is.true;
    scores.set(player, 8);
    expect(HeuristicBot.leadsAward(award, player, 3), 'ahead by 3').is.true;
    scores.set(player, 20).set(other, 18);
    expect(HeuristicBot.leadsAward(award, player, 3), '20 vs 18 is too close').is.false;
    scores.set(other, 16);
    expect(HeuristicBot.leadsAward(award, player, 3), '20 vs 16').is.true;
    scores.set(player, 3).set(other, 5);
    expect(HeuristicBot.leadsAward(award, player, 1), 'behind').is.false;
  });

  it('wants a wider lead before the last generations', () => {
    const [/* game */, player, other] = testGame(2);
    const scores = new Map<IPlayer, number>();
    const award = {getScore: (p: IPlayer) => scores.get(p) ?? 0};
    scores.set(player, 8).set(other, 6);
    expect(HeuristicBot.leadsAward(award, player, 3), 'ahead by 2 late').is.true;
    expect(HeuristicBot.leadsAward(award, player, 6), 'ahead by 2 early').is.false;
    scores.set(other, 5);
    expect(HeuristicBot.leadsAward(award, player, 6), 'ahead by 3 early').is.true;
  });

  it('may fund the first award mid-game, the others near the end', () => {
    const [game, player] = testGame(2);
    const first = HeuristicBot.awardHorizon(game);
    expect(first).gt(3);
    game.fundAward(player, game.awards[0]);
    expect(HeuristicBot.awardHorizon(game)).eq(3);
  });
});

describe('bots and double preludes', () => {
  for (const level of ['easy', 'medium'] as const) {
    const bot = () => level === 'easy' ?
      new HeuristicBot(new SeededRandom(0.5), 50, undefined, EASY_STYLE) :
      new HeuristicBot(new SeededRandom(0.5), 50);

    it(`${level}: never gives up Merger to a double prelude`, () => {
      const [/* game */, player] = testGame(2, {expansions: {eternity: true, prelude: true}});
      const merger = new Merger();
      const donation = new Donation();
      const input = new SelectCard('Select the prelude you give up (this card counts as 2 preludes)', 'Discard', [merger, donation]);
      const response = bot().decide(input, player, 0) as {cards: Array<string>};
      expect(response.cards).deep.eq([donation.name]);
    });

    it(`${level}: plays Merger before a double prelude`, () => {
      const [/* game */, player] = testGame(2, {expansions: {eternity: true, prelude: true}});
      const cards: Array<IPreludeCard> = [new DomeValley(), new Merger(), new Donation()];
      player.preludeCardsInHand.push(...cards);
      const input = PreludesExpansion.selectPreludeToPlay(player, cards);
      const response = bot().decide(input, player, 0) as {cards: Array<string>};
      expect(response.cards).deep.eq([cards[1].name]);
    });
  }
});

describe('easy bot', () => {
  it('plays a few generations against the medium bot without the engine rejecting anything', () => {
    const game = newBotGame(['easy', 'medium']);
    const driver = new BotDriver({
      easy: new HeuristicBot(new SeededRandom(0.2), Infinity, StateValue, EASY_STYLE),
      medium: new HeuristicBot(new SeededRandom(0.4), Infinity),
    });
    let steps = 0;
    while (game.phase !== Phase.END && game.generation < 3 && driver.step(game) !== undefined) {
      steps++;
      expect(steps).lt(5000);
      // Keep playing.
    }
    expect(game.generation).gte(3);
    expect([...driver.rejections.keys()]).deep.eq([]);
  });

  it('is what easy seats get by default', () => {
    expect(BotDriver.defaultBots().easy).instanceOf(HeuristicBot);
  });
});
