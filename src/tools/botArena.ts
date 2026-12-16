/**
 * Plays bots of different difficulties against each other and reports who wins. For tuning the medium bot.
 *
 *   npx tsx src/tools/botArena.ts --games 20 --players 2 --seats easy,medium
 *
 * Options: --games N (default 10), --players N (default as many as --seats), --seats LIST (comma separated difficulties,
 * default easy,medium; the list repeats to fill the table), --seed N (default 1), --max-gen N (default 14),
 * --board NAME (default Tharsis), --expansions LIST (comma separated expansion keys to tick on top of the defaults,
 * e.g. prelude,venus,colonies,turmoil), --ares-extreme (Ares with its extreme variant), --draft (draft the opening hand,
 * preludes, CEOs and every research phase), --giga-turmoil (Giga Turmoil, with its party draft), --crises (Crises).
 *
 * Besides the difficulties, a seat can be `medium-face` (the medium bot choosing cards by their face, as before it
 * priced them), `medium-metal` (the medium bot counting steel and titanium it can't spend at full value), `medium-v1` (the medium bot with the first value model, StateValueV1, to
 * check that a change to the value model is an improvement) or `random` (the random bot easy used to be).
 *
 * The seats rotate between games so that no difficulty always has the first move. A game that reaches --max-gen is
 * scored as it stands.
 */
import {CardType} from '../common/cards/CardType';
import {BoardName} from '../common/boards/BoardName';
import {BOT_DIFFICULTIES, BotDifficulty} from '../common/game/NewGameConfig';
import {SeededRandom} from '../common/utils/Random';
import {Phase} from '../common/Phase';
import {isGameId, isPlayerId, isSpectatorId, safeCast} from '../common/Types';
import {generateRandomId} from '../server/utils/server-ids';
import {baseConfig} from './botGameConfig';

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : fallback;
}

async function main() {
  const {globalInitialize} = await import('../server/globalInitialize');
  const {Database} = await import('../server/database/Database');
  const {Game} = await import('../server/Game');
  const {Player} = await import('../server/Player');
  const {gameOptionsFromConfig} = await import('../server/game/GameOptionsFromConfig');
  const {calculateVictoryPoints} = await import('../server/game/calculateVictoryPoints');
  const {BotDriver} = await import('../server/bots/BotDriver');
  const {RandomBot} = await import('../server/bots/RandomBot');
  const {HeuristicBot, EASY_STYLE, MEDIUM_STYLE} = await import('../server/bots/HeuristicBot');
  const StateValue = await import('../server/bots/StateValue');

  globalInitialize();
  // Nothing here should reach a database. Games are not saved.
  const lists = new Set(['getGameIds', 'getSaveIds', 'getParticipants', 'getSessions', 'purgeUnfinishedGames']);
  (Database as unknown as {getInstance: () => unknown}).getInstance = () => new Proxy({}, {
    get: (_, name: string) => () => Promise.resolve(lists.has(name) ? [] : undefined),
  });

  const StateValueV1 = await import('../server/bots/StateValueV1');
  const VARIANTS: Record<string, BotDifficulty> = {'medium-v1': 'medium', 'medium-face': 'medium', 'medium-metal': 'medium', 'random': 'easy'};
  /** The medium bot valuing steel and titanium at face value whether or not it can spend them (WEIGHTS.metalUse off). */
  class MetalBot extends HeuristicBot {
    public override decide(...args: Parameters<InstanceType<typeof HeuristicBot>['decide']>): ReturnType<InstanceType<typeof HeuristicBot>['decide']> {
      const saved = StateValue.WEIGHTS.metalUse;
      StateValue.WEIGHTS.metalUse = 0;
      try {
        return super.decide(...args);
      } finally {
        StateValue.WEIGHTS.metalUse = saved;
      }
    }
  }
  const seats = arg('seats', 'easy,medium').split(',').map((s) => s.trim());
  for (const seat of seats) {
    if (!(BOT_DIFFICULTIES as ReadonlyArray<string>).includes(seat) && VARIANTS[seat] === undefined) {
      throw new Error(`Unknown seat '${seat}'. Choose from ${[...BOT_DIFFICULTIES, ...Object.keys(VARIANTS)].join(', ')}.`);
    }
  }
  const expansions = arg('expansions', '').split(',').map((s) => s.trim()).filter((s) => s.length > 0);
  const playerCount = Number(arg('players', String(seats.length)));
  const games = Number(arg('games', '10'));
  const seed = Number(arg('seed', '1'));
  const maxGen = Number(arg('max-gen', '14'));
  const board = arg('board', BoardName.THARSIS) as BoardName;

  const wins: Record<string, number> = {};
  const points: Record<string, Array<number>> = {};
  const finished: Array<boolean> = [];
  const started = Date.now();

  for (let g = 0; g < games; g++) {
    // SeededRandom wants a seed in [0, 1).
    const rng = new SeededRandom(((seed * 1000 + g) * 0.6180339887) % 1);
    const engineRandom = new SeededRandom(((seed * 1000 + g) * 0.7548776662) % 1);
    Math.random = () => engineRandom.next();

    // Seat i plays difficulty seats[(i + g) % seats.length]: the table rotates.
    const levels: Array<string> = [];
    for (let i = 0; i < playerCount; i++) {
      levels.push(seats[(i + g) % seats.length]);
    }
    const config = baseConfig(playerCount);
    if (process.argv.includes('--draft')) {
      // Leo's table drafts everything: the opening hand, preludes, CEOs and every research phase.
      config.draftVariant = true;
      config.initialDraft = true;
      config.preludeDraftVariant = true;
      config.ceosDraftVariant = true;
    }
    if (process.argv.includes('--giga-turmoil')) {
      config.expansions.turmoil = true;
      config.gigaTurmoil = true;
    }
    if (process.argv.includes('--crises')) {
      config.expansions.turmoil = true;
      config.crises = true;
    }
    if (process.argv.includes('--ares-extreme')) {
      config.expansions.ares = true;
      config.aresExtremeVariant = true;
    }
    for (const expansion of expansions) {
      if (!(expansion in config.expansions)) {
        throw new Error(`Unknown expansion '${expansion}'.`);
      }
      (config.expansions as Record<string, boolean>)[expansion] = true;
    }
    const players = config.players.map((p, i) => {
      const player = new Player(p.name, p.color, p.beginner, p.handicap, safeCast(generateRandomId('p'), isPlayerId));
      player.botDifficulty = VARIANTS[levels[i]] ?? levels[i] as BotDifficulty;
      return player;
    });
    const options = gameOptionsFromConfig(config, board);
    const game = Game.newInstance(safeCast(generateRandomId('g'), isGameId), players, players[0].id, safeCast(generateRandomId('s'), isSpectatorId), options, new SeededRandom(rng.next()));
    const bots: Record<string, InstanceType<typeof RandomBot> | InstanceType<typeof HeuristicBot>> = {
      'easy': new HeuristicBot(rng, Infinity, StateValue, EASY_STYLE),
      'random': new RandomBot(rng),
      'medium': new HeuristicBot(rng, Infinity),
      'medium-v1': new HeuristicBot(rng, Infinity, StateValueV1),
      'medium-face': new HeuristicBot(rng, Infinity, StateValue, {...MEDIUM_STYLE, priceCards: false}),
      'medium-metal': new MetalBot(rng, Infinity),
    };
    const driver = new BotDriver((player) => bots[levels[players.indexOf(player as typeof players[number])]]);
    const isOver = () => game.phase === Phase.END;
    while (!isOver() && game.generation <= maxGen && driver.step(game) !== undefined) {
      // Keep playing.
    }

    const scores = players.map((p) => calculateVictoryPoints(p).total);
    if (process.argv.includes('--verbose')) {
      // Who played what, and anything the engine turned down.
      players.forEach((p, i) => {
        const corps = [...p.tableau].filter((c) => c.type === CardType.CORPORATION).map((c) => c.name).join(' + ') || 'no corporation';
        console.log(`  ${levels[i]}: ${corps}, TR ${p.terraformRating}, ${scores[i]} VP, ${p.tableau.length} cards played`);
      });
      for (const [kind, count] of driver.rejections) {
        console.log(`  rejected: ${kind} ×${count}`);
      }
    }
    const top = Math.max(...scores);
    const winners = players.filter((_, i) => scores[i] === top);
    for (const w of winners) {
      const level = levels[players.indexOf(w)];
      wins[level] = (wins[level] ?? 0) + 1 / winners.length;
    }
    players.forEach((_, i) => (points[levels[i]] ??= []).push(scores[i]));
    finished.push(isOver());
    console.log(`game ${g + 1}/${games}: ${levels.map((l, i) => `${l}=${scores[i]}`).join(' ')} gen ${game.generation}${isOver() ? '' : ' (capped)'}`);
  }

  const seconds = (Date.now() - started) / 1000;
  console.log(`\n${games} games, ${finished.filter(Boolean).length} finished, ${seconds.toFixed(0)}s`);
  for (const level of new Set(seats)) {
    const list = points[level] ?? [];
    const avg = list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);
    console.log(`${level}: ${(wins[level] ?? 0).toFixed(1)} wins, average ${avg.toFixed(1)} VP over ${list.length} seats`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
