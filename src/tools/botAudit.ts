/**
 * Plays medium-bot games and records what the bots do at the moments that matter for play quality, one JSON line per
 * game, for `botAuditReport.ts` to sum up:
 *  - every pass: generation, resources, and the action menu they passed up (milestone claims, award funding, colony
 *    trades, heat/plant conversions, playable cards, card actions, standard projects they could afford);
 *  - every milestone claimed and award funded, with all players' scores at that moment, and who won each award;
 *  - every colony trade: colony, its track position against the best open one, how it was paid and what else could
 *    have paid it;
 *  - the global parameters at the start of each generation, and how the game ended.
 *
 *   npx tsx src/tools/botAudit.ts --setup colonies --games 50 --seed 1 --out /tmp/audit-colonies.jsonl
 *   (--worker I/N runs every Nth game from I, for running two processes side by side)
 *
 * Setups: colonies, moon, venus2, everything. See SETUPS below.
 */
import * as fs from 'node:fs';
import {BoardName} from '../common/boards/BoardName';
import {DEFAULT_EXPANSIONS, Expansion} from '../common/cards/GameModule';
import {SeededRandom} from '../common/utils/Random';
import {Phase} from '../common/Phase';
import {isGameId, isPlayerId, isSpectatorId, safeCast} from '../common/Types';
import {generateRandomId} from '../server/utils/server-ids';
import {RandomMAOptionType} from '../common/ma/RandomMAOptionType';
import {NewGameConfig} from '../common/game/NewGameConfig';
import {baseConfig} from './botGameConfig';

type Setup = {expansions: Array<Expansion>, apply?: (c: NewGameConfig) => void};
const SETUPS: Record<string, Setup> = {
  // Leo's usual table, minus the slowest parts.
  colonies: {expansions: ['corpera', 'prelude', 'venus', 'colonies', 'turmoil', 'promo']},
  moon: {expansions: ['corpera', 'prelude', 'moon', 'colonies', 'promo']},
  venus2: {expansions: ['corpera', 'prelude', 'venus', 'venusphase2', 'colonies', 'promo']},
  everything: {
    expansions: (Object.keys(DEFAULT_EXPANSIONS) as Array<Expansion>).filter((e) => e !== 'underworld'),
    apply: (c) => {
      c.aresExtremeVariant = true;
      c.gigaTurmoil = true;
      c.crises = true;
      c.politicalAgendasExtension = 'Chairman';
    },
  },
};

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : fallback;
}

/** Plain text of a title (string or message). */
function text(title: unknown): string {
  if (typeof title === 'string') {
    return title;
  }
  const m = title as {message?: string, data?: Array<{value: unknown}>} | undefined;
  if (m?.message === undefined) {
    return '';
  }
  let s = m.message;
  (m.data ?? []).forEach((d, i) => {
    s = s.replace('${' + i + '}', String(d.value));
  });
  return s;
}

async function main() {
  const {globalInitialize} = await import('../server/globalInitialize');
  const {Database} = await import('../server/database/Database');
  const {Game} = await import('../server/Game');
  const {Player} = await import('../server/Player');
  const {gameOptionsFromConfig} = await import('../server/game/GameOptionsFromConfig');
  const {BotDriver} = await import('../server/bots/BotDriver');
  const {HeuristicBot} = await import('../server/bots/HeuristicBot');
  const {OrOptions} = await import('../server/inputs/OrOptions');
  const Colonies = await import('../server/player/Colonies');
  const StateValue = await import('../server/bots/StateValue');
  globalInitialize();
  const lists = new Set(['getGameIds', 'getSaveIds', 'getParticipants', 'getSessions', 'purgeUnfinishedGames']);
  (Database as unknown as {getInstance: () => unknown}).getInstance = () => new Proxy({}, {
    get: (_, name: string) => () => Promise.resolve(lists.has(name) ? [] : undefined),
  });

  const setupName = arg('setup', 'colonies');
  const setup = SETUPS[setupName];
  const games = Number(arg('games', '10'));
  const seed = Number(arg('seed', '1'));
  const out = arg('out', `/tmp/audit-${setupName}.jsonl`);
  const [worker, workers] = arg('worker', '0/1').split('/').map(Number);
  const maxGen = Number(arg('max-gen', '24'));

  // Colony trades, recorded by wrapping the three payment handlers. The bot's trial copies also trade: only the real
  // game's trades are kept (the same game object; the copies share its id).
  type Trade = {player: string, gen: number, colony: string, track: number, bestTrack: number, paid: string, couldEnergy: boolean, couldTitanium: boolean, couldMC: boolean};
  let trades: Array<Trade> = [];
  let currentGame: unknown = undefined;
  for (const [cls, paid] of [[Colonies.TradeWithEnergy, 'energy'], [Colonies.TradeWithTitanium, 'titanium'], [Colonies.TradeWithMegacredits, 'megacredits']] as const) {
    const original = cls.prototype.trade;
    cls.prototype.trade = function(this: {player: InstanceType<typeof Player>}, colony) {
      const player = this.player;
      const game = player.game;
      if (game === currentGame) {
        const open = game.colonies.filter((c) => c.isActive && c.visitors.length === 0);
        const cost = (base: number) => base - player.colonies.tradeDiscount;
        trades.push({
          player: player.name, gen: game.generation, colony: colony.name, track: colony.trackPosition,
          bestTrack: Math.max(colony.trackPosition, ...open.map((c) => c.trackPosition)), paid,
          couldEnergy: player.energy >= cost(3), couldTitanium: player.titanium >= cost(3), couldMC: player.canAfford(cost(9)),
        });
      }
      return original.call(this, colony);
    };
  }

  for (let g = worker; g < games; g += workers) {
    const started = Date.now();
    const base = seed * 1000 + g;
    const rng = new SeededRandom((base * 0.6180339887) % 1);
    const engineRandom = new SeededRandom((base * 0.7548776662) % 1);
    Math.random = () => engineRandom.next();
    const config = baseConfig(2);
    for (const e of Object.keys(config.expansions) as Array<Expansion>) {
      config.expansions[e] = setup.expansions.includes(e);
    }
    config.draftVariant = true;
    config.initialDraft = true;
    config.preludeDraftVariant = true;
    config.ceosDraftVariant = true;
    config.randomMA = RandomMAOptionType.LIMITED;
    setup.apply?.(config);
    const players = config.players.map((p) => {
      const player = new Player(p.name, p.color, p.beginner, p.handicap, safeCast(generateRandomId('p'), isPlayerId));
      player.botDifficulty = 'medium';
      return player;
    });
    const game = Game.newInstance(safeCast(generateRandomId('g'), isGameId), players, players[0].id,
      safeCast(generateRandomId('s'), isSpectatorId), gameOptionsFromConfig(config, BoardName.THARSIS), new SeededRandom(rng.next()));
    currentGame = game;
    trades = [];
    const bot = new HeuristicBot(rng, Infinity);
    const driver = new BotDriver(() => bot);

    const passes: Array<unknown> = [];
    const milestones: Array<unknown> = [];
    const awards: Array<unknown> = [];
    const params: Array<unknown> = [];
    let lastGen = 0;
    let claimed = 0;
    let funded = 0;
    let steps = 0;
    while (game.phase !== Phase.END && game.generation <= maxGen && steps < 30000) {
      // What each player was offered before this step.
      const menus = new Map(players.map((p) => {
        const w = p.getWaitingFor();
        return [p, w instanceof OrOptions ? w : undefined];
      }));
      const passedBefore = new Set(players.filter((p) => game.phase === Phase.ACTION && game.hasPassedThisActionPhase(p)));
      const genBefore = game.generation;
      if (driver.step(game) === undefined) {
        break;
      }
      steps++;
      if (game.phase === Phase.ACTION && game.generation !== lastGen) {
        lastGen = game.generation;
        params.push({
          gen: game.generation, oxygen: game.getOxygenLevel(), temperature: game.getTemperature(), oceans: game.board.getOceanSpaces().length,
          venus: game.getVenusScaleLevel(), moon: game.moonData === undefined ? undefined : [game.moonData.habitatRate, game.moonData.miningRate, game.moonData.logisticRate],
          left: StateValue.generationsLeft(game),
        });
      }
      for (const p of players) {
        const menu = menus.get(p);
        if (menu === undefined || passedBefore.has(p) || game.generation !== genBefore || !game.hasPassedThisActionPhase(p)) {
          continue;
        }
        const options = menu.options.map((o) => text(o.title)).filter((t) => !t.startsWith('Pass'));
        const sub = (start: string) => {
          const o = menu.options.find((x) => text(x.title).startsWith(start));
          return o instanceof OrOptions ? o.options.map((x) => text(x.title)) : [];
        };
        passes.push({
          player: p.name, gen: game.generation, mc: p.megaCredits, heat: p.heat, plants: p.plants, energy: p.energy, steel: p.steel, titanium: p.titanium,
          steelProduction: p.production.steel, titaniumProduction: p.production.titanium, corporation: p.pickedCorporationCard?.name,
          hand: p.cardsInHand.length, handCards: p.cardsInHand.map((c) => c.name), playable: p.getPlayableCards().map((c) => c.name), options,
          milestones: sub('Claim a milestone'), awards: sub('Fund an award'),
        });
      }
      if (game.claimedMilestones.length > claimed) {
        for (const c of game.claimedMilestones.slice(claimed)) {
          milestones.push({player: c.player.name, name: c.milestone.name, gen: game.generation});
        }
        claimed = game.claimedMilestones.length;
      }
      if (game.fundedAwards.length > funded) {
        for (const f of game.fundedAwards.slice(funded)) {
          awards.push({player: f.player.name, name: f.award.name, gen: game.generation, scores: players.map((p) => f.award.getScore(p)), funderIndex: players.indexOf(f.player as typeof players[number])});
        }
        funded = game.fundedAwards.length;
      }
    }
    // Who won each funded award (ties share first).
    for (const a of awards as Array<{name: string, final?: Array<number>}>) {
      const award = game.fundedAwards.find((f) => f.award.name === a.name)?.award;
      a.final = award === undefined ? [] : players.map((p) => award.getScore(p));
    }
    const vp = players.map((p) => p.getVictoryPoints().total);
    // Written at once: the game loop never yields, so a stream would only flush at the end.
    fs.appendFileSync(out, JSON.stringify({
      setup: setupName, game: g, finished: game.phase === Phase.END, generation: game.generation, steps, seconds: Math.round((Date.now() - started) / 1000),
      vp, tr: players.map((p) => p.terraformRating), passes, milestones, awards, trades, params,
      milestoneNames: game.milestones.map((m) => m.name), awardNames: game.awards.map((a) => a.name),
      played: players.map((p) => p.tableau.asArray().map((c) => c.name)),
      colonies: game.colonies.map((c) => ({name: c.name, colonies: c.colonies.length})),
      final: {oxygen: game.getOxygenLevel(), temperature: game.getTemperature(), oceans: game.board.getOceanSpaces().length, venus: game.getVenusScaleLevel(),
        moon: game.moonData === undefined ? undefined : [game.moonData.habitatRate, game.moonData.miningRate, game.moonData.logisticRate]},
    }) + '\n');
    console.log(`${setupName} game ${g}: ${game.phase === Phase.END ? 'finished' : 'capped'} gen ${game.generation}, ${Math.round((Date.now() - started) / 1000)}s`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
