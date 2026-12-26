/**
 * Deals a given corporation to the first of two medium bots and watches how it plays: for corporations that pay with
 * something other than M€ (Helion's heat, Kuiper's asteroids, Aurorai's data...), whose payment rules are where bots
 * have frozen before.
 *
 *   npx tsx src/tools/botCorpProbe.ts --games 2 --max-gen 22 [--corps "Helion,Spire"] [--ares-extreme]
 *
 * For each game it prints the generation it ended in, the corporation player's VP against the other bot's, any stretch
 * of 3+ generations where its TR didn't move while it held 40+ M€ ("stalled"), and what was left on its corporation
 * card and in its heat, energy and titanium at the end.
 */
import {BoardName} from '../common/boards/BoardName';
import {CardName} from '../common/cards/CardName';
import {EPIC_CORPORATIONS_NEEDS} from '../common/cards/GameModule';
import {SeededRandom} from '../common/utils/Random';
import {Phase} from '../common/Phase';
import {isGameId, isPlayerId, isSpectatorId, safeCast} from '../common/Types';
import {generateRandomId} from '../server/utils/server-ids';
import {baseConfig} from './botGameConfig';

/** Corporations that pay with something other than M€. */
const PAYING_CORPS: ReadonlyArray<CardName> = [
  CardName.HELION, CardName.STORMCRAFT_INCORPORATED, CardName.LUNA_TRADE_FEDERATION, CardName.LUNA_ARCHIVES,
  CardName.SPIRE, CardName.SOYLENT_SEEDLING_SYSTEMS, CardName.AURORAI, CardName.CARBON_NANOSYSTEMS,
  CardName.KUIPER_COOPERATIVE, CardName.PEGASUS_GROUP, CardName.STELLAR_ROBOTICS, CardName.TECHNONAUTS, CardName.XANTHUM,
  CardName.OCEANUS, CardName.SAGA_BIOENGINEERING, CardName.OMNIDRONE_LABS, CardName.MICROFAC,
  CardName.LE_MARTIAN, CardName.ARBORALISTS, CardName.ARC, CardName.ELM, CardName.TRON, CardName.COLD_FUSION,
];
const EPIC = new Set<CardName>([CardName.PEGASUS_GROUP, CardName.STELLAR_ROBOTICS, CardName.TECHNONAUTS, CardName.XANTHUM,
  CardName.OCEANUS, CardName.SAGA_BIOENGINEERING, CardName.OMNIDRONE_LABS, CardName.MICROFAC,
  CardName.LE_MARTIAN, CardName.ARBORALISTS, CardName.ARC, CardName.ELM, CardName.TRON, CardName.COLD_FUSION]);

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
  const {SelectInitialCards} = await import('../server/inputs/SelectInitialCards');
  const {SelectCard} = await import('../server/inputs/SelectCard');
  const {newCorporationCard} = await import('../server/createCard');
  const {calculateVictoryPoints} = await import('../server/game/calculateVictoryPoints');
  globalInitialize();
  const lists = new Set(['getGameIds', 'getSaveIds', 'getParticipants', 'getSessions', 'purgeUnfinishedGames']);
  (Database as unknown as {getInstance: () => unknown}).getInstance = () => new Proxy({}, {
    get: (_, name: string) => () => Promise.resolve(lists.has(name) ? [] : undefined),
  });

  const games = Number(arg('games', '2'));
  const maxGen = Number(arg('max-gen', '22'));
  const corps = arg('corps', '').length > 0 ? arg('corps', '').split(',').map((c) => c.trim() as CardName) : PAYING_CORPS;
  const aresExtreme = process.argv.includes('--ares-extreme');

  for (const corp of corps) {
    for (let g = 0; g < games; g++) {
      const base = 7000 + g;
      const rng = new SeededRandom((base * 0.6180339887) % 1);
      const engineRandom = new SeededRandom((base * 0.7548776662) % 1);
      Math.random = () => engineRandom.next();
      const config = baseConfig(2);
      const on = ['prelude', 'venus', 'colonies', 'turmoil', 'moon', 'pathfinders', 'promo', ...(EPIC.has(corp) ? ['epic', ...EPIC_CORPORATIONS_NEEDS] : [])];
      if (aresExtreme) {
        on.push('ares');
        config.aresExtremeVariant = true;
      }
      for (const e of on) {
        (config.expansions as Record<string, boolean>)[e] = true;
      }
      const players = config.players.map((p) => {
        const player = new Player(p.name, p.color, p.beginner, p.handicap, safeCast(generateRandomId('p'), isPlayerId));
        player.botDifficulty = 'medium';
        return player;
      });
      const game = Game.newInstance(safeCast(generateRandomId('g'), isGameId), players, players[0].id,
        safeCast(generateRandomId('s'), isSpectatorId), gameOptionsFromConfig(config, BoardName.THARSIS), new SeededRandom(rng.next()));
      const me = players[0];
      const card = newCorporationCard(corp);
      if (card === undefined) {
        console.log(`${corp}: no such corporation`);
        continue;
      }
      me.dealtCorporationCards[0] = card;
      const inner = new HeuristicBot(rng, Infinity);
      // Seat 1 always picks the corporation under test; everything else is the medium bot's own choice.
      const forcing = {
        decide: (input: Parameters<typeof inner.decide>[0], player: Parameters<typeof inner.decide>[1], attempt: number) => {
          const response = inner.decide(input, player, attempt);
          if (player === me && input instanceof SelectInitialCards && response.type === 'initialCards') {
            input.options.forEach((option, i) => {
              if (option instanceof SelectCard && option.cards.some((c) => c.name === corp)) {
                response.responses[i] = {type: 'card', cards: [corp]};
              }
            });
          }
          return response;
        },
      };
      const driver = new BotDriver((player) => (player === me ? forcing : inner) as typeof inner);

      let lastGen = 0;
      let lastTR = -1;
      let still = 0;
      const stalls: Array<string> = [];
      while (game.phase !== Phase.END && game.generation <= maxGen && driver.step(game) !== undefined) {
        if (game.phase === Phase.ACTION && game.generation !== lastGen) {
          lastGen = game.generation;
          if (me.terraformRating === lastTR && me.megaCredits >= 40) {
            still++;
            if (still >= 3) {
              stalls.push(`g${game.generation} (${me.megaCredits} M€)`);
            }
          } else {
            still = 0;
          }
          lastTR = me.terraformRating;
        }
      }
      const corpCard = me.tableau.get(corp);
      const vp = players.map((p) => calculateVictoryPoints(p).total);
      const ended = game.phase === Phase.END ? `ended gen ${game.generation}` : `capped gen ${game.generation}`;
      const picked = corpCard !== undefined ? '' : ' (NOT PICKED)';
      const left = `left: ${corpCard?.resourceCount ?? 0} on card, ${me.megaCredits} M€, ${me.heat} heat, ${me.energy} energy, ${me.titanium} ti`;
      console.log(`${corp}${picked} #${g + 1}: ${ended}, VP ${vp[0]} vs ${vp[1]}, ${left}${stalls.length > 0 ? `, STALLED ${stalls.join(' ')}` : ''}${driver.rejections.size > 0 ? `, ${driver.rejections.size} rejections` : ''}`);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
