/**
 * One 2-player medium-bot game on Tharsis, logging the global parameters and each bot's money, production, TR,
 * resources and hand size at the start of every action phase. For seeing why bots play the way they do.
 *
 *   npx tsx src/tools/botDiag.ts --seed 1 --max-gen 25 --expansions prelude,venus,colonies,turmoil
 *   npx tsx src/tools/botDiag.ts --seed 2 --game 3 --expansions prelude   (game 3 of a botArena run with --seed 2)
 *   --draft, --ares-extreme, --giga-turmoil and --crises as in botArena; --epic-variants turns on the three Epic variant options; --board NAME (default Tharsis); --everything turns on
 *   every expansion but Underworld, Ares, Epic and Venus Phase 2, as botSim's endgame mode does.
 *
 * HANDS=1 also lists each hand (✗ = not playable now). BOT_DEBUG=1 prints every option the bots try with its score
 * against passing. The final lines list each bot's played cards.
 */
import {BoardName} from '../common/boards/BoardName';
import {DEFAULT_EXPANSIONS} from '../common/cards/GameModule';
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
  const {BotDriver} = await import('../server/bots/BotDriver');
  const {HeuristicBot} = await import('../server/bots/HeuristicBot');
  const StateValue = await import('../server/bots/StateValue');
  globalInitialize();
  const lists = new Set(['getGameIds', 'getSaveIds', 'getParticipants', 'getSessions', 'purgeUnfinishedGames']);
  (Database as unknown as {getInstance: () => unknown}).getInstance = () => new Proxy({}, {
    get: (_, name: string) => () => Promise.resolve(lists.has(name) ? [] : undefined),
  });

  const seed = Number(arg('seed', '1'));
  const maxGen = Number(arg('max-gen', '25'));
  // --game N reproduces game N (from 0) of a botArena run with the same --seed.
  const g = Number(arg('game', '-1'));
  const base = g >= 0 ? seed * 1000 + g : seed;
  const rng = new SeededRandom((base * 0.6180339887) % 1);
  const engineRandom = new SeededRandom((base * 0.7548776662) % 1);
  Math.random = () => engineRandom.next();
  const config = baseConfig(2);
  if (process.argv.includes('--everything')) {
    // As botSim's endgame mode: every expansion but Underworld, Ares, Epic and Venus Phase 2.
    for (const e of Object.keys(DEFAULT_EXPANSIONS)) {
      if (e !== 'underworld' && e !== 'ares' && e !== 'epic' && e !== 'venusphase2') {
        (config.expansions as Record<string, boolean>)[e] = true;
      }
    }
  }
  if (process.argv.includes('--draft')) {
    config.draftVariant = true;
    config.initialDraft = true;
    config.preludeDraftVariant = true;
    config.ceosDraftVariant = true;
  }
  if (process.argv.includes('--ares-extreme')) {
    config.expansions.ares = true;
    config.aresExtremeVariant = true;
  }
  if (process.argv.includes('--giga-turmoil')) {
    config.expansions.turmoil = true;
    config.gigaTurmoil = true;
  }
  if (process.argv.includes('--crises')) {
    config.expansions.turmoil = true;
    config.crises = true;
  }
  // The Epic variants (Options column).
  if (process.argv.includes('--epic-variants')) {
    config.extraOceans = true;
    config.heatAtMaxTemperature = true;
    config.passOrder = true;
    config.epicGlaciers = true;
  }
  for (const e of arg('expansions', 'prelude').split(',').filter((x) => x.length > 0)) {
    (config.expansions as Record<string, boolean>)[e] = true;
  }
  const players = config.players.map((p) => {
    const player = new Player(p.name, p.color, p.beginner, p.handicap, safeCast(generateRandomId('p'), isPlayerId));
    player.botDifficulty = 'medium';
    return player;
  });
  const game = Game.newInstance(safeCast(generateRandomId('g'), isGameId), players, players[0].id,
    safeCast(generateRandomId('s'), isSpectatorId), gameOptionsFromConfig(config, arg('board', BoardName.THARSIS) as BoardName), new SeededRandom(rng.next()));
  const bot = new HeuristicBot(rng, Infinity);
  const driver = new BotDriver(() => bot);

  let lastGen = 0;
  const report = () => {
    const left = StateValue.generationsLeft(game);
    const ps = players.map((p) => `${p.name}: M€ ${p.megaCredits} (+${p.production.megacredits}) TR ${p.terraformRating} steel ${p.steel} ti ${p.titanium} heat ${p.heat} plants ${p.plants} hand ${p.cardsInHand.length}`).join(' | ');
    if (process.env.HANDS) {
      for (const p of players) {
        const playable = new Set(p.getPlayableCards().map((c) => c.name));
        console.log(`   ${p.name} hand: ${p.cardsInHand.map((c) => `${c.name}(${c.cost})${playable.has(c.name) ? '' : '✗'}`).join(', ')}`);
      }
    }
    const crises = game.turmoil?.crises;
    const crisisNote = crises === undefined ? '' : ` crises [${crises.active.map((c) => `${c.name} ${c.playerCubes.length}+${c.silverCubes}`).join(', ')}]`;
    console.log(`gen ${game.generation} O2 ${game.getOxygenLevel()}/14 T ${game.getTemperature()} oceans ${game.board.getOceanSpaces().length}/9 V ${game.getVenusScaleLevel()} ruling ${game.turmoil?.rulingParty?.name ?? '-'} left≈${left.toFixed(1)}${crisisNote} tr€=${StateValue.trValue(game, left).toFixed(1)} vp€=${StateValue.vpValue(game, left).toFixed(1)} || ${ps}`);
  };
  while (game.phase !== Phase.END && game.generation <= maxGen && driver.step(game) !== undefined) {
    if (game.phase === Phase.ACTION && game.generation !== lastGen) {
      lastGen = game.generation;
      report();
    }
  }
  report();
  for (const p of players) {
    console.log(`${p.name} tableau: ${[...p.tableau].map((c) => `${c.name}${c.resourceCount ? `[${c.resourceCount}]` : ''}`).join(', ')}`);
  }
  if (game.turmoil?.crises !== undefined) {
    const fights = game.gameLog.filter((m) => m.message === '${0} placed a cube on ${1}').map((m) => m.data.map((d) => d.value).join(' on '));
    console.log(`crises resolved: ${game.turmoil.crises.resolved.join(', ') || '-'}; fights: ${fights.join('; ') || '-'}`);
  }
  console.log(game.phase === Phase.END ? 'FINISHED' : 'capped');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
