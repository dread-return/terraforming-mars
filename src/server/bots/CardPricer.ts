import {CardName} from '../../common/cards/CardName';
import {CardType} from '../../common/cards/CardType';
import {Tag} from '../../common/cards/Tag';
import {RequirementType} from '../../common/cards/RequirementType';
import {Game} from '../Game';
import {IGame} from '../IGame';
import {IPlayer} from '../IPlayer';
import {PlayerInput} from '../PlayerInput';
import {ICard} from '../cards/ICard';
import {IProjectCard} from '../cards/IProjectCard';
import {ICorporationCard} from '../cards/corporation/ICorporationCard';
import {CardRequirements} from '../cards/requirements/CardRequirements';
import {GlobalParameterRequirement} from '../cards/requirements/GlobalParameterRequirement';
import {TagCardRequirement} from '../cards/requirements/TagCardRequirement';
import {newCeo, newCorporationCard, newPrelude, newProjectCard} from '../createCard';
import {Simulation} from '../game/Simulation';
import * as StateValue from './StateValue';

/** How many questions a card may ask on the copy before the pricer gives up on it. */
const MAX_ANSWERS = 30;
/** Generations per missing tag, for a tag requirement: about one tag every other generation. */
const GENERATIONS_PER_TAG = 1.5;
/** Generations to wait for any other unmet requirement (cities, colonies, production...). */
const GENERATIONS_OTHER = 2;
/** Each generation of waiting for a requirement makes a card a bit less certain to be played. */
const WAIT_DISCOUNT = 0.9;
/** M€ to buy a card at research or in the opening hand. */
export const CARD_BUY_COST = 3;

/** Answers one question on a copy of the game, as the bot would. False when it can't. */
export type Answerer = (input: PlayerInput, player: IPlayer) => boolean;

/** What playing a card would be worth to a player, in M€, and when they could play it. */
export type Price = {
  /** The card's effect, valued as if played now (or once its requirements are met), less what it costs. */
  net: number,
  /** Generations until its requirements are met; Infinity when they never will be (a maximum already passed). */
  wait: number,
};

/**
 * Prices cards by trying them, the way the medium bot tries actions: on a copy of the game, the player plays the card
 * for free, any questions it asks are answered as the bot would answer them, and the value model scores the result.
 * The card's cost (after the player's discounts) is then taken off. It never reads card text, so every expansion's
 * cards are priced the same way, and a corporation's effects show up in what the cards it likes are worth.
 *
 * A card whose requirements aren't met yet is played on the copy anyway, valued as if fewer generations were left by
 * the time it can be played, and discounted a little per generation of waiting. One that can never be played (past a
 * maximum, or not before the end) is worth nothing.
 */
export class CardPricer {
  /** Prices already worked out, by game, generation, phase, base, player and card. */
  private readonly cache = new Map<string, number | undefined>();

  constructor(private readonly answer: Answerer) {}

  /** The copy every price starts from: the game as it is, or with something done first (a corporation played). */
  public static base(game: IGame): string {
    return JSON.stringify(game.serialize());
  }

  /** What the game would gain from `player` playing `name` for free, before costs, on `base`. Undefined if it broke. */
  public effect(base: string, game: IGame, player: IPlayer, name: CardName, left: number, baseKey: string = ''): number | undefined {
    const key = `${game.id}|${game.generation}|${game.phase}|${baseKey}|${player.id}|${name}|${left.toFixed(2)}`;
    if (this.cache.has(key)) {
      return this.cache.get(key);
    }
    if (this.cache.size > 5000) {
      this.cache.clear();
    }
    const value = Simulation.run(() => this.tryCard(base, player, name, left));
    this.cache.set(key, value);
    return value;
  }

  private tryCard(base: string, player: IPlayer, name: CardName, left: number): number | undefined {
    let copy: IGame;
    try {
      copy = Game.deserialize(JSON.parse(base));
    } catch (e) {
      return undefined;
    }
    const me = copy.getPlayerById(player.id);
    // Whatever the player was being asked (a draft, the opening hand) is not part of this.
    (me as unknown as {waitingFor: unknown, waitingForCb: unknown}).waitingFor = undefined;
    (me as unknown as {waitingFor: unknown, waitingForCb: unknown}).waitingForCb = undefined;
    const before = StateValue.relativeValue(copy, me, left);
    try {
      const corporation = newCorporationCard(name);
      if (corporation !== undefined) {
        me.playCorporationCard(corporation);
      } else {
        const card = newProjectCard(name) ?? newPrelude(name) ?? newCeo(name);
        if (card === undefined) {
          return undefined;
        }
        // Requirements are left out on purpose (the price is for once they're met), but not what the card itself takes:
        // Shipment to Earth played without 3 plants and 3 steel would look like 3 free TR. A few cards (Local Heat
        // Trapping) check that in their own `canPlay`, which is the whole check when there are no requirements.
        const takes = card.requirements.length === 0 ? card.canPlay(me, {cost: 0}) : card.canPlayPostRequirements(me, {cost: 0});
        if (!takes) {
          return undefined;
        }
        me.playCard(card as IProjectCard);
      }
      copy.deferredActions.runAll(() => {});
      for (let n = 0; n < MAX_ANSWERS; n++) {
        const waiting = me.getWaitingFor();
        if (waiting === undefined) {
          break;
        }
        if (!this.answer(waiting, me)) {
          return undefined;
        }
        copy.deferredActions.runAll(() => {});
      }
    } catch (e) {
      return undefined;
    }
    return StateValue.relativeValue(copy, me, left) - before;
  }

  /**
   * What `card` is worth to `player`: its effect when played (once its requirements are met), less its cost. Prices
   * from `base` (default: the game as it is now); `baseKey` names that base for the cache.
   */
  public price(game: IGame, player: IPlayer, card: ICard, base?: string, baseKey: string = ''): Price {
    const left = StateValue.generationsLeft(game);
    const wait = waitFor(game, player, card, left);
    if (!Number.isFinite(wait) || wait >= left - 0.5) {
      return {net: 0, wait: Infinity};
    }
    const at = Math.max(1, left - wait);
    const effect = this.effect(base ?? CardPricer.base(game), game, player, card.name, at, baseKey);
    if (effect === undefined) {
      return {net: 0, wait};
    }
    const cost = costOf(player, card);
    return {net: effect * Math.pow(WAIT_DISCOUNT, wait) - paidCost(player, card, cost, at), wait};
  }

  /** A corporation tried on a copy: the copy with it played, for pricing cards that go with it, and its value. */
  public withCorporation(game: IGame, player: IPlayer, corporation: ICorporationCard): {base: string, value: number} | undefined {
    return Simulation.run(() => {
      try {
        const copy = Game.deserialize(JSON.parse(CardPricer.base(game)));
        const me = copy.getPlayerById(player.id);
        (me as unknown as {waitingFor: unknown, waitingForCb: unknown}).waitingFor = undefined;
        (me as unknown as {waitingFor: unknown, waitingForCb: unknown}).waitingForCb = undefined;
        const left = StateValue.generationsLeft(copy);
        const before = StateValue.relativeValue(copy, me, left);
        const card = newCorporationCard(corporation.name);
        if (card === undefined) {
          return undefined;
        }
        me.playCorporationCard(card);
        copy.deferredActions.runAll(() => {});
        for (let n = 0; n < MAX_ANSWERS && me.getWaitingFor() !== undefined; n++) {
          const waiting = me.getWaitingFor();
          if (waiting === undefined || !this.answer(waiting, me)) {
            break;
          }
          copy.deferredActions.runAll(() => {});
        }
        (me as unknown as {waitingFor: unknown, waitingForCb: unknown}).waitingFor = undefined;
        (me as unknown as {waitingFor: unknown, waitingForCb: unknown}).waitingForCb = undefined;
        return {base: JSON.stringify(copy.serialize()), value: StateValue.relativeValue(copy, me, left) - before};
      } catch (e) {
        return undefined;
      }
    });
  }
}

/** What `card` costs `player` to play, after discounts. Preludes, CEOs and corporations cost nothing. */
export function costOf(player: IPlayer, card: ICard): number {
  if (card.type === CardType.PRELUDE || card.type === CardType.CEO || card.type === CardType.CORPORATION) {
    return 0;
  }
  try {
    return player.getCardCost(card as IProjectCard);
  } catch (e) {
    return card.cost ?? 0;
  }
}

/**
 * What paying `cost` for `card` costs the player in value. Steel goes to a building card and titanium to a space card
 * first, at what that metal is worth to the player: little when they have more of it than they can spend.
 */
export function paidCost(player: IPlayer, card: ICard, cost: number, left: number): number {
  let rest = cost;
  let paid = 0;
  const metals: Array<['steel' | 'titanium', Tag, number, number]> = [
    ['steel', Tag.BUILDING, player.getSteelValue(), StateValue.WEIGHTS.steel],
    ['titanium', Tag.SPACE, player.getTitaniumValue(), StateValue.WEIGHTS.titanium],
  ];
  for (const [metal, tag, worth, weight] of metals) {
    if (rest <= 0 || player[metal] <= 0 || !card.tags.includes(tag) || worth <= 0) {
      continue;
    }
    const units = Math.min(player[metal], Math.ceil(rest / worth));
    const share = StateValue.metalShare(player, metal, left);
    paid += units * weight * StateValue.stockFactor(left) * share;
    rest = Math.max(0, rest - units * worth);
  }
  return paid + rest * moneyRate(player, rest, left);
}

/**
 * What a M€ spent on a card costs the player in value: what the money they would spend is worth to them (spare money
 * is cheap, money near the end is cheap). Money they don't have yet comes out of income at face value.
 */
export function moneyRate(player: IPlayer, cost: number, left: number): number {
  if (cost <= 0) {
    return 1;
  }
  const tr = StateValue.trValue(player.game, left);
  const have = Math.max(0, Math.min(cost, player.megaCredits));
  const spent = StateValue.moneyValue(player, left, tr) - moneyAfter(player, have, left, tr);
  return (spent + (cost - have)) / cost;
}

function moneyAfter(player: IPlayer, spend: number, left: number, tr: number): number {
  const saved = player.megaCredits;
  try {
    player.megaCredits = saved - spend;
    return StateValue.moneyValue(player, left, tr);
  } finally {
    player.megaCredits = saved;
  }
}

/**
 * Generations until `player` meets `card`'s requirements: 0 when they do now, Infinity when they never will (a maximum
 * already passed). Global parameters rise at the table's pace; a missing tag takes a generation and a half; anything
 * else about two generations.
 */
export function waitFor(game: IGame, player: IPlayer, card: ICard, left: number): number {
  if (card.type === CardType.PRELUDE || card.type === CardType.CEO || card.type === CardType.CORPORATION) {
    return 0;
  }
  const compiled = (card as unknown as {properties?: {compiledRequirements?: CardRequirements}}).properties?.compiledRequirements;
  if (compiled === undefined || compiled.requirements.length === 0) {
    return 0;
  }
  const project = card as IProjectCard;
  try {
    if (compiled.satisfies(player, project)) {
      return 0;
    }
  } catch (e) {
    return GENERATIONS_OTHER;
  }
  const pace = StateValue.trackPace(game, left);
  let wait = 0;
  for (const requirement of compiled.requirements) {
    let met: boolean;
    try {
      met = requirement.satisfies(player, project);
    } catch (e) {
      met = false;
    }
    if (met) {
      continue;
    }
    if (requirement.max) {
      // Parameters and counts only go up.
      return Infinity;
    }
    if (requirement instanceof GlobalParameterRequirement) {
      wait = Math.max(wait, requirement.distance(player) / pace);
    } else if (requirement instanceof TagCardRequirement || requirement.type === RequirementType.TAG) {
      const tag = (requirement as TagCardRequirement).tag;
      const missing = Math.max(1, requirement.count - player.tags.count(tag, 'default'));
      wait = Math.max(wait, missing * GENERATIONS_PER_TAG);
    } else {
      wait = Math.max(wait, GENERATIONS_OTHER);
    }
  }
  return wait;
}

