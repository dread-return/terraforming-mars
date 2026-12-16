/**
 * Plays whole games with bots in every seat, across many combinations of expansions, boards and options, to find bugs.
 *
 *   npx tsx src/tools/botSim.ts --mode endgame --bots medium  do bot-only games finish? (10 boards and options)
 *   npx tsx src/tools/botSim.ts --mode sweep                  every board, expansion and option on its own, plus player counts
 *   npx tsx src/tools/botSim.ts --mode random --games 200     random combinations
 *   npx tsx src/tools/botSim.ts --mode sink --games 30        everything switched on
 *   npx tsx src/tools/botSim.ts --repro report.json 17        replay job 17 of a report in this process, with stack traces
 *
 * Options: --bots easy|medium|mixed (default easy), --seed N (default 1), --max-gen N (default 30), --out FILE (default botsim-report.json),
 *          --max-steps N (answers per game before it counts as going in circles, default 20000), --jobs N (parallel workers, default 2), --timeout SEC (per game, default 180), --only TEXT (label filter),
 *          --no-roundtrip (don't reload the game from its last save every generation).
 *
 * What counts as a finding:
 *  - crash: the engine threw something that isn't a rejected answer (TypeError, ...), or the player model the browser
 *    would receive could not be built.
 *  - stuck: every answer the bot tried for one input was rejected.
 *  - blocked: nobody is waiting for anything, yet the game isn't over.
 *  - timeout: a game didn't finish in time (usually an endless loop).
 *  - Every generation the game is reloaded from the engine's latest save (like a server restart) and play continues, so a
 *    save that loses state shows up as a crash, stuck or blocked game.
 * A game that reaches --max-gen without ending is fine ("capped"): random bots rarely finish terraforming.
 */
import {fork} from 'node:child_process';
import * as fs from 'node:fs';
import {BoardName, LEGACY_BOARDS} from '../common/boards/BoardName';
import {DEFAULT_EXPANSIONS, EPIC_CORPORATIONS_NEEDS, Expansion} from '../common/cards/GameModule';
import {BOT_DIFFICULTIES, BotDifficulty, NewGameConfig} from '../common/game/NewGameConfig';
import {RandomMAOptionType} from '../common/ma/RandomMAOptionType';
import {Phase} from '../common/Phase';
import {SeededRandom} from '../common/utils/Random';
import {baseConfig} from './botGameConfig';
import {generateRandomId} from '../server/utils/server-ids';
import {safeCast, isGameId, isPlayerId, isSpectatorId} from '../common/Types';

// ---------------------------------------------------------------------------------------------------------------------
// Jobs
// ---------------------------------------------------------------------------------------------------------------------

type Job = {
  label: string,
  config: NewGameConfig,
  seed: number,
  maxGen: number,
  roundtrip: boolean,
  /** Answers allowed in one game. Real games take a few thousand; more means the game is going around in circles. */
  maxSteps: number,
};

type Finding = {
  kind: 'crash' | 'stuck' | 'blocked' | 'timeout' | 'harness',
  /** Short, de-duplicable description. */
  signature: string,
  message: string,
  stack?: string,
};

type JobResult = {
  index: number,
  label: string,
  status: 'finished' | 'capped' | 'failed',
  generation: number,
  steps: number,
  finding?: Finding,
  answered: Record<string, number>,
  rejections: Record<string, number>,
  /** The top of the stack of the first rejection with each message. */
  origins: Record<string, string>,
  millis: number,
};

const BOARDS: ReadonlyArray<BoardName> = Object.values(BoardName);
const EXPANSION_LIST = Object.keys(DEFAULT_EXPANSIONS) as Array<Expansion>;

/** Expansions that only work with another one. The create-game form ticks these too. */
const NEEDS: Partial<Record<Expansion, Array<Expansion>>> = {
  venusphase2: ['venus'],
  mercury: ['colonies', 'turmoil'],
  epic: [...EPIC_CORPORATIONS_NEEDS],
};

function withExpansions(config: NewGameConfig, ...list: Array<Expansion>): NewGameConfig {
  const expansions = {...config.expansions};
  const add = (e: Expansion) => {
    expansions[e] = true;
    NEEDS[e]?.forEach(add);
  };
  list.forEach(add);
  return {...config, expansions};
}

/** One toggle per option, each with the expansion it needs. */
const OPTION_TOGGLES: Array<{name: string, needs?: Array<Expansion>, apply: (c: NewGameConfig) => NewGameConfig, players?: number}> = [
  {name: 'draft', apply: (c) => ({...c, draftVariant: true})},
  {name: 'initialDraft', apply: (c) => ({...c, initialDraft: true})},
  {name: 'preludeDraft', needs: ['prelude'], apply: (c) => ({...c, preludeDraftVariant: true, initialDraft: true})},
  {name: 'ceoDraft', needs: ['ceo'], apply: (c) => ({...c, ceosDraftVariant: true, initialDraft: true})},
  {name: 'solarPhase', apply: (c) => ({...c, solarPhaseOption: true})},
  {name: 'shuffleMap', apply: (c) => ({...c, shuffleMapOption: true})},
  {name: 'randomMA-limited', apply: (c) => ({...c, randomMA: RandomMAOptionType.LIMITED})},
  {name: 'randomMA-full', apply: (c) => ({...c, randomMA: RandomMAOptionType.UNLIMITED})},
  {name: 'modularMA', apply: (c) => ({...c, modularMA: true})},
  {name: 'fanMA', apply: (c) => ({...c, includeFanMA: true})},
  {name: 'aresExtreme', needs: ['ares'], apply: (c) => ({...c, aresExtremeVariant: true})},
  {name: 'gigaTurmoil', needs: ['turmoil'], apply: (c) => ({...c, gigaTurmoil: true})},
  {name: 'crises', needs: ['turmoil'], apply: (c) => ({...c, crises: true})},
  {name: 'agendas-random', needs: ['turmoil'], apply: (c) => ({...c, politicalAgendasExtension: 'Random'})},
  {name: 'agendas-chairman', needs: ['turmoil'], apply: (c) => ({...c, politicalAgendasExtension: 'Chairman'})},
  {name: 'noNegativeEvents', needs: ['turmoil'], apply: (c) => ({...c, removeNegativeGlobalEventsOption: true})},
  {name: 'domesWilderness', apply: (c) => ({...c, domesWilderness: true})},
  {name: 'individualTracks', apply: (c) => ({...c, individualTracks: true})},
  {name: 'moonStdProjects', needs: ['moon'], apply: (c) => ({...c, moonStandardProjectVariant: true})},
  {name: 'moonStdProjects1', needs: ['moon'], apply: (c) => ({...c, moonStandardProjectVariant1: true})},
  {name: 'tradeFleetProject', needs: ['colonies'], apply: (c) => ({...c, coloniesTradeFleetProject: true})},
  {name: 'requireMoon', needs: ['moon'], apply: (c) => ({...c, requiresMoonTrackCompletion: true})},
  {name: 'requireVenus', needs: ['venus'], apply: (c) => ({...c, requiresVenusTrackCompletion: true})},
  {name: 'altVenusBoard', needs: ['venus'], apply: (c) => ({...c, altVenusBoard: true})},
  {name: 'altContamination', needs: ['nuclear'], apply: (c) => ({...c, altContaminationTrack: true})},
  {name: 'twoCorps', apply: (c) => ({...c, twoCorpsVariant: true})},
  {name: 'mergerPlus2P', needs: ['prelude'], apply: (c) => ({...c, mergerPlus2P: true}), players: 2},
  {name: 'soloTR', apply: (c) => ({...c, soloTR: true}), players: 1},
  {name: 'undo', apply: (c) => ({...c, undoOption: true})},
  {name: 'fastMode', apply: (c) => ({...c, fastModeOption: true})},
  {name: 'startingCorps4', apply: (c) => ({...c, startingCorporations: 4})},
];

function sweepJobs(): Array<{label: string, config: NewGameConfig}> {
  const jobs: Array<{label: string, config: NewGameConfig}> = [];
  jobs.push({label: 'base 2p', config: baseConfig(2)});
  for (const n of [1, 3, 4, 5, 6]) {
    jobs.push({label: `players ${n}`, config: baseConfig(n)});
  }
  for (const board of BOARDS) {
    jobs.push({label: `board ${board}`, config: {...baseConfig(2), boards: [board]}});
  }
  for (const e of EXPANSION_LIST) {
    jobs.push({label: `expansion ${e}`, config: withExpansions(baseConfig(2), e)});
  }
  for (const toggle of OPTION_TOGGLES) {
    const config = withExpansions(toggle.apply(baseConfig(toggle.players ?? 2)), ...(toggle.needs ?? []));
    jobs.push({label: `option ${toggle.name}`, config});
  }
  // Pairs that matter: the fan modules that lean on each other.
  jobs.push({label: 'giga turmoil + rob/solaris/ides', config: withExpansions({...baseConfig(3), gigaTurmoil: true}, 'turmoil', 'robantilles', 'solaris', 'idesofmars')});
  jobs.push({label: 'postludes + highorbit + industries', config: withExpansions(baseConfig(2), 'postludes', 'highorbit', 'industries')});
  jobs.push({label: 'giga board', config: {...withExpansions(baseConfig(3), 'postludes', 'industries'), boards: [BoardName.GIGA], individualTracks: true}});
  return jobs;
}

/**
 * Does a bot-only game get to the end? Twelve 2-player games with every expansion on except Underworld, Ares and Epic:
 * Tharsis, Venus required (with and without Venus Phase 2), Moon required, the four Legacy boards, GIGA, and GIGA with
 * Venus and Moon required; then Tharsis and Hellas with Ares in its extreme variant added. Run with --bots medium; the
 * report's generation column is when each game ended.
 */
function endgameJobs(): Array<{label: string, config: NewGameConfig}> {
  const all = EXPANSION_LIST.filter((e) => e !== 'underworld' && e !== 'ares' && e !== 'epic' && e !== 'venusphase2');
  const base = (board: BoardName, extra: Partial<NewGameConfig> = {}, phase2 = false) =>
    ({...withExpansions(baseConfig(2), ...all, ...(phase2 ? ['venusphase2' as Expansion] : [])), boards: [board], ...extra});
  return [
    {label: 'endgame tharsis', config: base(BoardName.THARSIS)},
    {label: 'endgame venus required', config: base(BoardName.THARSIS, {requiresVenusTrackCompletion: true})},
    {label: 'endgame venus required + phase 2', config: base(BoardName.THARSIS, {requiresVenusTrackCompletion: true}, true)},
    {label: 'endgame moon required', config: base(BoardName.THARSIS, {requiresMoonTrackCompletion: true})},
    ...LEGACY_BOARDS.map((board) => ({label: `endgame ${board}`, config: base(board)})),
    {label: 'endgame giga', config: base(BoardName.GIGA)},
    {label: 'endgame giga + venus + moon required', config: base(BoardName.GIGA, {requiresVenusTrackCompletion: true, requiresMoonTrackCompletion: true})},
    {label: 'endgame ares extreme tharsis', config: withExpansions({...base(BoardName.THARSIS), aresExtremeVariant: true}, 'ares')},
    {label: 'endgame ares extreme hellas', config: withExpansions({...base(BoardName.HELLAS), aresExtremeVariant: true}, 'ares')},
  ];
}

function randomJobs(count: number, rng: SeededRandom, allOn: boolean): Array<{label: string, config: NewGameConfig}> {
  const jobs: Array<{label: string, config: NewGameConfig}> = [];
  for (let i = 0; i < count; i++) {
    let config = baseConfig(allOn ? 2 + rng.nextInt(5) : 1 + rng.nextInt(6));
    const chosen = EXPANSION_LIST.filter(() => allOn || rng.next() < 0.4);
    config = withExpansions(config, ...chosen);
    config = {...config, boards: [BOARDS[rng.nextInt(BOARDS.length)]]};
    const applied: Array<string> = [];
    for (const toggle of OPTION_TOGGLES) {
      if (toggle.players !== undefined) {
        continue; // They fix the player count.
      }
      if (allOn || rng.next() < 0.25) {
        if ((toggle.needs ?? []).every((e) => config.expansions[e])) {
          config = toggle.apply(config);
          applied.push(toggle.name);
        }
      }
    }
    const on = EXPANSION_LIST.filter((e) => config.expansions[e]);
    jobs.push({label: `${allOn ? 'sink' : 'random'} ${i}: ${config.players.length}p ${config.boards[0]} [${on.join(',')}] {${applied.join(',')}}`, config});
  }
  return jobs;
}

// ---------------------------------------------------------------------------------------------------------------------
// Running one game (worker side)
// ---------------------------------------------------------------------------------------------------------------------

/** "at Foo.bar (/x/src/server/cards/Baz.ts:12:3)" lines from our own code, first three. */
function ourFrames(stack: string | undefined): string {
  return (stack ?? '').split('\n')
    .filter((line) => line.includes('/src/') && !line.includes('/bots/') && !line.includes('node_modules'))
    .slice(0, 3)
    .map((line) => line.trim().replace(/^at /, '').replace(/\(.*\/src\//, '(src/').replace(/^.*\/src\//, 'src/'))
    .join(' < ');
}

function describeError(e: unknown): {name: string, message: string, stack?: string} {
  if (e instanceof Error) {
    // A "stuck" bot reports the error that kept rejecting it: that is where the problem is.
    if (e.cause instanceof Error) {
      return {name: e.cause.name, message: `${e.message}`, stack: e.cause.stack};
    }
    return {name: e.name, message: e.message, stack: e.stack};
  }
  return {name: 'Error', message: String(e)};
}

/** The engine's global setup may run once per process, and a worker plays many games. */
let initialized = false;

async function runJob(job: Job, index: number): Promise<JobResult> {
  // Imported here so the orchestrator process doesn't load the whole game.
  const {globalInitialize} = await import('../server/globalInitialize');
  const {Database} = await import('../server/database/Database');
  const {Game} = await import('../server/Game');
  const {Player} = await import('../server/Player');
  const {Server} = await import('../server/models/ServerModel');
  const {gameOptionsFromConfig} = await import('../server/game/GameOptionsFromConfig');
  const {BotDriver, BotStuckError} = await import('../server/bots/BotDriver');
  const {RandomBot, UnsupportedInputError} = await import('../server/bots/RandomBot');
  const {HeuristicBot} = await import('../server/bots/HeuristicBot');

  const started = Date.now();
  if (!initialized) {
    initialized = true;
    globalInitialize();
  }
  const lists = new Set(['getGameIds', 'getSaveIds', 'getParticipants', 'getSessions', 'purgeUnfinishedGames']);
  // The most recent save the engine made: what a server restarted right now would load.
  let lastSave: string | undefined;
  const fakeDatabase: object = new Proxy({}, {
    get: (_, name: string) => {
      if (name === 'saveGame') {
        return (saved: {serialize(): unknown}) => {
          if (job.roundtrip) {
            lastSave = JSON.stringify(saved.serialize());
          }
          return Promise.resolve();
        };
      }
      return () => Promise.resolve(lists.has(name) ? [] : undefined);
    },
  });
  Database.getInstance = () => fakeDatabase as ReturnType<typeof Database.getInstance>;

  // The engine calls Math.random in places the game seed doesn't reach. Seeding it makes a game replay exactly, which
  // is what --repro relies on.
  const engineRandom = new SeededRandom(job.seed * 0.9 + 0.05);
  Math.random = () => engineRandom.next();

  const rng = new SeededRandom(job.seed);
  const driver = new BotDriver({easy: new RandomBot(rng), medium: new HeuristicBot(rng, Infinity)});
  let steps = 0;
  let generation = 1;
  let finding: Finding | undefined;
  let status: JobResult['status'] = 'finished';
  const fail = (kind: Finding['kind'], e: unknown) => {
    const d = describeError(e);
    const where = ourFrames(d.stack);
    // Numbers differ between runs of the same bug; keep the signature stable.
    const msg = d.message.replace(/\d+/g, 'N').slice(0, 120);
    finding = {kind, signature: `${kind}: ${d.name}: ${msg}${where ? ' @ ' + where : ''}`, message: d.message, stack: d.stack};
    status = 'failed';
  };

  try {
    const config = job.config;
    const players = config.players.map((p) => {
      const player = new Player(p.name, p.color, p.beginner, p.handicap, safeCast(generateRandomId('p'), isPlayerId));
      player.botDifficulty = p.botDifficulty ?? 'easy';
      return player;
    });
    const options = gameOptionsFromConfig(config, config.boards[0]);
    let game: ReturnType<typeof Game.deserialize> = Game.newInstance(
      safeCast(generateRandomId('g'), isGameId), players, players[0].id, safeCast(generateRandomId('s'), isSpectatorId), options, new SeededRandom(job.seed));

    const isOver = () => game.phase === Phase.END;
    while (!isOver() && game.generation <= job.maxGen) {
      if (steps >= job.maxSteps) {
        fail('blocked', new Error(`Livelock: ${steps} answers without finishing generation ${game.generation} (phase '${game.phase}')`));
        break;
      }
      // What a browser polling this player would be sent. A crash here would break the page for a human.
      const waiting = BotDriver.waitingBot(game);
      if (waiting === undefined) {
        fail('blocked', new Error(`No player is waiting in phase '${game.phase}', generation ${game.generation}`));
        break;
      }
      try {
        Server.getPlayerModel(waiting);
      } catch (e) {
        fail('crash', Object.assign(new Error(`getPlayerModel: ${describeError(e).message}`), {stack: describeError(e).stack}));
        break;
      }

      driver.step(game);
      steps++;

      if (game.generation !== generation) {
        generation = game.generation;
        if (process.env.BOTSIM_TRACE !== undefined) {
          console.error(`[trace] generation ${generation} after ${steps} answers, ${Date.now() - started} ms`);
          const moon = game.moonData === undefined ? '' : ` moon ${game.moonData.habitatRate}/${game.moonData.miningRate}/${game.moonData.logisticRate}`;
          const board = `O2 ${game.getOxygenLevel()} T ${game.getTemperature()} oceans ${game.board.getOceanSpaces().length} V ${game.getVenusScaleLevel()}${moon}`;
          const who = game.players.map((p) => `${p.name}: M€ ${p.megaCredits} (+${p.production.megacredits}) TR ${p.terraformRating} ti ${p.titanium} heat ${p.heat} plants ${p.plants} hand ${p.cardsInHand.length}`);
          console.error(`[trace]   ${board} | ${who.join(' | ')}`);
        }
        try {
          for (const p of game.players) {
            Server.getPlayerModel(p);
          }
          if (job.roundtrip && !isOver() && lastSave !== undefined) {
            // Like a server restart: carry on from what was last saved, not from the live objects.
            const reloaded = Game.deserialize(JSON.parse(lastSave));
            game = reloaded;
            generation = game.generation;
          }
        } catch (e) {
          fail('crash', e);
          break;
        }
      }
    }
    if (finding === undefined && !isOver()) {
      status = 'capped';
    }
    if (finding === undefined && isOver()) {
      Server.getPlayerModel(game.players[0]);
    }
  } catch (e) {
    if (e instanceof BotStuckError) {
      fail('stuck', e);
    } else if (e instanceof UnsupportedInputError) {
      fail('harness', e);
    } else {
      fail('crash', e);
    }
  }

  return {
    index,
    label: job.label,
    status,
    generation,
    steps,
    finding,
    answered: Object.fromEntries(driver.answered),
    rejections: Object.fromEntries(driver.rejections),
    origins: Object.fromEntries(driver.rejectionOrigins),
    millis: Date.now() - started,
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// Orchestration
// ---------------------------------------------------------------------------------------------------------------------

function arg(name: string, fallback?: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : fallback;
}

function flag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

function workerMain() {
  const send = (message: unknown) => {
    if (process.send === undefined) {
      throw new Error('botSim worker was not started with an IPC channel');
    }
    process.send(message);
  };
  process.on('message', async (msg: {job: Job, index: number}) => {
    send(await runJob(msg.job, msg.index));
  });
  send({ready: true});
}

type Slot = {child: ReturnType<typeof fork>, jobsRun: number};

function spawnWorker(): Promise<Slot> {
  return new Promise((resolve) => {
    const child = fork(process.argv[1], ['--worker'], {stdio: ['ignore', 'ignore', 'inherit', 'ipc']});
    child.once('message', () => resolve({child, jobsRun: 0}));
  });
}

async function runPool(jobs: Array<Job>, concurrency: number, timeoutMs: number): Promise<Array<JobResult>> {
  const results: Array<JobResult> = new Array(jobs.length);
  let next = 0;
  let done = 0;

  async function slotLoop() {
    let slot = await spawnWorker();
    while (next < jobs.length) {
      const index = next++;
      const job = jobs[index];
      const result = await new Promise<JobResult>((resolve) => {
        const timer = setTimeout(() => {
          slot.child.kill('SIGKILL');
          resolve({
            index, label: job.label, status: 'failed', generation: 0, steps: 0, answered: {}, rejections: {}, origins: {}, millis: timeoutMs,
            finding: {kind: 'timeout', signature: `timeout: no result within ${timeoutMs / 1000}s`, message: 'The game did not finish in time (an endless loop?)'},
          });
        }, timeoutMs);
        const onMessage = (r: JobResult) => {
          cleanup();
          resolve(r);
        };
        const onExit = () => {
          cleanup();
          resolve({
            index, label: job.label, status: 'failed', generation: 0, steps: 0, answered: {}, rejections: {}, origins: {}, millis: 0,
            finding: {kind: 'crash', signature: 'crash: worker process died', message: 'The worker exited (out of memory?)'},
          });
        };
        const cleanup = () => {
          clearTimeout(timer);
          slot.child.off('message', onMessage);
          slot.child.off('exit', onExit);
        };
        slot.child.on('message', onMessage);
        slot.child.on('exit', onExit);
        slot.child.send({job, index});
      });
      results[index] = result;
      done++;
      const mark = result.status === 'failed' ? 'FAIL' : result.status === 'finished' ? 'done' : 'cap ';
      console.log(`[${done}/${jobs.length}] ${mark} gen ${String(result.generation).padStart(2)} ${String(result.steps).padStart(5)} steps ${(result.millis / 1000).toFixed(1).padStart(5)}s  ${result.label}${result.finding ? '\n        ' + result.finding.signature : ''}`);
      slot.jobsRun++;
      if (result.status === 'failed' || slot.jobsRun >= 25) {
        slot.child.kill('SIGKILL');
        slot = await spawnWorker();
      }
    }
    slot.child.kill('SIGKILL');
  }

  await Promise.all(Array.from({length: concurrency}, slotLoop));
  return results;
}

function summarize(results: Array<JobResult>) {
  const count = (s: JobResult['status']) => results.filter((r) => r.status === s).length;
  console.log(`\n${results.length} games: ${count('finished')} finished, ${count('capped')} hit the generation cap, ${count('failed')} failed.`);

  const groups = new Map<string, Array<JobResult>>();
  for (const r of results) {
    if (r.finding === undefined) {
      continue;
    }
    const key = r.finding.signature;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  if (groups.size > 0) {
    console.log(`\n${groups.size} distinct problem(s):`);
    [...groups.entries()].sort((a, b) => b[1].length - a[1].length).forEach(([signature, rs], i) => {
      console.log(`\n${i + 1}. [${rs.length}x] ${signature}`);
      console.log(`   e.g. job ${rs[0].index}: ${rs[0].label}`);
    });
  }

  const answered: Record<string, number> = {};
  const rejections: Record<string, number> = {};
  const origins: Record<string, string> = {};
  for (const r of results) {
    Object.assign(origins, r.origins ?? {});
    for (const [k, v] of Object.entries(r.answered)) {
      answered[k] = (answered[k] ?? 0) + v;
    }
    for (const [k, v] of Object.entries(r.rejections)) {
      rejections[k] = (rejections[k] ?? 0) + v;
    }
  }
  console.log('\nInputs answered, by kind:');
  Object.entries(answered).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => console.log(`  ${String(v).padStart(8)}  ${k}`));
  const topRejections = Object.entries(rejections).sort((a, b) => b[1] - a[1]).slice(0, 12);
  if (topRejections.length > 0) {
    console.log('\nMost common non-InputError rejections (the bot guessing wrong, mostly):');
    topRejections.forEach(([k, v]) => console.log(`  ${String(v).padStart(8)}  ${k.slice(0, 110)}\n            ${(origins[k] ?? '').slice(0, 260)}`));
  }
}

async function main() {
  if (flag('worker')) {
    return workerMain();
  }

  const seed = Number(arg('seed', '1'));
  const maxGen = Number(arg('max-gen', '30'));
  const roundtrip = !flag('no-roundtrip');

  const repro = arg('repro');
  if (repro !== undefined) {
    const report = JSON.parse(fs.readFileSync(repro, 'utf8'));
    const index = Number(process.argv[process.argv.indexOf('--repro') + 2]);
    const job: Job = report.jobs[index];
    const result = await runJob(job, index);
    console.log(JSON.stringify({...result, finding: undefined}, null, 1));
    if (result.finding) {
      console.log(`\n${result.finding.signature}\n\n${result.finding.stack ?? result.finding.message}`);
    }
    return;
  }

  const mode = arg('mode', 'sweep');
  const games = Number(arg('games', '50'));
  const rng = new SeededRandom(seed);
  let configs: Array<{label: string, config: NewGameConfig}>;
  switch (mode) {
  case 'sweep': configs = sweepJobs(); break;
  case 'random': configs = randomJobs(games, rng, false); break;
  case 'sink': configs = randomJobs(games, rng, true); break;
  case 'endgame': configs = endgameJobs(); break;
  default: throw new Error(`Unknown --mode ${mode}`);
  }
  const only = arg('only');
  if (only !== undefined) {
    configs = configs.filter((c) => c.label.includes(only));
  }
  // --bots easy|medium|mixed: which bots sit at the tables ('mixed' gives every seat a random one).
  const botsArg = arg('bots', 'easy') ?? 'easy';
  if (botsArg !== 'mixed' && !(BOT_DIFFICULTIES as ReadonlyArray<string>).includes(botsArg)) {
    throw new Error(`--bots must be one of ${BOT_DIFFICULTIES.join(', ')}, mixed`);
  }
  const seatRng = new SeededRandom(((seed * 31 + 7) * 0.6180339887) % 1);
  for (const c of configs) {
    for (const p of c.config.players) {
      p.botDifficulty = botsArg === 'mixed' ? BOT_DIFFICULTIES[seatRng.nextInt(BOT_DIFFICULTIES.length)] : botsArg as BotDifficulty;
    }
  }
  const jobs: Array<Job> = configs.map((c, i) => ({...c, seed: (seed * 7919 + i * 104729) % 1000003 / 1000003, maxGen, roundtrip, maxSteps: Number(arg('max-steps', '20000'))}));
  console.log(`Running ${jobs.length} games (${mode}, seed ${seed}, up to generation ${maxGen}).`);

  const results = await runPool(jobs, Number(arg('jobs', '2')), Number(arg('timeout', '180')) * 1000);
  summarize(results);

  const out = arg('out', 'botsim-report.json') ?? 'botsim-report.json';
  fs.writeFileSync(out, JSON.stringify({mode, seed, maxGen, jobs, results}, null, 1));
  console.log(`\nFull report: ${out} (replay one game: npx tsx src/tools/botSim.ts --repro ${out} <job number>)`);
  process.exit(results.some((r) => r.status === 'failed') ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
