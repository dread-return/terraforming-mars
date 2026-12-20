import {InputResponse} from '../../common/inputs/InputResponse';
import {CardType} from '../../common/cards/CardType';
import {SpaceBonus} from '../../common/boards/SpaceBonus';
import {Phase} from '../../common/Phase';
import {PlayerId} from '../../common/Types';
import {Random, UnseededRandom} from '../../common/utils/Random';
import {Game} from '../Game';
import {SerializedDeck} from '../cards/SerializedDeck';
import {SerializedGame} from '../SerializedGame';
import {IGame} from '../IGame';
import {IPlayer} from '../IPlayer';
import {PlayerInput} from '../PlayerInput';
import {ICard} from '../cards/ICard';
import {ICorporationCard} from '../cards/corporation/ICorporationCard';
import {Space} from '../boards/Space';
import {Simulation} from '../game/Simulation';
import {calculateVictoryPoints} from '../game/calculateVictoryPoints';
import {AndOptions} from '../inputs/AndOptions';
import {SelectAmount} from '../inputs/SelectAmount';
import {GainResources} from '../inputs/GainResources';
import {InputError} from '../inputs/InputError';
import {OrOptions} from '../inputs/OrOptions';
import {SelectCard} from '../inputs/SelectCard';
import {SelectCardToPlay} from '../inputs/SelectCardToPlay';
import {SelectInitialCards} from '../inputs/SelectInitialCards';
import {SelectOption} from '../inputs/SelectOption';
import {SelectPayment} from '../inputs/SelectPayment';
import {SelectSpace} from '../inputs/SelectSpace';
import {UndoActionOption} from '../inputs/UndoActionOption';
import {autoPayment} from './AutoPayment';
import {CARD_BUY_COST, CardPricer, moneyRate} from './CardPricer';
import {PartyName} from '../../common/turmoil/PartyName';
import {CardName} from '../../common/cards/CardName';
import {DOUBLE_PRELUDES} from '../cards/eternity/EternityUtils';
import {IBot} from './IBot';
import {RandomBot} from './RandomBot';
import * as StateValue from './StateValue';
import * as ColonyValue from './ColonyValue';
import {SelectColony} from '../inputs/SelectColony';
import {IColony} from '../colonies/IColony';

/** How the bot values a position. StateValue is the current model; StateValueV1 is kept to compare against. */
export type ValueModel = {
  generationsLeft(game: IGame): number;
  /** `left` is the game length to value against; models that don't take it work it out themselves. */
  relativeValue(game: IGame, player: IPlayer, left?: number): number;
};

const PASS = 'Pass for this generation';

/** Preludes a bot never gives up to a double prelude (Dome Valley and the like), and plays before one. */
const KEEP_PRELUDES: ReadonlySet<CardName> = new Set([CardName.MERGER, CardName.DELTA_PROJECT]);

/** Never spend more than this many answers on one simulated option: a loop in the engine must not hang the bot. */
const MAX_SIMULATED_ANSWERS = 80;
/** An option has to beat doing nothing by this much (M€) to be worth taking. */
const MIN_GAIN = 0.25;
/**
 * The most options tried per decision. On the live server the time limit (BOT_THINK_MS) usually stops it first; 24 was
 * too few on big tables, where the pricier standard projects that end the game (greenery, the Moon's) never got a turn.
 */
const MAX_TRIALS = 40;
/** At least this many options are tried however long they take. */
const MIN_TRIALS = 6;
/**
 * How much value (M€) a heat or plant conversion may lose and still be taken before passing. Leftover heat and plants
 * at the end of a generation look wasteful to players, and the value model's doubts about them are usually small.
 */
const LEFTOVER_TOLERANCE = 3;
/** Generations left from which the first award may be funded (see `HeuristicBot.awardHorizon`). */
const FIRST_AWARD_LEFT = 8;
/** How long, in ms, the bot spends trying options per decision unless told otherwise. It blocks the server while it thinks. */
const DEFAULT_THINK_MS = Number(process.env.BOT_THINK_MS ?? 1500);

/**
 * How hard the bot tries. Medium tries up to 24 options for 1.5 s and takes the best. Easy is the same player on a bad
 * day: it looks at a handful of options, misjudges each by a few M€, and sometimes settles for less.
 */
export type BotStyle = {
  /** The most options tried per decision. */
  maxTrials: number;
  /** At least this many are tried however long they take. */
  minTrials: number;
  /** Each option's value is off by up to this many M€, either way. */
  noise: number;
  /** An option has to beat doing nothing by this much (M€) to be worth taking. */
  minGain: number;
  /** Time limit per decision, in ms. Overrides the constructor's when it is shorter. */
  thinkMs: number;
  /**
   * Choose cards (drafts, research, the opening hand, the corporation) by pricing each one on a copy of the game. When
   * false, cards are ranked by their face alone, as before December 2026 (the arena's `medium-face` seat).
   */
  priceCards: boolean;
  /** How much a card is worth taking in a draft only so the next players don't get it, against what it's worth to them. */
  denial: number;
};

export const MEDIUM_STYLE: BotStyle = {maxTrials: MAX_TRIALS, minTrials: MIN_TRIALS, noise: 0, minGain: MIN_GAIN, thinkMs: Infinity, priceCards: true, denial: 0.5};
export const EASY_STYLE: BotStyle = {maxTrials: 8, minTrials: 3, noise: 4, minGain: 1, thinkMs: 400, priceCards: false, denial: 0};

type Step = {signature: string, response: InputResponse};

type Trial = {response: InputResponse, label: string, /** M€ it costs, to try the cheap ones first. */ cost: number};

type Outcome = {value: number, trail: ReadonlyArray<Step>};

/** How many cards of each draw pile a trial keeps. An action draws a handful at most. */
const TRIAL_DECK_CARDS = 40;

/**
 * The saved game with short decks. Rebuilding every card in a full draw pile is most of the cost of copying a game,
 * and a trial draws nothing like that many. A trial that does run dry just fails and is not chosen.
 */
export function trimDecks(game: SerializedGame): SerializedGame {
  const shorten = (deck: SerializedDeck | undefined): SerializedDeck | undefined =>
    // The discard pile is kept too (its top cards): Black Hole Probe and Junk Ventures can only act when it isn't empty,
    // and with it emptied their action went missing from the copy's menu.
    deck === undefined ? undefined : {...deck, drawPile: deck.drawPile.slice(-TRIAL_DECK_CARDS), discardPile: deck.discardPile.slice(-TRIAL_DECK_CARDS)};
  return {
    ...game,
    projectDeck: shorten(game.projectDeck) as SerializedDeck,
    preludeDeck: shorten(game.preludeDeck) as SerializedDeck,
    ceoDeck: shorten(game.ceoDeck) as SerializedDeck,
    corporationDeck: shorten(game.corporationDeck) as SerializedDeck,
  };
}

export function titleOf(input: PlayerInput): string {
  return typeof input.title === 'string' ? input.title : input.title.message;
}

function signatureOf(input: PlayerInput): string {
  return `${input.constructor.name}:${titleOf(input)}`;
}

function isActionMenu(input: PlayerInput | undefined): input is OrOptions {
  return input instanceof OrOptions && input.options.some((o) => o instanceof SelectOption && o.title === PASS);
}

/**
 * Plays by trying things out.
 *
 * On its turn it copies the game, takes each option it could take on the copy, and scores what it ends up with (see
 * StateValue). It takes the option that gains the most, or passes when nothing gains anything. Smaller questions inside
 * an option (where a tile goes, how to pay) are answered with simple rules, and the answers that scored best are
 * replayed on the real game, so what happens is what was tried.
 *
 * It only looks one action ahead, and it knows nothing about what the others hold. It plays like a player who always
 * makes the locally best move, which is much better than random and still beatable.
 */
export class HeuristicBot implements IBot {
  private readonly random: RandomBot;
  /** What to answer next in the action being carried out, per seat. */
  private readonly plans = new Map<PlayerId, Array<Step>>();
  /** Prices cards by trying them on a copy of the game. */
  public readonly pricer = new CardPricer((input, player) => {
    this.nested++;
    try {
      return this.answerAndProcess(input, player) !== undefined;
    } finally {
      this.nested--;
    }
  });
  /**
   * Above 0 while the bot is working on a copy (trying an action or pricing a card). Card questions asked there get the
   * quick face-value answer: pricing cards inside a copy would mean copies inside copies.
   */
  private nested = 0;

  /**
   * @param thinkMs how long to spend trying options per decision. Pass Infinity for repeatable play (only the cap on the
   * number of options applies), as the simulator does.
   * @param values how positions are valued (the arena passes the old model to compare).
   * @param style how hard it tries: MEDIUM_STYLE or EASY_STYLE.
   */
  constructor(
    private readonly rng: Random = UnseededRandom.INSTANCE,
    private readonly thinkMs: number = DEFAULT_THINK_MS,
    private readonly values: ValueModel = StateValue,
    private readonly style: BotStyle = MEDIUM_STYLE) {
    this.random = new RandomBot(rng);
  }

  public decide(input: PlayerInput, player: IPlayer, attempt: number): InputResponse {
    if (attempt > 0) {
      // The engine turned the clever answer down. Fall back to guessing so the game keeps moving.
      this.plans.delete(player.id);
      return this.random.decide(input, player, attempt);
    }
    if (isActionMenu(input)) {
      return this.decideAction(input, player);
    }
    const plan = this.plans.get(player.id);
    if (plan !== undefined && plan.length > 0) {
      const next = plan[0];
      if (next.signature === signatureOf(input)) {
        plan.shift();
        return next.response;
      }
      // The game asked something the trial didn't see. Drop the plan rather than answer a different question.
      this.plans.delete(player.id);
    }
    return this.answer(input, player, attempt);
  }

  // -------------------------------------------------------------------------------------------------------------------
  // The action menu
  // -------------------------------------------------------------------------------------------------------------------

  private decideAction(menu: OrOptions, player: IPlayer): InputResponse {
    const game = player.game;
    const pass = this.passResponse(menu);
    const trials = this.trials(menu, player);
    if (trials.length === 0) {
      return pass;
    }

    // One copy of the game's state, parsed afresh for every trial.
    const saved = JSON.stringify(trimDecks(game.serialize()));
    // Every option is valued against the same game length as doing nothing. Otherwise a step on a global parameter
    // would look like a loss: it shortens the expected game, which makes the bot's own production and hand worth less,
    // and the bots would never finish a game. Whether ending sooner suits the bot is for a stronger bot to weigh.
    const left = this.values.generationsLeft(game);
    const baseline = this.values.relativeValue(game, player, left);
    const menuTitles = menu.options.map((o) => titleOf(o));
    if (process.env.BOT_DEBUG) {
      // A copy should be worth what the real game is; when it isn't, something doesn't survive saving and loading.
      Simulation.run(() => {
        const copy = Game.deserialize(JSON.parse(saved));
        const copyValue = this.values.relativeValue(copy, copy.getPlayerById(player.id), left);
        const copyMenu = copy.getPlayerById(player.id).getWaitingFor();
        const titles = (m: PlayerInput | undefined) => m instanceof OrOptions ? m.options.map((o) => titleOf(o)).join(' | ') : String(m?.constructor.name);
        if (titles(copyMenu) !== titles(menu)) {
          console.log(`  [${player.name} g${game.generation}] MENU DIFFERS\n    real: ${titles(menu)}\n    copy: ${titles(copyMenu)}`);
          const me = copy.getPlayerById(player.id);
          for (const card of player.tableau) {
            const twin = me.tableau.get(card.name);
            const act = (c: unknown, p: IPlayer) => {
              try {
                return (c as {canAct?: (p: IPlayer) => boolean}).canAct?.(p);
              } catch (e) {
                return 'throws';
              }
            };
            const a = act(card, player);
            const b = act(twin, me);
            if (a !== b) {
              console.log(`    ${card.name}: real canAct ${a}, copy canAct ${b}, real resources ${card.resourceCount}, copy ${twin?.resourceCount}`);
            }
          }
        }
        if (Math.abs(copyValue - baseline) > 1) {
          console.log(`  [${player.name} g${game.generation}] COPY DIFFERS: real ${baseline.toFixed(1)} copy ${copyValue.toFixed(1)}`);
          for (const p of game.players) {
            const real = calculateVictoryPoints(p);
            const copied = calculateVictoryPoints(copy.getPlayerById(p.id));
            console.log(`    ${p.name} real ${JSON.stringify(real)}`);
            console.log(`    ${p.name} copy ${JSON.stringify(copied)}`);
          }
        }
      });
    }
    const started = Date.now();
    // Cheap options first, so that a time limit cuts the expensive ones.
    const style = this.style;
    const thinkMs = Math.min(this.thinkMs, style.thinkMs);
    let ordered = HeuristicBot.roundRobin(trials);
    if (ordered.length > style.maxTrials) {
      // Medium keeps the first ones; easy picks a random handful, so it overlooks good options now and then.
      ordered = style.noise > 0 ? this.sample(ordered, style.maxTrials) : ordered.slice(0, style.maxTrials);
    }
    let best: {trial: Trial, outcome: Outcome} | undefined;
    for (let i = 0; i < ordered.length; i++) {
      if (i >= style.minTrials && Date.now() - started > thinkMs) {
        break;
      }
      const trial = ordered[i];
      const outcome = this.tryOut(saved, player, trial.response, left, menuTitles);
      if (outcome === undefined) {
        continue;
      }
      const value = outcome.value + (this.rng.next() * 2 - 1) * style.noise;
      if (process.env.BOT_DEBUG) {
        const sub = JSON.stringify(trial.response).slice(0, 90);
        console.log(`  [${player.name} g${game.generation}] ${(value - baseline).toFixed(1).padStart(6)}  ${trial.label} ${sub}`);
      }
      if (best === undefined || value > best.outcome.value) {
        best = {trial, outcome: {...outcome, value}};
      }
    }
    if (best === undefined || best.outcome.value < baseline + style.minGain) {
      // A corporation's (or Relativistic Reverberation's) first action has to be taken before anything else, so passing
      // on it would mean passing every generation. Take it, however little it scores.
      const firstAction = menu.options.findIndex((o) => o instanceof SelectOption && titleOf(o).startsWith('Take first action'));
      if (firstAction >= 0) {
        if (best !== undefined) {
          this.plans.set(player.id, [...best.outcome.trail]);
          return best.trial.response;
        }
        this.plans.delete(player.id);
        return {type: 'or', index: firstAction, response: {type: 'option'}};
      }
      // Before passing, turn heat into temperature and plants into greenery: resources left over at the end of a
      // generation are a wasted turn's worth of terraforming. Taken unless it clearly costs the bot (Reds, a lead on
      // Thermalist it would give away).
      const conversion = this.leftoverConversion(menu, player, saved, left, baseline, menuTitles);
      if (conversion !== undefined) {
        this.plans.set(player.id, [...conversion.outcome.trail]);
        return conversion.trial.response;
      }
      this.plans.delete(player.id);
      return pass;
    }
    this.plans.set(player.id, [...best.outcome.trail]);
    return best.trial.response;
  }

  /** Whether a menu entry turns heat or plants into a global parameter (or Twilight farming's plants). */
  public static isConversion(option: PlayerInput): boolean {
    const title = titleOf(option);
    return option.eligibleForDefault !== false &&
      (/^Convert \S+ (heat|plants) into (temperature|greenery)/.test(title) || title.includes('(Twilight farming)'));
  }

  /** The best heat or plant conversion that doesn't lose more than a little value, for spending leftovers on passing. */
  private leftoverConversion(menu: OrOptions, player: IPlayer, saved: string, left: number, baseline: number,
    menuTitles: ReadonlyArray<string>): {trial: Trial, outcome: Outcome} | undefined {
    let best: {trial: Trial, outcome: Outcome} | undefined;
    menu.options.forEach((option, index) => {
      if (!HeuristicBot.isConversion(option)) {
        return;
      }
      for (const sub of this.subTrials(option, player)) {
        const trial: Trial = {label: titleOf(option), response: {type: 'or', index, response: sub}, cost: 0};
        const outcome = this.tryOut(saved, player, trial.response, left, menuTitles);
        if (outcome !== undefined && (best === undefined || outcome.value > best.outcome.value)) {
          best = {trial, outcome};
        }
      }
    });
    return best !== undefined && best.outcome.value >= baseline - LEFTOVER_TOLERANCE ? best : undefined;
  }

  /**
   * `response` (an answer to the real action menu, whose entries are `menuTitles`) for the copy's menu: the same entry
   * by name, in case the copy lists its entries differently. A menu that differed by one entry used to shift every
   * answer onto the wrong entry, so nearly every option failed on the copy and the bot stopped playing.
   */
  public static matchMenu(response: InputResponse, menuTitles: ReadonlyArray<string>, copyMenu: PlayerInput | undefined): InputResponse {
    if (response.type !== 'or' || !(copyMenu instanceof OrOptions) || menuTitles.length === 0) {
      return response;
    }
    const title = menuTitles[response.index];
    const index = copyMenu.options.findIndex((o) => titleOf(o) === title);
    return index < 0 || index === response.index ? response : {...response, index};
  }

  /**
   * The order to try options in: the cheapest way of taking each menu entry first (play a card, a standard project, a
   * card action, trade...), then the second cheapest of each, and so on. Sorting everything by cost alone let one entry
   * with many free variants (Planetary Engineering Corps offers one per card in hand) fill every slot, so a bot holding
   * 50 cards never tried a standard project and sat on its money for the rest of the game.
   */
  public static roundRobin<T extends {response: InputResponse, cost: number}>(trials: ReadonlyArray<T>): Array<T> {
    const groups = new Map<number, Array<T>>();
    for (const trial of trials) {
      const key = trial.response.type === 'or' ? trial.response.index : -1;
      const group = groups.get(key) ?? [];
      group.push(trial);
      groups.set(key, group);
    }
    for (const group of groups.values()) {
      group.sort((a, b) => a.cost - b.cost);
    }
    const result: Array<T> = [];
    for (let round = 0; result.length < trials.length; round++) {
      // Within a round, cheaper first, so a time limit still cuts the expensive ones.
      const layer = [...groups.values()].filter((g) => g.length > round).map((g) => g[round]).sort((a, b) => a.cost - b.cost);
      result.push(...layer);
    }
    return result;
  }

  /** `count` of `items` picked at random, kept in their order. */
  private sample<T>(items: ReadonlyArray<T>, count: number): Array<T> {
    const indices = items.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng.next() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    return indices.slice(0, count).sort((a, b) => a - b).map((i) => items[i]);
  }

  private passResponse(menu: OrOptions): InputResponse {
    const index = menu.options.findIndex((o) => o instanceof SelectOption && o.title === PASS);
    return {type: 'or', index, response: {type: 'option'}};
  }

  /** Everything worth trying from the action menu. */
  private trials(menu: OrOptions, player: IPlayer): Array<Trial> {
    const left = this.values.generationsLeft(player.game);
    const result: Array<Trial> = [];
    menu.options.forEach((option, index) => {
      if (option instanceof UndoActionOption) {
        return;
      }
      // Funding an award is paid for now and scored at the end, and only for an award the bot is clearly winning: a tie
      // or a narrow lead pays for the others' points too. See awardHorizon for when.
      const fundAward = titleOf(option).startsWith('Fund an award');
      if (fundAward && left > HeuristicBot.awardHorizon(player.game)) {
        return;
      }
      for (const sub of this.subTrials(option, player)) {
        if (fundAward && !this.clearlyLeads(option, sub, player, left)) {
          continue;
        }
        result.push({label: `${titleOf(option)}`, response: {type: 'or', index, response: sub}, cost: this.costOf(sub)});
      }
    });
    return result;
  }

  /**
   * Whether the award a Fund-an-award response picks is one the bot leads clearly (see `leadsAward`).
   */
  private clearlyLeads(menu: PlayerInput, response: InputResponse, player: IPlayer, left: number): boolean {
    if (!(menu instanceof OrOptions) || response.type !== 'or') {
      return false;
    }
    const chosen = menu.options[response.index];
    const award = player.game.awards.find((a) => chosen !== undefined && titleOf(chosen) === a.name);
    if (award === undefined) {
      return false;
    }
    return HeuristicBot.leadsAward(award, player, left);
  }

  /**
   * Generations left from which the bot may fund an award. The first one is cheap (8 M€) and worth taking around the
   * middle of the game, before someone else funds it or catches up; the others wait for the last generations. With
   * all of them held to the end, bots funded their first award in generation 12 of 14.
   */
  public static awardHorizon(game: IGame): number {
    return game.fundedAwards.length === 0 ? FIRST_AWARD_LEFT : 3;
  }

  /**
   * Whether `player` leads `award` clearly: strictly ahead of everyone, by at least 2 and a fifth of their own score in
   * the last generations (1 in the very last, when there's no time to be caught), and by 3 and nearly a third of it
   * earlier, when the others have time to catch up.
   */
  public static leadsAward(award: {getScore(player: IPlayer): number}, player: IPlayer, left: number): boolean {
    const mine = award.getScore(player);
    const others = player.game.players.filter((p) => p !== player).map((p) => award.getScore(p));
    const best = others.length > 0 ? Math.max(...others) : 0;
    let margin: number;
    if (left <= 1) {
      margin = 1;
    } else if (left <= 3) {
      margin = Math.max(2, Math.ceil(mine * 0.2));
    } else {
      margin = Math.max(3, Math.ceil(mine * 0.3));
    }
    return mine - best >= margin;
  }

  /** What a response spends, in M€ and resources, for ordering. Zero for anything that isn't a payment. */
  private costOf(response: InputResponse): number {
    if (response.type === 'or') {
      return this.costOf(response.response);
    }
    if (response.type === 'projectCard') {
      return Object.values(response.payment).reduce((sum, n) => sum + (typeof n === 'number' ? n : 0), 0);
    }
    return 0;
  }

  private subTrials(option: PlayerInput, player: IPlayer): Array<InputResponse> {
    if (option instanceof SelectCardToPlay) {
      const responses: Array<InputResponse> = [];
      option.cards.forEach((card, i) => {
        if (option.config?.enabled?.[i] === false) {
          return;
        }
        // Two ways to pay: spending steel, titanium, heat and card resources first, or M€ first. Usually the first is
        // right, but those resources can be worth keeping (Helion's heat for the Thermalist award or the temperature,
        // microbes and floaters that score). Both are tried when they differ, and the better one wins.
        const seen = new Set<string>();
        for (const othersFirst of [true, false]) {
          try {
            const response = this.random.cardToPlay(option, player, card, 0, othersFirst);
            const key = JSON.stringify(response);
            if (!seen.has(key)) {
              seen.add(key);
              responses.push(response);
            }
          } catch (e) {
            if (!(e instanceof InputError)) {
              throw e;
            }
          }
        }
      });
      return responses;
    }
    if (option instanceof OrOptions) {
      const responses: Array<InputResponse> = [];
      option.options.forEach((inner, index) => {
        if (inner instanceof UndoActionOption) {
          return;
        }
        for (const sub of this.subTrials(inner, player)) {
          responses.push({type: 'or', index, response: sub});
        }
      });
      return responses;
    }
    // A list of amounts (Crises' trade-ins): try giving up one kind of asset at a time, as much as is useful, and let
    // the value of each outcome decide. Random amounts would mostly waste assets.
    if (option instanceof AndOptions && !(option instanceof GainResources) && option.options.length > 0 && option.options.every((o) => o instanceof SelectAmount)) {
      const amounts = option.options as Array<SelectAmount>;
      return amounts.map((chosen) => ({
        type: 'and',
        responses: amounts.map((a) => ({type: 'amount', amount: a === chosen ? a.max : a.min})),
      }) as InputResponse);
    }
    const trade = this.tradeParts(option);
    if (trade !== undefined) {
      // A trade: the cheapest way to pay (to this bot), then every colony, so the valuation picks the colony.
      const pay = this.cheapestTradePayment(trade.payment, player);
      return trade.colonies.colonies.map((colony) => ({type: 'and', responses: [pay, {type: 'colony', colonyName: colony.name}]} as InputResponse));
    }
    if (option instanceof SelectOption) {
      // Passing is the baseline, and ending the turn early gives up an action.
      if (option.title === PASS || option.title === 'End Turn') {
        return [];
      }
      return [{type: 'option'}];
    }
    if (option instanceof SelectCard) {
      // Selling patents gains a card's worth of M€ at best.
      if (option.cards.length === 0 || titleOf(option).toLowerCase().includes('sell')) {
        return [];
      }
      const responses: Array<InputResponse> = [];
      option.cards.forEach((card, i) => {
        if (option.config.enabled?.[i] !== false) {
          responses.push({type: 'card', cards: [card.name]});
        }
      });
      return responses;
    }
    if (option instanceof SelectSpace && option.spaces.length > 0) {
      // A tile straight from the menu (a greenery from plants): the best space, not a random one.
      return [{type: 'space', spaceId: this.bestSpace(option.spaces, player).id}];
    }
    try {
      return [this.random.decide(option, player, 0)];
    } catch (e) {
      if (e instanceof InputError) {
        return [];
      }
      throw e;
    }
  }

  /**
   * Takes `response` on a copy of the game and plays out the rest of that action. Returns the value of what's left and
   * the answers given, or undefined when the engine would not take it.
   */
  private tryOut(saved: string, player: IPlayer, response: InputResponse, left: number, menuTitles: ReadonlyArray<string> = []): Outcome | undefined {
    this.nested++;
    try {
      return this.tryOutNested(saved, player, response, left, menuTitles);
    } finally {
      this.nested--;
    }
  }

  private tryOutNested(saved: string, player: IPlayer, response: InputResponse, left: number, menuTitles: ReadonlyArray<string>): Outcome | undefined {
    return Simulation.run(() => {
      let copy;
      try {
        copy = Game.deserialize(JSON.parse(saved));
      } catch (e) {
        return undefined;
      }
      const me = copy.getPlayerById(player.id);
      const trail: Array<Step> = [];
      try {
        me.process(HeuristicBot.matchMenu(response, menuTitles, me.getWaitingFor()));
        for (let n = 0; n < MAX_SIMULATED_ANSWERS; n++) {
          const waiting = me.getWaitingFor();
          // Done when the action is over: the turn passed, the phase moved on, or the next action menu is up.
          if (waiting === undefined || copy.phase !== Phase.ACTION || isActionMenu(waiting)) {
            break;
          }
          if (waiting.optional === true) {
            break;
          }
          const step = this.answerAndProcess(waiting, me);
          if (step === undefined) {
            return undefined;
          }
          trail.push(step);
        }
      } catch (e) {
        // The engine refused this option on the copy (or it broke on it). Either way, don't take it.
        if (process.env.BOT_DEBUG) {
          console.log(`  [${player.name} g${copy.generation}] trial failed: ${e instanceof Error ? e.message : String(e)} ${JSON.stringify(response).slice(0, 80)}`);
        }
        return undefined;
      }
      return {value: this.values.relativeValue(copy, me, left), trail};
    });
  }

  /** Answers a question on a copy, trying other ways when the engine refuses an answer. Undefined if every way fails. */
  private answerAndProcess(input: PlayerInput, player: IPlayer): Step | undefined {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const response = attempt === 0 ? this.answer(input, player, 0) : this.random.decide(input, player, attempt);
        player.process(response);
        return {signature: signatureOf(input), response};
      } catch (e) {
        if (!(e instanceof Error) || player.getWaitingFor() === undefined) {
          return undefined;
        }
      }
    }
    return undefined;
  }

  // -------------------------------------------------------------------------------------------------------------------
  // Smaller questions
  // -------------------------------------------------------------------------------------------------------------------

  private answer(input: PlayerInput, player: IPlayer, attempt: number): InputResponse {
    if (input instanceof SelectInitialCards) {
      return this.initialCards(input, player, attempt);
    }
    const trade = this.tradeParts(input);
    if (trade !== undefined) {
      // A trade asked inside another action: the cheapest payment and the colony whose trade is worth most now.
      const shares = this.metalShares(player);
      const best = [...trade.colonies.colonies].sort((a, b) => ColonyValue.tradeValue(b, 8, shares) - ColonyValue.tradeValue(a, 8, shares))[0];
      return {type: 'and', responses: [this.cheapestTradePayment(trade.payment, player), {type: 'colony', colonyName: best.name}]};
    }
    if (input instanceof AndOptions) {
      return this.random.decide(input, player, attempt);
    }
    if (input instanceof SelectColony && input.colonies.length > 0) {
      return {type: 'colony', colonyName: this.bestColony(input, player).name};
    }
    if (input instanceof OrOptions && titleOf(input).startsWith('Choose a party to put into play')) {
      return this.draftParty(input, player);
    }
    if (input instanceof SelectSpace) {
      return {type: 'space', spaceId: this.bestSpace(input.spaces, player).id};
    }
    if (input instanceof SelectPayment) {
      const payment = autoPayment(player, input.amount, input.paymentOptions, input.reserveUnits, this.rng, attempt, true);
      if (payment !== undefined) {
        return {type: 'payment', payment};
      }
    }
    if (input instanceof SelectCardToPlay) {
      const candidates = input.cards.filter((_, i) => input.config?.enabled?.[i] !== false);
      if (candidates.length > 0) {
        // Cheapest first: the likeliest to be affordable and the least to give up.
        const card = [...candidates].sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
        return this.random.cardToPlay(input, player, card, attempt, true);
      }
    }
    if (input instanceof SelectCard && input.config.max > 0) {
      const chosen = this.chooseCards(input, player);
      if (chosen !== undefined) {
        return {type: 'card', cards: chosen as Array<CardName>};
      }
    }
    return this.random.decide(input, player, attempt);
  }

  /** Where a tile goes: the area bonus and adjacent oceans are worth M€, and a tile likes to be near its owner's. */
  /** The two halves of a colony trade (Colonies.tradeWithColony): how to pay, and which colony. */
  private tradeParts(input: PlayerInput): {payment: OrOptions, colonies: SelectColony} | undefined {
    if (!(input instanceof AndOptions) || input.options.length !== 2) {
      return undefined;
    }
    const [payment, colonies] = input.options;
    return payment instanceof OrOptions && colonies instanceof SelectColony && colonies.colonies.length > 0 ? {payment, colonies} : undefined;
  }

  /**
   * The trade fee this bot gives up least by paying: energy is usually the cheapest (it's worth little in stock), then
   * titanium, then M€. Cards' own ways to trade (Titan Floating Launch-Pad's floaters...) cost a card resource, valued
   * like energy.
   */
  private cheapestTradePayment(payment: OrOptions, player: IPlayer): InputResponse {
    const stock = StateValue.stockFactor(this.values.generationsLeft(player.game));
    const cost = (title: string) => {
      const n = Number(title.match(/\d+/)?.[0] ?? 3);
      if (title.includes('energy')) {
        return n * StateValue.WEIGHTS.energy;
      }
      if (title.includes('titanium')) {
        return n * StateValue.WEIGHTS.titanium * stock;
      }
      if (title.includes('M€')) {
        return n * stock;
      }
      return n * StateValue.WEIGHTS.energy;
    };
    let best = 0;
    payment.options.forEach((option, i) => {
      if (cost(titleOf(option)) < cost(titleOf(payment.options[best]))) {
        best = i;
      }
    });
    return {type: 'or', index: best, response: {type: 'option'}};
  }

  /** How much of their steel and titanium `player` can still spend (see StateValue.metalShare). */
  private metalShares(player: IPlayer): ColonyValue.MetalShares {
    const left = StateValue.generationsLeft(player.game);
    return {steel: StateValue.metalShare(player, 'steel', left), titanium: StateValue.metalShare(player, 'titanium', left)};
  }

  /** Where to put a colony, or which colony to trade with, when it can't be tried out on a copy of the game. */
  private bestColony(input: SelectColony, player: IPlayer): IColony {
    const title = titleOf(input).toLowerCase();
    if (title.includes('trade')) {
      const shares = this.metalShares(player);
      return [...input.colonies].sort((a, b) => ColonyValue.tradeValue(b, 8, shares) - ColonyValue.tradeValue(a, 8, shares))[0];
    }
    const left = this.values.generationsLeft(player.game);
    const score = (c: IColony) => ColonyValue.buildValue(c, player, left, StateValue.WEIGHTS.colonyTradesPerGeneration);
    return [...input.colonies].sort((a, b) => score(b) - score(a))[0];
  }

  private bestSpace(spaces: ReadonlyArray<Space>, player: IPlayer): Space {
    const board = player.game.board;
    let best = spaces[0];
    let bestScore = -Infinity;
    for (const space of spaces) {
      let score = space.bonus.reduce((sum, bonus) => sum + this.bonusValue(bonus), 0);
      let adjacent: ReadonlyArray<Space> = [];
      try {
        adjacent = board.getAdjacentSpaces(space);
      } catch {
        // The space isn't on the main board (the Moon, Venus). Score it by its bonus alone.
      }
      for (const neighbor of adjacent) {
        if (neighbor.tile === undefined) {
          continue;
        }
        if (board.getOceanSpaces().some((o) => o.id === neighbor.id)) {
          score += 2;
        }
        if (neighbor.player === player) {
          score += 0.4;
        }
      }
      score += this.rng.next() * 0.1;
      if (score > bestScore) {
        best = space;
        bestScore = score;
      }
    }
    return best;
  }

  private bonusValue(bonus: SpaceBonus): number {
    switch (bonus) {
    case SpaceBonus.TITANIUM: return 3;
    case SpaceBonus.STEEL: return 2;
    case SpaceBonus.PLANT: return 1.5;
    case SpaceBonus.DRAW_CARD: return 3.4;
    case SpaceBonus.HEAT: return 1;
    case SpaceBonus.OCEAN: return 6;
    case SpaceBonus.MEGACREDITS: return 1;
    case SpaceBonus.ENERGY: return 1;
    default: return 1.5;
    }
  }

  /**
   * The opening preludes. A double prelude makes its owner give up another prelude, so a pair with one in it is worth
   * the pair less the prelude given up: the weakest of the others, never Merger or Delta Project.
   */
  private pickPreludes(cards: ReadonlyArray<ICard>, config: SelectCard<ICard>['config'] | undefined, player: IPlayer,
    base: string | undefined, key: string): {cards: Array<ICard>, value: number} {
    if (config === undefined) {
      return {cards: [], value: 0};
    }
    const priced = cards.map((c) => ({c, net: this.netPrice(c, player, base, key)})).sort((a, b) => b.net - a.net);
    const count = Math.max(config.min, Math.min(config.max, priced.length));
    const plain = priced.slice(0, count);
    const sum = (list: ReadonlyArray<{net: number}>) => list.reduce((total, p) => total + p.net, 0);
    if (!plain.some((p) => DOUBLE_PRELUDES.has(p.c.name))) {
      return {cards: plain.map((p) => p.c), value: sum(plain)};
    }
    const worth = (set: ReadonlyArray<{c: ICard, net: number}>) => {
      const doubles = set.filter((p) => DOUBLE_PRELUDES.has(p.c.name));
      if (doubles.length === 0) {
        return sum(set);
      }
      const giveable = set.filter((p) => !DOUBLE_PRELUDES.has(p.c.name) && !KEEP_PRELUDES.has(p.c.name)).map((p) => p.net);
      // With Merger also in hand, Merger is played first and the double prelude gives up the other.
      let lost = 0;
      if (giveable.length > 0) {
        lost = Math.min(...giveable);
      } else if (doubles.length > 1) {
        lost = Math.min(...doubles.map((p) => p.net));
      } else {
        // Only Merger or Delta Project beside it: they're played first, so the double prelude comes last and is
        // replaced by the top of the prelude deck.
        lost = doubles[0].net;
      }
      return sum(set) - lost;
    };
    // Try every set of `count` among the best 8: few enough to be quick.
    const pool = priced.slice(0, 8);
    let best = plain;
    let bestValue = worth(plain);
    const choose = (start: number, chosen: Array<{c: ICard, net: number}>) => {
      if (chosen.length === count) {
        const value = worth(chosen);
        if (value > bestValue) {
          best = [...chosen];
          bestValue = value;
        }
        return;
      }
      for (let i = start; i < pool.length; i++) {
        chosen.push(pool[i]);
        choose(i + 1, chosen);
        chosen.pop();
      }
    };
    if (count <= 3) {
      choose(0, []);
    }
    return {cards: best.map((p) => p.c), value: bestValue};
  }

  /** Cards to choose, for the kinds of choice where a rule beats a coin flip. Undefined leaves it to the random bot. */
  private chooseCards(input: SelectCard<ICard>, player: IPlayer): Array<string> | undefined {
    const title = titleOf(input).toLowerCase();
    const enabled = input.cards.filter((_, i) => input.config.enabled?.[i] !== false) as Array<ICard>;
    if (enabled.length === 0) {
      return undefined;
    }
    const pricing = this.style.priceCards && this.nested === 0;
    const preludeChoice = this.doublePreludeChoice(title, enabled, player, pricing);
    if (preludeChoice !== undefined) {
      return preludeChoice;
    }
    const isDraft = input.config.min >= 1 && input.config.max >= 1 && title.includes('pass the rest');
    if (pricing) {
      if (input.config.max >= 1 && enabled.every((c) => c.type === CardType.CORPORATION) && !title.includes('discard')) {
        // Merger, swaps: try each corporation.
        const best = this.bestCorporation(enabled as Array<ICorporationCard>, player);
        if (best !== undefined) {
          return [best.name];
        }
      }
      if (title.includes('to buy')) {
        return this.cardsToBuy(input, enabled, player);
      }
      if (isDraft) {
        const ranked = this.rankForDraft(enabled, player);
        return ranked.slice(0, Math.max(1, input.config.min)).map((c) => c.name);
      }
      if (input.config.min === input.config.max && !title.includes('discard') &&
        enabled.every((c) => c.type === CardType.PRELUDE || c.type === CardType.CEO)) {
        // A prelude or CEO to play (New Partner and the like): the best ones.
        const ranked = this.rankByPrice(enabled, player);
        return ranked.slice(0, input.config.min).map((c) => c.name);
      }
    }
    const ranked = [...enabled].sort((a, b) => this.cardScore(b) - this.cardScore(a));
    if (title.includes('to buy')) {
      const left = this.values.generationsLeft(player.game);
      const affordable = Math.floor(Math.max(0, player.megaCredits - 8) / 3);
      // Don't buy past what there's money and time to play: a card still in hand at the end was a wasted 3 M€.
      const room = Math.floor(StateValue.playableCards(player, left) - player.cardsInHand.length);
      const count = Math.max(input.config.min, Math.min(input.config.max, affordable, left > 3 ? 4 : 1, Math.max(0, room)));
      return ranked.slice(0, count).map((c) => c.name);
    }
    if (isDraft || (input.config.min === 1 && input.config.max === 1 && title.includes('pass'))) {
      // Drafting: keep the best card.
      return [ranked[0].name];
    }
    return undefined;
  }

  /**
   * Double preludes (they count as two) make the player give up another prelude. The bot gives up its weakest one and
   * never Merger or Delta Project, and plays Merger and Delta Project before a double prelude, which would otherwise
   * take one of them (it discards the only other prelude left without asking).
   */
  private doublePreludeChoice(title: string, enabled: ReadonlyArray<ICard>, player: IPlayer, pricing: boolean): Array<string> | undefined {
    const rank = (cards: ReadonlyArray<ICard>) => pricing ?
      this.rankByPrice(cards, player) :
      [...cards].sort((a, b) => this.cardScore(b) - this.cardScore(a));
    if (title.includes('prelude you give up')) {
      const giveable = enabled.filter((c) => !KEEP_PRELUDES.has(c.name));
      const ranked = rank(giveable.length > 0 ? giveable : enabled);
      return [ranked[ranked.length - 1].name];
    }
    if (title.includes('prelude card to play') && enabled.some((c) => DOUBLE_PRELUDES.has(c.name))) {
      const keepers = enabled.filter((c) => KEEP_PRELUDES.has(c.name));
      if (keepers.length > 0) {
        return [rank(keepers)[0].name];
      }
      if (pricing) {
        // A double prelude played now costs the weakest other prelude still in hand: play it only if it beats the
        // best single prelude by more than that.
        const prices = new Map(enabled.map((c) => [c, this.netPrice(c, player)]));
        const net = (c: ICard) => prices.get(c) ?? 0;
        let best: ICard | undefined;
        let bestValue = -Infinity;
        for (const card of enabled) {
          let value = net(card);
          if (DOUBLE_PRELUDES.has(card.name)) {
            const others = enabled.filter((c) => c !== card).map(net);
            value -= others.length > 0 ? Math.min(...others) : 0;
          }
          if (value > bestValue) {
            best = card;
            bestValue = value;
          }
        }
        return best !== undefined ? [best.name] : undefined;
      }
    }
    return undefined;
  }

  /** A card's price for `player`, with the style's misjudgement. */
  private netPrice(card: ICard, player: IPlayer, base?: string, baseKey?: string): number {
    const price = this.pricer.price(player.game, player, card, base, baseKey);
    return price.net + (this.rng.next() * 2 - 1) * this.style.noise;
  }

  private rankByPrice(cards: ReadonlyArray<ICard>, player: IPlayer): Array<ICard> {
    const prices = new Map(cards.map((c) => [c, this.netPrice(c, player)]));
    return [...cards].sort((a, b) => (prices.get(b) ?? 0) - (prices.get(a) ?? 0));
  }

  /**
   * Draft order: what a card is worth to the bot, plus a share of what it's worth to the others, who would get it
   * otherwise. With one opponent that share matters most; with four, each one matters a quarter as much.
   */
  private rankForDraft(cards: ReadonlyArray<ICard>, player: IPlayer): Array<ICard> {
    if (cards.length === 1) {
      return [...cards];
    }
    const others = player.game.players.filter((p) => p !== player);
    const weight = others.length > 0 ? this.style.denial * 0.8 / others.length : 0;
    const score = new Map<ICard, number>();
    for (const card of cards) {
      let value = this.netPrice(card, player);
      if (weight > 0) {
        for (const other of others) {
          value += weight * Math.max(0, this.pricer.price(player.game, other, card).net);
        }
      }
      score.set(card, value);
    }
    return [...cards].sort((a, b) => (score.get(b) ?? 0) - (score.get(a) ?? 0));
  }

  /**
   * Research: buy the cards that are worth more than the 3 M€ to buy them, best first, as many as there's money for
   * (keeping some to play them) and time to play.
   */
  private cardsToBuy(input: SelectCard<ICard>, cards: ReadonlyArray<ICard>, player: IPlayer): Array<string> {
    const left = this.values.generationsLeft(player.game);
    const buyCost = CARD_BUY_COST * moneyRate(player, CARD_BUY_COST, left);
    const priced = cards.map((card) => ({card, net: this.netPrice(card, player)}))
      .filter((c) => c.net > buyCost)
      .sort((a, b) => b.net - a.net);
    const affordable = Math.floor(Math.max(0, player.megaCredits - 4) / CARD_BUY_COST);
    const room = Math.max(0, Math.floor(StateValue.playableCards(player, left) - player.cardsInHand.length));
    const count = Math.max(input.config.min, Math.min(input.config.max, priced.length, affordable, room));
    const chosen = priced.slice(0, count).map((c) => c.card.name);
    // When the prompt insists on more (a minimum), top up with the next best.
    for (const card of this.rankByPrice(cards, player)) {
      if (chosen.length >= count) {
        break;
      }
      if (!chosen.includes(card.name)) {
        chosen.push(card.name);
      }
    }
    return chosen;
  }

  /** The corporation worth most to `player`, tried on a copy. */
  private bestCorporation(corps: ReadonlyArray<ICorporationCard>, player: IPlayer): ICorporationCard | undefined {
    let best: ICorporationCard | undefined;
    let bestValue = -Infinity;
    for (const corp of corps) {
      const tried = this.pricer.withCorporation(player.game, player, corp);
      const value = (tried?.value ?? corp.startingMegaCredits) + (this.rng.next() * 2 - 1) * this.style.noise;
      if (value > bestValue) {
        bestValue = value;
        best = corp;
      }
    }
    return best;
  }

  /** Giga Turmoil's party draft: the party whose bonuses pay the bot most, against what they pay the others. */
  private draftParty(input: OrOptions, player: IPlayer): InputResponse {
    const turmoil = player.game.turmoil;
    const others = player.game.players.filter((p) => p !== player);
    let best = 0;
    let bestScore = -Infinity;
    input.options.forEach((option, i) => {
      let score = this.rng.next() * 0.1;
      try {
        const party = turmoil?.getPartyByName(titleOf(option) as PartyName);
        for (const bonus of party?.bonuses ?? []) {
          score += bonus.getScore(player);
          for (const other of others) {
            score -= 0.8 / Math.max(1, others.length) * bonus.getScore(other);
          }
        }
      } catch (e) {
        // A party the bot can't score: leave it at about zero.
      }
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    });
    return {type: 'or', index: best, response: {type: 'option'}};
  }

  /** How good a card looks from its face alone. Only used to rank cards to keep or buy. */
  private cardScore(card: ICard): number {
    const cost = card.cost ?? 0;
    let score = -Math.abs(cost - 14) * 0.15;
    if (card.type === CardType.ACTIVE) {
      score += 1;
    }
    if (card.victoryPoints !== undefined) {
      score += 1.5;
    }
    return score + this.rng.next() * 1.5;
  }

  private initialCards(input: SelectInitialCards, player: IPlayer, attempt: number): InputResponse {
    if (this.style.priceCards && this.nested === 0) {
      const priced = this.pricedOpening(input, player, attempt);
      if (priced !== undefined) {
        return priced;
      }
    }
    const responses = input.options.map((option) => {
      if (option instanceof SelectCard) {
        const title = titleOf(option);
        if (option.cards.length > 0 && option.config.min === 1 && option.config.max === 1 && option.cards.every((c) => c.type === CardType.CORPORATION)) {
          // The corporation with the most M€ to start.
          const corp = [...option.cards as ReadonlyArray<ICorporationCard>].sort((a, b) => b.startingMegaCredits - a.startingMegaCredits)[0];
          return {type: 'card', cards: [corp.name]} as InputResponse;
        }
        if (option.config.min === 0 && !title.toLowerCase().includes('prelude') && !title.toLowerCase().includes('ceo')) {
          const ranked = [...option.cards as ReadonlyArray<ICard>].sort((a, b) => this.cardScore(b) - this.cardScore(a));
          return {type: 'card', cards: ranked.slice(0, Math.min(option.config.max, 4)).map((c) => c.name)} as InputResponse;
        }
      }
      return this.random.decide(option, player, attempt);
    });
    return {type: 'initialCards', responses};
  }

  /**
   * The opening choice, priced: each corporation is tried on a copy, and with it in play the preludes, CEOs and project
   * cards on offer are priced (so a corporation's effects count through the cards that suit it). The corporation with
   * the best total wins, with its best preludes and CEO and the project cards worth more than 3 M€ each.
   */
  private pricedOpening(input: SelectInitialCards, player: IPlayer, attempt: number): InputResponse | undefined {
    const groups = input.options.map((option) => {
      if (!(option instanceof SelectCard) || option.cards.length === 0) {
        return 'other' as const;
      }
      const cards = option.cards as ReadonlyArray<ICard>;
      if (cards.every((c) => c.type === CardType.CORPORATION)) {
        return 'corporation' as const;
      }
      if (cards.every((c) => c.type === CardType.PRELUDE)) {
        return 'prelude' as const;
      }
      if (cards.every((c) => c.type === CardType.CEO)) {
        return 'ceo' as const;
      }
      return option.config.min === 0 ? 'project' as const : 'other' as const;
    });
    const cardsOf = (kind: string) => {
      const i = groups.indexOf(kind as typeof groups[number]);
      return i < 0 ? [] : (input.options[i] as SelectCard<ICard>).cards as ReadonlyArray<ICard>;
    };
    const configOf = (kind: string) => {
      const i = groups.indexOf(kind as typeof groups[number]);
      return i < 0 ? undefined : (input.options[i] as SelectCard<ICard>).config;
    };
    const corps = cardsOf('corporation') as ReadonlyArray<ICorporationCard>;
    const game = player.game;
    const left = this.values.generationsLeft(game);

    type Plan = {score: number, corp?: ICorporationCard, preludes: Array<ICard>, ceos: Array<ICard>, projects: Array<ICard>};
    let best: Plan | undefined;
    for (const corp of corps.length > 0 ? corps : [undefined]) {
      let base: string | undefined;
      let value = 0;
      let money = player.megaCredits;
      if (corp !== undefined) {
        const tried = this.pricer.withCorporation(game, player, corp);
        if (tried === undefined) {
          continue;
        }
        base = tried.base;
        value = tried.value;
        money = corp.startingMegaCredits;
      }
      const key = corp?.name ?? '';
      const pick = (kind: string) => {
        const config = configOf(kind);
        if (config === undefined) {
          return {cards: [] as Array<ICard>, value: 0};
        }
        const priced = cardsOf(kind).map((c) => ({c, net: this.netPrice(c, player, base, key)})).sort((a, b) => b.net - a.net);
        const chosen = priced.slice(0, Math.max(config.min, Math.min(config.max, priced.length)));
        return {cards: chosen.map((p) => p.c), value: chosen.reduce((sum, p) => sum + p.net, 0)};
      };
      const preludes = this.pickPreludes(cardsOf('prelude'), configOf('prelude'), player, base, key);
      const ceos = pick('ceo');
      const projectConfig = configOf('project');
      const projects: Array<ICard> = [];
      let projectValue = 0;
      if (projectConfig !== undefined) {
        const buyCost = CARD_BUY_COST;
        const priced = cardsOf('project').map((c) => ({c, net: this.netPrice(c, player, base, key)}))
          .filter((p) => p.net > buyCost)
          .sort((a, b) => b.net - a.net);
        const affordable = Math.floor(Math.max(0, money - 6) / CARD_BUY_COST);
        const room = Math.max(2, Math.floor(StateValue.playableCards(player, left)));
        for (const p of priced.slice(0, Math.min(projectConfig.max, affordable, room))) {
          projects.push(p.c);
          projectValue += p.net - buyCost;
        }
      }
      const score = value + preludes.value + ceos.value + projectValue;
      if (best === undefined || score > best.score) {
        best = {score, corp, preludes: preludes.cards, ceos: ceos.cards, projects};
      }
    }
    if (best === undefined) {
      return undefined;
    }
    const plan = best;
    const responses = input.options.map((option, i): InputResponse => {
      switch (groups[i]) {
      case 'corporation': return {type: 'card', cards: plan.corp !== undefined ? [plan.corp.name] : []};
      case 'prelude': return {type: 'card', cards: plan.preludes.map((c) => c.name)};
      case 'ceo': return {type: 'card', cards: plan.ceos.map((c) => c.name)};
      case 'project': return {type: 'card', cards: plan.projects.map((c) => c.name)};
      default: return this.random.decide(option, player, attempt);
      }
    });
    return {type: 'initialCards', responses};
  }
}
