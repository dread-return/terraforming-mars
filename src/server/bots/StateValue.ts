import {CardType} from '../../common/cards/CardType';
import {temperatureIndex, temperatureValues} from '../../common/boards/temperatureTrack';
import {IGame} from '../IGame';
import {IPlayer} from '../IPlayer';
import {calculateVictoryPoints} from '../game/calculateVictoryPoints';
import {trackMissing} from '../../common/boards/requirementScale';
import {SpaceBonus} from '../../common/boards/SpaceBonus';
import {SpaceType} from '../../common/boards/SpaceType';
import {Orbit} from '../boards/Orbit';
import {Space} from '../boards/Space';

/**
 * How much a position is worth to one player, in M€. The medium bot compares the value before and after each option
 * it could take, and takes the one that gains the most.
 *
 * It is a rough guide, not a solver. The numbers come from strategy guides for the base game (see
 * claude/bot-strategy-principles.md in the project) and are meant to hold for any card from any expansion, because
 * the bot never reads card text: it plays an option out and values what changed.
 *  - M€ now is worth more than M€ later. Production is valued as income discounted per generation, so 1 M€ production
 *    is worth about 5 M€ at the start of a normal game and nothing in the last generation.
 *  - A TR is a VP plus 1 M€ production, which comes to about 8 M€ all game.
 *  - A VP is worth about 4 M€ at the start and 8 M€ in the last generation.
 *  - Heat and plants are worth what they convert into, and stop counting as terraforming once their parameter is done.
 *  - How long the game will last is read from the player count and from how fast the table is terraforming.
 */

/** Tunable numbers, in one place so a tuning run can change them. */
export const WEIGHTS = {
  /** M€ per VP at the start of the game and in the last generation. */
  vpEarly: 4,
  vpLate: 8,
  /** What 1 M€ next generation is worth now. 0.85 makes 1 M€ production worth about 5 M€ with 10 generations left. */
  discount: 0.85,
  /** Production, in M€ per unit per generation (M€ production = 1). */
  steelProduction: 1.6,
  titaniumProduction: 2.2,
  energyProduction: 1.4,
  /** A resource in stock. */
  steel: 1.8,
  titanium: 2.4,
  energy: 0.7,
  /** Heat or plants left over once their parameter is maxed, when nothing turns them into M€. */
  spentHeat: 0.05,
  /** Plant production stops counting after this many generations: plants that far off tend to get burned. */
  plantHorizon: 6,
  /** Share of 8 heat or plants that the conversion is worth, for the risk of losing them before converting. */
  conversionShare: 0.85,
  /** A card in hand: 3 M€ to buy it, 4 with 2 players (longer games, more use for cards). */
  cardInHand: 3,
  cardInHandTwoPlayers: 4,
  /** What an unplayable card is still worth: selling it. */
  cardFloor: 1,
  cardResource: 1.2,
  /** Share of a played card's cost that counts as its value when nothing else shows it. */
  automatedCardShare: 0.3,
  activeCardShare: 0.6,
  /** Opponents' total gains count against the player at this rate, split between them. */
  opponents: 0.8,
  /** Legacy of Mars orbit: what one planet visit is worth, net, in M€. The ship's progress along the orbit track counts
   *  towards a visit every generation once it arrives. */
  orbitVisit: 3,
  /** Share of a reserved space's placement bonus that the reservation is worth (Land Claim, Proxima's Protection). */
  reservedSpaceShare: 0.6,
};

/** Generations a game usually lasts with preludes, by player count (strategy guides: 2p mostly 9-12, 5p 6-9). */
const TYPICAL_LENGTH: Record<number, number> = {1: 12, 2: 11, 3: 10, 4: 8.5, 5: 7.5, 6: 7};
/** Steps to finish oxygen, temperature and oceans on the standard boards. */
const STANDARD_STEPS = 14 + 19 + 9;

type Track = {done: number, total: number};

/** The global parameters that must be finished, in steps done and steps in all. */
function tracks(game: IGame): Array<Track> {
  const max = game.max;
  const result: Array<Track> = [
    {done: (game.getOxygenLevel() - max.oxygenMin) / max.oxygenStep, total: (max.oxygen - max.oxygenMin) / max.oxygenStep},
    {
      done: temperatureIndex(max, game.getTemperature()),
      total: temperatureValues(max).length - 1,
    },
    {done: game.board.getOceanSpaces().length, total: max.oceans},
  ];
  if (game.gameOptions.requiresVenusTrackCompletion) {
    result.push({done: game.getVenusScaleLevel() / max.venusStep, total: max.venus / max.venusStep});
  }
  // Legacy of Mars (Medea, Proxima): radiation protection has to be finished too.
  if (max.radiation !== undefined) {
    const r = max.radiation;
    result.push({done: (game.radiation - r.min) / r.step, total: (r.max - r.min) / r.step});
  }
  return result;
}

/** How many generations a game like this one usually lasts. */
export function expectedLength(game: IGame): number {
  const players = Math.min(6, Math.max(1, game.players.length));
  let length = TYPICAL_LENGTH[players];
  const steps = tracks(game).reduce((sum, t) => sum + t.total, 0);
  // Longer tracks (the GIGA board) make longer games, though cards that move them further also come along.
  length *= Math.pow(steps / STANDARD_STEPS, 0.75);
  const options = game.gameOptions;
  if (options.expansions.venus && !options.solarPhaseOption) {
    // Venus is one more thing to spend on that doesn't end the game.
    length += 1;
  }
  if (options.expansions.colonies) {
    length += 0.5;
  }
  return length;
}

/**
 * Generations still to play, counting the current one, so 1 means this is probably the last. Not a whole number.
 *
 * At first it follows the usual length for this many players. From the second generation on it leans more and more on
 * the table's own pace: the steps still needed divided by the steps taken per generation so far. A table of heat and
 * plant players closes fast; a table of engine builders drags on.
 */
export function generationsLeft(game: IGame): number {
  const all = tracks(game);
  const done = all.reduce((sum, t) => sum + Math.min(t.done, t.total), 0);
  const total = all.reduce((sum, t) => sum + t.total, 0);
  const remaining = Math.max(0, total - done);
  if (remaining === 0) {
    return 1;
  }
  const length = expectedLength(game);
  const prior = Math.max(1, length * remaining / total);
  const played = game.generation - 0.5;
  const pace = done / played;
  const observed = pace > 0 ? remaining / pace + 0.5 : prior;
  const trust = Math.min(0.8, (game.generation - 1) / 4);
  return Math.max(1, (1 - trust) * prior + trust * observed);
}

/** What 1 M€ of income for each of the next `n` generations is worth now. */
export function annuity(n: number): number {
  if (n <= 0) {
    return 0;
  }
  const d = WEIGHTS.discount;
  return (1 - Math.pow(d, n)) / (1 - d);
}

/** M€ per VP: low early, when M€ still builds an engine, high in the last generation. */
export function vpValue(game: IGame, left: number = generationsLeft(game)): number {
  const length = Math.max(2, expectedLength(game), game.generation + left - 1);
  const t = Math.max(0, Math.min(1, (length - left) / (length - 1)));
  return WEIGHTS.vpEarly + (WEIGHTS.vpLate - WEIGHTS.vpEarly) * t;
}

/** M€ per TR: a VP now, and 1 M€ income for each production phase still worth having. */
export function trValue(game: IGame, left: number = generationsLeft(game)): number {
  return vpValue(game, left) + annuity(left - 1);
}

/** What `player` has, in M€. */
export function playerValue(game: IGame, player: IPlayer, left: number = generationsLeft(game)): number {
  const vp = vpValue(game, left);
  const tr = trValue(game, left);
  // Income only helps if there is a generation left to spend it in: none from the last production phase.
  const income = annuity(left - 1);
  const p = player.production;

  const temperatureOpen = game.getTemperature() < game.max.temperature;
  const oxygenOpen = game.getOxygenLevel() < game.max.oxygen;
  // 8 plants make a greenery: a VP for the tile, plus a TR while oxygen can rise. Still worth it after oxygen is done.
  const plant = WEIGHTS.conversionShare * (vp + (oxygenOpen ? tr : 0)) / 8;
  // 8 heat raise the temperature a step; once it's maxed heat is only good as M€ (Helion) or for card effects.
  const heatAsTR = temperatureOpen ? WEIGHTS.conversionShare * tr / 8 : 0;
  // Legacy of Mars, Proxima: no temperature track, but Twilight farming turns 4 heat into 2 plants.
  const heatAsPlants = trackMissing('temperature', game.max) ? plant / 2 : 0;
  const heat = Math.max(heatAsTR, heatAsPlants, player.canUseHeatAsMegaCredits ? 1 : WEIGHTS.spentHeat);

  let value = 0;
  value += p.megacredits * income;
  value += p.steel * WEIGHTS.steelProduction * income;
  value += p.titanium * WEIGHTS.titaniumProduction * income;
  value += p.energy * WEIGHTS.energyProduction * income;
  // Heat comes in at production and can't be turned into temperature after the last one.
  value += p.heat * heat * income;
  // Plants from the last production phase can still become a greenery, so they count one generation more.
  value += p.plants * plant * annuity(Math.min(left, WEIGHTS.plantHorizon));

  value += player.megaCredits;
  value += player.steel * WEIGHTS.steel;
  value += player.titanium * WEIGHTS.titanium;
  value += player.energy * WEIGHTS.energy;
  value += player.heat * heat;
  value += player.plants * plant;

  value += player.cardsInHand.length * cardValue(game, left);

  for (const card of player.tableau) {
    value += (card.resourceCount ?? 0) * WEIGHTS.cardResource;
    if (card.type === CardType.CORPORATION || card.type === CardType.PRELUDE || card.type === CardType.CEO) {
      continue;
    }
    if (card.type === CardType.EVENT) {
      continue;
    }
    const share = card.type === CardType.ACTIVE ? WEIGHTS.activeCardShare : WEIGHTS.automatedCardShare;
    value += (card.cost ?? 0) * share;
  }

  // Legacy of Mars orbit track: each step brings the ship closer to a visit every generation.
  const trackSteps = Orbit.trackSteps(game);
  if (trackSteps > 0) {
    value += Math.min(1, Orbit.position(player) / trackSteps) * WEIGHTS.orbitVisit * annuity(left - 1);
  }

  // Reserved spaces (Land Claim; Proxima's Protection, which its Furnace Zone needs): a share of the bonus they keep.
  for (const space of game.board.spaces) {
    if (space.player === player && space.tile === undefined && space.spaceType !== SpaceType.COLONY) {
      value += WEIGHTS.reservedSpaceShare * bonusValue(space, {plant, heat, income, left, game});
    }
  }

  // All victory points: tiles, cards, milestones, awards, and the TR point.
  value += calculateVictoryPoints(player).total * vp;
  // TR is counted as a VP above; this is the income it brings.
  value += player.terraformRating * income;
  return value;
}

/** Roughly what a space's placement bonus is worth, in M€. */
function bonusValue(space: Space, v: {plant: number, heat: number, income: number, left: number, game: IGame}): number {
  let total = 0;
  for (const bonus of space.bonus) {
    switch (bonus) {
    case SpaceBonus.TITANIUM: total += WEIGHTS.titanium; break;
    case SpaceBonus.STEEL: total += WEIGHTS.steel; break;
    case SpaceBonus.PLANT: total += v.plant; break;
    case SpaceBonus.HEAT: total += v.heat; break;
    case SpaceBonus.ENERGY: total += WEIGHTS.energy; break;
    case SpaceBonus.MEGACREDITS: total += 1; break;
    case SpaceBonus.DRAW_CARD: total += cardValue(v.game, v.left); break;
    case SpaceBonus.ENERGY_PRODUCTION: total += WEIGHTS.energyProduction * v.income; break;
    case SpaceBonus.HEAT_PRODUCTION: total += v.heat * v.income; break;
    default: total += 1; break;
    }
  }
  return total;
}

/** A card in hand: worth its buying price while there is time to play it, then only what selling it brings. */
export function cardValue(game: IGame, left: number = generationsLeft(game)): number {
  const full = game.players.length === 2 ? WEIGHTS.cardInHandTwoPlayers : WEIGHTS.cardInHand;
  const time = Math.max(0, Math.min(1, (left - 0.5) / 2.5));
  return WEIGHTS.cardFloor + (full - WEIGHTS.cardFloor) * time;
}

/**
 * The gain for `player` of going from one position to another, as the sum over players. The player's own change counts
 * fully, the others' counts against it. With one opponent, what it gains is nearly as bad as losing that much; with
 * four, each one matters a quarter as much.
 */
export function relativeValue(game: IGame, player: IPlayer): number {
  const left = generationsLeft(game);
  const opponents = game.players.filter((p) => p !== player);
  if (opponents.length === 0) {
    return playerValue(game, player, left);
  }
  const weight = WEIGHTS.opponents / opponents.length;
  let others = 0;
  for (const other of opponents) {
    others += playerValue(game, other, left);
  }
  return playerValue(game, player, left) - weight * others;
}
