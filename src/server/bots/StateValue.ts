import {CardType} from '../../common/cards/CardType';
import {CardName} from '../../common/cards/CardName';
import {CARD_FOR_SPENDABLE_RESOURCE, SpendableCardResource} from '../../common/inputs/Spendable';
import {DEFAULT_PAYMENT_VALUES} from '../../common/inputs/Payment';
import {EPIC_PAYMENT_CORPS} from '../cards/epic/EpicHooks';
import {temperatureIndex, temperatureValues} from '../../common/boards/temperatureTrack';
import {IGame} from '../IGame';
import {IPlayer} from '../IPlayer';
import {calculateVictoryPoints} from '../game/calculateVictoryPoints';
import {trackMissing} from '../../common/boards/requirementScale';
import {SpaceBonus} from '../../common/boards/SpaceBonus';
import {SpaceType} from '../../common/boards/SpaceType';
import {Orbit} from '../boards/Orbit';
import {Space} from '../boards/Space';
import {MAXIMUM_HABITAT_RATE, MAXIMUM_LOGISTIC_RATE, MAXIMUM_MINING_RATE} from '../../common/constants';
import {colonyBonusValue} from './ColonyValue';
import {Tag} from '../../common/cards/Tag';
import {sum} from '@/common/utils/utils';
import {ResourcesAsMoney} from '@/server/cards/epic/ResourcesAsMoney';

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
 *  - How long the game will last is read from the player count and from how fast the table is terraforming, but never
 *    longer than a normal game of this kind plus a little: a slow table doesn't make the bots expect an endless game.
 *  - Money, steel and titanium left at the end score nothing. In the last generations they count only for what they
 *    can still buy, so the bots spend them on standard projects to finish the game.
 *  - Money a player will have beyond what the cards in their hand cost will end up in standard projects anyway, so that
 *    spare money is only worth what standard projects give for it.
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
  /** Share of the cards a player plays that take steel (building tags) or titanium (space tags), before their hand
   *  says otherwise, and what such a card costs in that metal, on average (see `metalShare`). */
  buildingShare: 0.4,
  spaceShare: 0.25,
  steelPerCard: 7,
  titaniumPerCard: 6,
  /** How many cards of a typical deck the shares above count for, against the player's own hand. */
  metalPriorCards: 4,
  /** What steel or titanium beyond what the player can spend counts for, as a share of its usual value. */
  excessMetal: 0.1,
  /** 1: steel and titanium count only as far as the player can spend them. 0 turns that off (the arena's
   *  `medium-metal` seat, to compare against). */
  metalUse: 1,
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
  /** Generations a game may run past its usual length before the bots treat every generation as the last. */
  lengthSlack: 1,
  /** Generations without preludes add to the usual length (the strategy guides' lengths assume preludes). */
  noPreludeLength: 1.5,
  /** What 1 M€ (or a steel or titanium's worth) left in stock counts for in the last generation: only what a standard
   *  project still turns it into, at a poor rate. Kept below the worst standard project's rate (an asteroid: 8 M€ of
   *  TR for 14 M€, about 0.57) so that the bots spend their money rather than keep it. */
  stockAtEnd: 0.3,
  /** Over how many generations before the last stock loses its value. */
  stockFade: 2,
  /** Income a player spends per card they play, counting the 3 M€ to buy it and what goes to standard projects,
   *  milestones, awards and trades: for how many cards in hand they can still use. */
  cardPlayCost: 25,
  /** M€ per TR from standard projects, roughly (asteroid 14, aquifer 18 less its bonuses, greenery 23 for a TR and a
   *  VP). Money a player can't spend on their own cards before the end ends up there. */
  standardProjectPerTR: 15,
  /** Spare money counts at this share of what a standard project turns it into, so that a bot with money to spare
   *  terraforms with it now (Air Scrapping, Aquifer...) instead of holding it to the last generation. At 1 it was a tie
   *  and the bots kept 100-200 M€ until the end. */
  spareShare: 0.8,
  /** Extra M€ for each step that catches a lagging game-ending track up with Mars (see catchUpValue). */
  catchUpStep: 6,
  /** How far (as a share of the track) a track may trail Mars before it counts as lagging. */
  catchUpSlack: 0,
  /** Share of `catchUpStep` for Mars's own tracks (an ocean count lagging oxygen and temperature). */
  catchUpMars: 0.5,
  /** Generations that having to finish Venus, or the Moon, adds to the usual length. */
  planetLength: 1,
  /** M€ a player keeps in hand on top of what their cards will cost, before the rest counts as spare. */
  cashReserve: 10,
  /** Trades a colony tile sees per generation, on average: each one pays its owners the colony bonus. Builds the value
   *  of an owned colony (none before 2026-12-16, so bots almost never built one: about 1 per game between both). */
  colonyTradesPerGeneration: 0.7,
  /** What an extra trade fleet is worth per generation (a trade's reward less its fee, roughly). */
  extraFleet: 4,
  /** Once a game runs past its usual length + slack, each step on a track that ends the game is worth this much more
   *  to everyone, so that the bots close it rather than raise Venus (when it isn't required) or hold back. */
  overtimeStep: 3,
};

/**
 * Cards whose resources pay for things, and what each resource pays: Kuiper Cooperative's asteroids, Spire's science,
 * Aurorai's data, Dirigibles' floaters, the Epic corporations' own resources and so on.
 */
const PAYING_RESOURCES: ReadonlyMap<CardName, number> = new Map([
  ...(Object.entries(CARD_FOR_SPENDABLE_RESOURCE) as Array<[SpendableCardResource, CardName]>)
    .filter(([resource]) => resource !== 'epicResources')
    .map(([resource, card]) => [card, DEFAULT_PAYMENT_VALUES[resource]] as [CardName, number]),
  ...EPIC_PAYMENT_CORPS.map((card) => [card, DEFAULT_PAYMENT_VALUES.epicResources] as [CardName, number]),
]);
/** Stormcraft's floaters count as 2 heat each. */
const STORMCRAFT_HEAT_PER_FLOATER = 2;

/** Generations a game usually lasts with preludes, by player count (strategy guides: 2p mostly 9-12, 5p 6-9). */
const TYPICAL_LENGTH: Record<number, number> = {1: 12, 2: 11, 3: 10, 4: 8.5, 5: 7.5, 6: 7};
/** Steps to finish oxygen, temperature and oceans on the standard boards. */
const STANDARD_STEPS = 14 + 19 + 9;

/** `planet` marks Venus's and the Moon's tracks, which don't make a game longer the way a bigger Mars does. */
type Track = {done: number, total: number, planet?: true};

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
  if (game.gameOptions.expansions.venus && game.gameOptions.requiresVenusTrackCompletion) {
    result.push({done: game.getVenusScaleLevel() / max.venusStep, total: max.venus / max.venusStep, planet: true});
  }
  // The Moon's three rates, when the game only ends once they are maxed too.
  const moon = game.moonData;
  if (moon !== undefined && game.gameOptions.requiresMoonTrackCompletion) {
    result.push({done: moon.habitatRate, total: MAXIMUM_HABITAT_RATE, planet: true});
    result.push({done: moon.miningRate, total: MAXIMUM_MINING_RATE, planet: true});
    result.push({done: moon.logisticRate, total: MAXIMUM_LOGISTIC_RATE, planet: true});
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
  // Longer Mars tracks (the GIGA board, Legacy radiation) make longer games, though cards that move them further also
  // come along. Venus and the Moon don't scale it: players raise them alongside Mars with their own cards, so having to
  // finish them adds about a generation each (Leo's 2-player games with both end around generation 11-12).
  const steps = tracks(game).filter((t) => t.planet !== true).reduce((sum, t) => sum + t.total, 0);
  length *= Math.pow(steps / STANDARD_STEPS, 0.75);
  const options = game.gameOptions;
  if (options.expansions.venus && (options.requiresVenusTrackCompletion || !options.solarPhaseOption)) {
    // Venus is one more thing to spend on, or one more thing to finish.
    length += WEIGHTS.planetLength;
  }
  if (game.moonData !== undefined && options.requiresMoonTrackCompletion) {
    length += WEIGHTS.planetLength;
  }
  if (!options.expansions.prelude) {
    length += WEIGHTS.noPreludeLength;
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
 *
 * It never runs past the usual length plus `lengthSlack`: real players close a game that drags, and a bot that
 * expected an endless game would keep building its engine and never close it. Past that point every generation is
 * treated as the last.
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
  const estimate = (1 - trust) * prior + trust * observed;
  const deadline = length + WEIGHTS.lengthSlack - (game.generation - 1);
  return Math.max(1, Math.min(estimate, deadline));
}

/**
 * How many steps a typical global parameter still rises per generation: the steps left on all tracks spread over the
 * generations left and the tracks. For guessing when a card's requirement will be met.
 */
export function trackPace(game: IGame, left: number = generationsLeft(game)): number {
  const all = tracks(game);
  const remaining = all.reduce((sum, t) => sum + Math.max(0, t.total - t.done), 0);
  return Math.max(0.5, remaining / Math.max(1, left) / Math.max(1, all.length));
}

/**
 * What 1 M€ in stock is worth: its face value while there is time to spend it well, falling to `stockAtEnd` in the last
 * generation, when only standard projects are left to spend it on and anything still in stock after that scores nothing.
 */
export function stockFactor(left: number): number {
  const time = Math.max(0, Math.min(1, (left - 1) / WEIGHTS.stockFade));
  return WEIGHTS.stockAtEnd + (1 - WEIGHTS.stockAtEnd) * time;
}

/**
 * How much of a player's steel (or titanium) they can expect to spend, as a share of what they have and will produce:
 * 1 while they will play enough cards to spend it on, less as it piles up, with the excess counting for `excessMetal`.
 *
 * What they can spend is the cards they can still afford to play (`playableCards`), times the share of those that take
 * the metal and what such a card costs in it: read from the hand, with a typical deck mixed in. Counting every
 * building card in hand made a bot holding 12 cards it would never play keep its steel for them, so steel kept its full
 * value, the bot kept buying steel production, and medium bots had 25 steel in stock from generation 10 on.
 */
export function metalShare(player: IPlayer, metal: 'steel' | 'titanium', left: number): number {
  if (WEIGHTS.metalUse === 0 || (metal === 'titanium' && player.canUseTitaniumAsMegacredits)) {
    return 1;
  }
  // The Moon's standard projects take steel and titanium, so there they never pile up for nothing.
  if (player.game.gameOptions.expansions.moon) {
    return 1;
  }
  const later = Math.max(0, left - 1);
  const supply = player[metal] + Math.max(0, player.production[metal]) * later;
  if (supply <= 0) {
    return 1;
  }
  const steel = metal === 'steel';
  const tag = steel ? Tag.BUILDING : Tag.SPACE;
  const worth = Math.max(1, steel ? player.getSteelValue() : player.getTitaniumValue());
  const tagged = player.cardsInHand.filter((card) => card.tags.includes(tag));
  const prior = WEIGHTS.metalPriorCards;
  const typicalShare = steel ? WEIGHTS.buildingShare : WEIGHTS.spaceShare;
  const typicalCost = steel ? WEIGHTS.steelPerCard : WEIGHTS.titaniumPerCard;
  const share = (tagged.length + typicalShare * prior) / (player.cardsInHand.length + prior);
  const perCard = (sum(tagged.map((card) => (card.cost ?? 0) / worth)) + typicalCost * prior) / (tagged.length + prior);
  const use = playableCards(player, left) * share * perCard;
  if (supply <= use) {
    return 1;
  }
  return (use + (supply - use) * WEIGHTS.excessMetal) / supply;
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
  // Helion spends heat as M€, so it is worth what M€ in stock is worth (less near the end).
  const stock = stockFactor(left);
  const heat = Math.max(heatAsTR, heatAsPlants, player.canUseHeatAsMegaCredits ? stock : WEIGHTS.spentHeat);

  let value = 0;
  value += p.megacredits * income;
  const steelShare = metalShare(player, 'steel', left);
  const titaniumShare = metalShare(player, 'titanium', left);
  value += p.steel * WEIGHTS.steelProduction * income * steelShare;
  value += p.titanium * WEIGHTS.titaniumProduction * income * titaniumShare;
  value += p.energy * WEIGHTS.energyProduction * income;
  // Heat comes in at production and can't be turned into temperature after the last one.
  value += p.heat * heat * income;
  // Plants from the last production phase can still become a greenery, so they count one generation more.
  value += p.plants * plant * annuity(Math.min(left, WEIGHTS.plantHorizon));

  value += moneyValue(player, left, tr, stock);
  value += player.steel * WEIGHTS.steel * stock * steelShare;
  value += player.titanium * WEIGHTS.titanium * stock * titaniumShare;
  value += player.energy * WEIGHTS.energy;
  value += player.heat * heat;
  value += player.plants * Math.max(plant, ResourcesAsMoney.plantValue(player) * stock);

  value += handValue(game, player, left);

  for (const card of player.tableau) {
    value += (card.resourceCount ?? 0) * resourceValue(card.name, heat, stock);
    if (card.type === CardType.CORPORATION || card.type === CardType.PRELUDE || card.type === CardType.CEO) {
      continue;
    }
    if (card.type === CardType.EVENT) {
      continue;
    }
    const share = card.type === CardType.ACTIVE ? WEIGHTS.activeCardShare : WEIGHTS.automatedCardShare;
    value += (card.cost ?? 0) * share;
  }

  // Colonies: each owned colony pays its colony bonus whenever anyone trades there, and extra trade fleets trade.
  if (game.gameOptions.expansions.colonies) {
    const future = annuity(left - 1);
    for (const colony of game.colonies) {
      const mine = colony.colonies.filter((id) => id === player.id).length;
      if (mine > 0) {
        value += mine * colonyBonusValue(colony) * WEIGHTS.colonyTradesPerGeneration * future;
      }
    }
    value += Math.max(0, player.colonies.getFleetSize() - 1) * WEIGHTS.extraFleet * future;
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

/**
 * The M€ in stock. All of it is worth face value (`stock`, less near the end) while the player's cards in hand can use
 * it. Money beyond that, counting the income still to come, will go into standard projects sooner or later, so the
 * spare part of what they hold is only worth what a standard project turns it into. That makes a bot with money to
 * spare and little to play terraform with it, as a player would, instead of saving it all game.
 */
export function moneyValue(player: IPlayer, left: number, tr: number, stock: number = stockFactor(left)): number {
  const money = player.megaCredits;
  if (money <= 0) {
    return money * stock;
  }
  const income = player.production.megacredits + player.terraformRating;
  const coming = money + Math.max(0, income) * Math.max(0, left - 1);
  const handCost = player.cardsInHand.reduce((sum, card) => sum + (card.cost ?? 0), 0);
  const spare = Math.max(0, Math.min(money, coming - handCost - WEIGHTS.cashReserve));
  const spareRate = Math.min(stock, Math.max(WEIGHTS.stockAtEnd, WEIGHTS.spareShare * tr / WEIGHTS.standardProjectPerTR));
  return (money - spare) * stock + spare * spareRate;
}

/**
 * One resource on a card, on top of any VP it scores (those are counted with the VP). A resource that pays for things is
 * worth what it pays, like M€ in stock (so less near the end, which makes the bot spend it); Stormcraft's floaters are
 * worth 2 heat. Anything else gets a small flat value for what it tends to lead to, which fades the same way.
 */
function resourceValue(card: CardName, heat: number, stock: number): number {
  const pays = PAYING_RESOURCES.get(card);
  if (pays !== undefined) {
    return pays * stock;
  }
  if (card === CardName.STORMCRAFT_INCORPORATED) {
    return STORMCRAFT_HEAT_PER_FLOATER * heat;
  }
  return WEIGHTS.cardResource * stock;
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

/**
 * About how many cards `player` can still afford to play before the game ends: two, plus their income for the
 * productions left at about `cardPlayCost` a card. Money in stock is left out on purpose, so that spending it on
 * something else doesn't look like it makes the hand worth less.
 */
export function playableCards(player: IPlayer, left: number): number {
  const income = Math.max(0, player.production.megacredits + player.terraformRating);
  return 2 + income * Math.max(1, left - 1) / WEIGHTS.cardPlayCost;
}

/** The cards in hand: the ones there is money and time to play are worth `cardValue`, the rest only selling them. */
export function handValue(game: IGame, player: IPlayer, left: number = generationsLeft(game)): number {
  const count = player.cardsInHand.length;
  const useful = Math.min(count, playableCards(player, left));
  return useful * cardValue(game, left) + (count - useful) * WEIGHTS.cardFloor;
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
 *
 * `left` lets the bot value every option it tries against the same game length (see HeuristicBot.decideAction).
 */
/** True once the game has run past its usual length plus the slack: every generation is then treated as the last. */
export function inOvertime(game: IGame): boolean {
  return game.generation >= expectedLength(game) + WEIGHTS.lengthSlack;
}

/** Steps already taken on the tracks that end the game. */
export function stepsDone(game: IGame): number {
  return tracks(game).reduce((sum, t) => sum + Math.min(t.done, t.total), 0);
}

/**
 * A cost (≤ 0) for every track that ends the game (oceans, Venus or the Moon when they must be finished...) lagging
 * behind Mars's progress: a lagging track holds the game open later, when only standard projects can catch it up. So
 * each step that catches a track up is worth `catchUpStep` more, and steps on a track that's keeping up are not.
 * Without this, bots left Venus at 8 % until the last generations, and games with Venus required ran 3 generations
 * longer than without.
 */
export function catchUpValue(game: IGame): number {
  const all = tracks(game);
  const mars = all.filter((t) => t.planet !== true);
  const marsTotal = mars.reduce((sum, t) => sum + t.total, 0);
  if (marsTotal === 0) {
    return 0;
  }
  // Measured against Mars's progress: temperature and oxygen move with heat and plants all game anyway.
  const share = mars.reduce((sum, t) => sum + Math.min(t.done, t.total), 0) / marsTotal;
  let value = 0;
  for (const track of all) {
    const due = Math.min(track.total, (share - WEIGHTS.catchUpSlack) * track.total);
    const weight = track.planet === true ? WEIGHTS.catchUpStep : WEIGHTS.catchUpStep * WEIGHTS.catchUpMars;
    value -= weight * Math.max(0, due - track.done);
  }
  return value;
}

export function relativeValue(game: IGame, player: IPlayer, left: number = generationsLeft(game)): number {
  const closing = (inOvertime(game) ? WEIGHTS.overtimeStep * stepsDone(game) : 0) + catchUpValue(game);
  const opponents = game.players.filter((p) => p !== player);
  if (opponents.length === 0) {
    return playerValue(game, player, left) + closing;
  }
  const weight = WEIGHTS.opponents / opponents.length;
  let others = 0;
  for (const other of opponents) {
    others += playerValue(game, other, left);
  }
  return playerValue(game, player, left) - weight * others + closing;
}
