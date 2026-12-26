import {IGame} from '../../IGame';
import {IPlayer} from '../../IPlayer';
import {PlayerId} from '../../../common/Types';
import {Phase} from '../../../common/Phase';
import {Tag} from '../../../common/cards/Tag';
import {CardName} from '../../../common/cards/CardName';
import {CITY_TILES, GREENERY_TILES, OCEAN_TILES} from '../../../common/TileType';
import {
  CRISES, CRISES_PER_GAME, CRISIS_BASE_COST, CRISIS_PILE_SIZE, CrisisModel, CrisisName, CrisisParameter, CrisisTile,
  CrisisTradeIn, crisisDefinition, describeCrisisBans, CRISIS_TILE_LABELS as TILE_LABELS,
} from '../../../common/turmoil/Crises';
import {Tile} from '../../Tile';
import {ICard} from '../../cards/ICard';
import {PlayerInput} from '../../PlayerInput';
import {OrOptions} from '../../inputs/OrOptions';
import {SelectOption} from '../../inputs/SelectOption';
import {SelectAmount} from '../../inputs/SelectAmount';
import {AndOptions} from '../../inputs/AndOptions';
import {SelectCard} from '../../inputs/SelectCard';
import {SelectPaymentDeferred} from '../../deferredActions/SelectPaymentDeferred';
import {message} from '../../logs/MessageBuilder';
import {Resource} from '../../../common/Resource';
import {Message} from '../../../common/logs/Message';
import {InputError} from '../../inputs/InputError';
import {ResourcesAsMoney} from '@/server/cards/epic/ResourcesAsMoney';

/** A crisis in play. Each entry of `playerCubes` is one player cube. */
export type ActiveCrisis = {
  name: CrisisName,
  playerCubes: Array<PlayerId>,
  silverCubes: number,
};

export type SerializedCrises = {
  /** Crises still hidden in the global event deck, revealed once `draws` reaches `revealAt`. */
  pending: Array<{name: CrisisName, revealAt: number}>,
  /** How many global events have been drawn so far. */
  draws: number,
  active: Array<ActiveCrisis>,
  resolved: Array<CrisisName>,
  /** Players who fought a crisis during their current turn. */
  foughtThisTurn: Array<PlayerId>,
};

/** One asset a player is giving up, with how many. */
type TradeIn = {tradeIn: CrisisTradeIn, card?: ICard, amount: number};


/**
 * Crises (fan mini-expansion, Turmoil add-on). See src/common/turmoil/Crises.ts for the cards.
 *
 * Setup: three random crises go into three piles of four global events, one per pile, at a random place, and the piles go
 * on top of the deck. Here that is kept as the number of global event draws before each crisis comes up, so the
 * global event deck itself is unchanged.
 *
 * Reveal: a crisis that comes up instead of a global event goes face up next to the board and its bans apply at once
 * (the next generation). Another global event is drawn in its place.
 *
 * Fighting: once per turn, as an action, pay 5 M€ + generation + player cubes on the crisis, place a cube, gain 1 TR.
 * Trade-ins printed on the card give M€ that only pay for that cube; any excess is lost.
 *
 * At the start of each Turmoil phase, every active crisis gets a silver cube. When a crisis holds as many cubes as there
 * are players it is resolved and leaves play.
 */
export class Crises {
  public pending: Array<{name: CrisisName, revealAt: number}> = [];
  public draws = 0;
  public active: Array<ActiveCrisis> = [];
  public resolved: Array<CrisisName> = [];
  public foughtThisTurn = new Set<PlayerId>();

  /** The crises that can join this game: Moonquakes needs The Moon, Venus Lightning Storm needs Venus Next. */
  public static eligible(game: IGame): Array<CrisisName> {
    const o = game.gameOptions;
    return CRISES.filter((c) => {
      if (c.requires === 'moon' && !o.expansions.moon) {
        return false;
      }
      if (c.requires === 'venus' && !o.expansions.venus) {
        return false;
      }
      return true;
    }).map((c) => c.name);
  }

  public static newInstance(game: IGame): Crises {
    const crises = new Crises();
    const names = Crises.eligible(game);
    // Pick three at random.
    for (let i = names.length - 1; i > 0; i--) {
      const j = game.rng.nextInt(i + 1);
      [names[i], names[j]] = [names[j], names[i]];
    }
    const chosen = names.slice(0, CRISES_PER_GAME);
    chosen.forEach((name, pile) => {
      // A pile holds four global events and the crisis: the crisis is in one of five places.
      const place = game.rng.nextInt(CRISIS_PILE_SIZE + 1);
      crises.pending.push({name, revealAt: pile * CRISIS_PILE_SIZE + place});
    });
    return crises;
  }

  public static of(game: IGame): Crises | undefined {
    return game.turmoil?.crises;
  }

  /** The active crises' cards. */
  private static activeDefinitions(game: IGame) {
    return (Crises.of(game)?.active ?? []).map((c) => crisisDefinition(c.name));
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Deck
  // ---------------------------------------------------------------------------------------------------------------

  /** Called right before a global event is drawn: reveals any crisis that comes up first. */
  public beforeGlobalEventDraw(game: IGame): void {
    while (this.pending.length > 0 && this.pending[0].revealAt <= this.draws) {
      const next = this.pending.shift();
      if (next !== undefined) {
        this.reveal(game, next.name);
      }
    }
  }

  /** Called once a global event has been drawn. */
  public afterGlobalEventDraw(): void {
    this.draws++;
  }

  private reveal(game: IGame, name: CrisisName): void {
    this.active.push({name, playerCubes: [], silverCubes: 0});
    game.log('Crisis! ${0} is now in play', (b) => b.string(name));
    game.log('${0}: ${1}', (b) => b.string(name).rawString(Crises.describeBans(name)));
  }

  /** A short text of what a crisis bans, for the log. */
  public static describeBans(name: CrisisName): string {
    return describeCrisisBans(name);
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Turmoil phase
  // ---------------------------------------------------------------------------------------------------------------

  /** Start of the Turmoil phase: a silver cube on every active crisis. */
  public onTurmoilPhase(game: IGame): void {
    for (const crisis of [...this.active]) {
      crisis.silverCubes++;
      game.log('A silver cube was added to ${0}', (b) => b.string(crisis.name));
      this.checkResolved(game, crisis);
    }
    this.foughtThisTurn.clear();
  }

  private checkResolved(game: IGame, crisis: ActiveCrisis): void {
    if (crisis.playerCubes.length + crisis.silverCubes >= game.players.length) {
      this.active = this.active.filter((c) => c !== crisis);
      this.resolved.push(crisis.name);
      game.log('${0} is resolved and leaves play', (b) => b.string(crisis.name));
    }
  }

  /** A player starts a turn: they may fight a crisis again. */
  public static onStartTurn(player: IPlayer): void {
    Crises.of(player.game)?.foughtThisTurn.delete(player.id);
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Bans
  // ---------------------------------------------------------------------------------------------------------------

  /** The first active crisis that bans `tag`, if any. */
  public static banningTag(game: IGame, tag: Tag): CrisisName | undefined {
    return Crises.activeDefinitions(game).find((d) => d.bans.tags?.includes(tag))?.name;
  }

  public static bansTile(game: IGame, tile: CrisisTile): boolean {
    return Crises.banningTile(game, tile) !== undefined;
  }

  public static banningTile(game: IGame, tile: CrisisTile): CrisisName | undefined {
    return Crises.activeDefinitions(game).find((d) => d.bans.tiles?.includes(tile))?.name;
  }

  public static bansParameter(game: IGame, parameter: CrisisParameter): boolean {
    return Crises.activeDefinitions(game).some((d) => d.bans.parameters?.includes(parameter));
  }

  /** True when a crisis stops drawing project cards now (anywhere but the research phase). */
  public static bansCardDraw(game: IGame): boolean {
    if (game.phase === Phase.RESEARCH || game.phase === Phase.DRAFTING || game.phase === Phase.INITIALDRAFTING) {
      return false;
    }
    return Crises.activeDefinitions(game).some((d) => d.bans.cardDraw === true);
  }

  /** The crisis that stops `card` being played, if any: a banned tag, or a banned tag requirement. */
  public static blockingCard(game: IGame, card: {tags: ReadonlyArray<Tag>, requirements?: ReadonlyArray<{tag?: Tag}>}): CrisisName | undefined {
    for (const d of Crises.activeDefinitions(game)) {
      if (d.bans.tags?.some((tag) => card.tags.includes(tag))) {
        return d.name;
      }
      if (d.bans.requirementTags?.some((tag) => (card.requirements ?? []).some((r) => r.tag === tag))) {
        return d.name;
      }
    }
    return undefined;
  }

  public static cannotPlay(player: IPlayer, card: ICard): boolean {
    return Crises.blockingCard(player.game, card) !== undefined;
  }

  /** The kind of crisis tile `tile` is on Mars, if any. Oceans that cover an ocean (Ocean City and the like) are not new oceans. */
  public static marsTileKinds(tile: Tile): Array<CrisisTile> {
    const kinds: Array<CrisisTile> = [];
    if (CITY_TILES.has(tile.tileType)) {
      kinds.push('city');
    }
    if (GREENERY_TILES.has(tile.tileType)) {
      kinds.push('greenery');
    }
    if (OCEAN_TILES.has(tile.tileType) && (tile.covers === undefined || !OCEAN_TILES.has(tile.covers.tileType))) {
      kinds.push('ocean');
    }
    return kinds;
  }

  /**
   * Returns true, and logs why, when a crisis stops a tile of one of these kinds being placed. Callers skip the
   * placement: the card or project still happens, only the tile is lost.
   */
  public static skipTile(player: IPlayer, kinds: ReadonlyArray<CrisisTile>): boolean {
    for (const kind of kinds) {
      const crisis = Crises.banningTile(player.game, kind);
      if (crisis !== undefined) {
        player.game.log('${0} prevents ${1} from placing ${2}', (b) => b.string(crisis).player(player).rawString(TILE_LABELS[kind]));
        return true;
      }
    }
    return false;
  }

  /** Logs a skipped global parameter step. */
  public static skipParameter(player: IPlayer, parameter: CrisisParameter): boolean {
    const crisis = Crises.activeDefinitions(player.game).find((d) => d.bans.parameters?.includes(parameter));
    if (crisis === undefined) {
      return false;
    }
    player.game.log('${0} stops the ${1} rising', (b) => b.string(crisis.name).rawString(parameter));
    return true;
  }

  /** Logs skipped card draws. */
  public static skipCardDraw(player: IPlayer): boolean {
    if (!Crises.bansCardDraw(player.game)) {
      return false;
    }
    const crisis = Crises.activeDefinitions(player.game).find((d) => d.bans.cardDraw === true);
    player.game.log('${0} stops ${1} drawing cards', (b) => b.string(crisis?.name ?? '').player(player));
    return true;
  }

  /**
   * Standard projects (and conversions) that would do nothing under a crisis are not offered, so nobody pays for a
   * banned tile or a parameter that cannot rise.
   */
  public static blocksStandardProject(player: IPlayer, name: CardName): boolean {
    const game = player.game;
    switch (name) {
    case CardName.CITY_STANDARD_PROJECT:
      return Crises.bansTile(game, 'city');
    case CardName.GREENERY_STANDARD_PROJECT:
      return Crises.bansTile(game, 'greenery');
    case CardName.AQUIFER_STANDARD_PROJECT:
      return Crises.bansTile(game, 'ocean');
    case CardName.ASTEROID_STANDARD_PROJECT:
      return Crises.bansParameter(game, 'temperature');
    case CardName.BUILD_COLONY_STANDARD_PROJECT:
      return Crises.bansTile(game, 'colony');
    case CardName.MOON_HABITAT_STANDARD_PROJECT:
    case CardName.MOON_MINE_STANDARD_PROJECT:
    case CardName.MOON_ROAD_STANDARD_PROJECT:
      return Crises.bansTile(game, 'moon');
    case CardName.FLOATING_ARRAY_STANDARD_PROJECT:
    case CardName.GAS_MINE_STANDARD_PROJECT:
    case CardName.CLOUD_CITY_STANDARD_PROJECT:
      return Crises.bansTile(game, 'venus');
    default:
      return false;
    }
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Fighting a crisis
  // ---------------------------------------------------------------------------------------------------------------

  public static cost(game: IGame, crisis: ActiveCrisis): number {
    return CRISIS_BASE_COST + game.generation + crisis.playerCubes.length;
  }

  /** What `player` could give up for this crisis, one entry per asset (one per card for card resources). */
  private static available(player: IPlayer, crisis: ActiveCrisis): Array<{tradeIn: CrisisTradeIn, card?: ICard, max: number}> {
    const result: Array<{tradeIn: CrisisTradeIn, card?: ICard, max: number}> = [];
    for (const tradeIn of crisisDefinition(crisis.name).tradeIns) {
      switch (tradeIn.kind) {
      case 'resource':
        result.push({tradeIn, max: player.stock.get(tradeIn.resource)});
        break;
      case 'production':
        result.push({tradeIn, max: Math.max(0, player.production.get(tradeIn.resource))});
        break;
      case 'tag':
        result.push({tradeIn, max: player.tags.count(tradeIn.tag, 'raw')});
        break;
      case 'handCard':
        result.push({tradeIn, max: player.cardsInHand.length});
        break;
      case 'cardResource':
        for (const card of player.getCardsWithResources(tradeIn.resource)) {
          result.push({tradeIn, card, max: card.resourceCount});
        }
        break;
      }
    }
    return result.filter((a) => a.max > 0);
  }

  /** The most M€ a player can raise for a cube from trade-ins, capped at the cube's cost. */
  private static maxCredit(player: IPlayer, crisis: ActiveCrisis): number {
    const cost = Crises.cost(player.game, crisis);
    let total = 0;
    for (const a of Crises.available(player, crisis)) {
      total += a.max * a.tradeIn.value;
    }
    return Math.min(cost, total);
  }

  private static canFight(player: IPlayer, crisis: ActiveCrisis): boolean {
    return Crises.maxCredit(player, crisis) + player.spendableMegacredits() >= Crises.cost(player.game, crisis);
  }

  /** The "Fight a crisis" entry of the action menu, or undefined when the player can't fight one now. */
  public static fightAction(player: IPlayer): PlayerInput | undefined {
    const game = player.game;
    const crises = Crises.of(game);
    if (crises === undefined || crises.active.length === 0 || game.phase !== Phase.ACTION) {
      return undefined;
    }
    if (crises.foughtThisTurn.has(player.id)) {
      return undefined;
    }
    const fightable = crises.active.filter((c) => Crises.canFight(player, c));
    if (fightable.length === 0) {
      return undefined;
    }
    if (fightable.length === 1) {
      return Crises.fightInput(player, fightable[0], message('Fight a crisis: ${0} (${1} M€, +1 TR)', (b) => b.string(fightable[0].name).number(Crises.cost(game, fightable[0]))));
    }
    const or = new OrOptions(...fightable.map((c) => Crises.fightInput(player, c, message('${0} (${1} M€, +1 TR)', (b) => b.string(c.name).number(Crises.cost(game, c))))));
    or.title = 'Fight a crisis';
    return or;
  }

  private static fightInput(player: IPlayer, crisis: ActiveCrisis, title: string | Message): PlayerInput {
    const cost = Crises.cost(player.game, crisis);
    const choices: Array<PlayerInput> = [];
    if (player.spendableMegacredits() >= cost) {
      choices.push(new SelectOption(message('Pay ${0} M€', (b) => b.number(cost)), 'Pay').andThen(() => {
        Crises.payAndPlaceCube(player, crisis, cost);
        return undefined;
      }));
    }
    const available = Crises.available(player, crisis);
    if (available.length > 0) {
      choices.push(Crises.tradeInInput(player, crisis, available));
    }
    if (choices.length === 1) {
      choices[0].title = title;
      return choices[0];
    }
    const or = new OrOptions(...choices);
    or.title = title;
    return or;
  }

  private static tradeInLabel(a: {tradeIn: CrisisTradeIn, card?: ICard}): string | Message {
    const t = a.tradeIn;
    switch (t.kind) {
    case 'resource':
      return message('Discard ${0} (${1} M€ each)', (b) => b.rawString(t.resource).number(t.value));
    case 'production':
      return message('Lower ${0} production (${1} M€ each)', (b) => b.rawString(t.resource).number(t.value));
    case 'tag':
      return message('Spend ${0} tags (${1} M€ each)', (b) => b.rawString(t.tag).number(t.value));
    case 'handCard':
      return message('Discard cards from hand (${0} M€ each)', (b) => b.number(t.value));
    case 'cardResource':
      return message('Remove ${0} from ${1} (${2} M€ each)', (b) => b.rawString(t.resource.toLowerCase()).card(a.card as ICard).number(t.value));
    }
  }

  private static tradeInInput(player: IPlayer, crisis: ActiveCrisis, available: Array<{tradeIn: CrisisTradeIn, card?: ICard, max: number}>): PlayerInput {
    const cost = Crises.cost(player.game, crisis);
    const chosen: Array<TradeIn> = available.map((a) => ({tradeIn: a.tradeIn, card: a.card, amount: 0}));
    const amounts = available.map((a, i) => {
      // More than the cube costs is never useful.
      const max = Math.min(a.max, Math.ceil(cost / a.tradeIn.value));
      return new SelectAmount(Crises.tradeInLabel(a), 'Save', 0, max).andThen((amount) => {
        chosen[i].amount = amount;
        return undefined;
      });
    });
    const and = new AndOptions(...amounts).andThen(() => {
      const credit = chosen.reduce((total, t) => total + t.amount * t.tradeIn.value, 0);
      const remaining = Math.max(0, cost - credit);
      // Heat and energy given up can't also pay (Helion and the like).
      const givenUp = (resource: Resource) => chosen.filter((t) => t.tradeIn.kind === 'resource' && t.tradeIn.resource === resource).reduce((s, t) => s + t.amount, 0);
      let spendable = player.spendableMegacredits();
      if (player.canUseHeatAsMegaCredits) {
        spendable -= givenUp(Resource.HEAT);
      }
      if (player.canUseEnergyAsMegaCredits) {
        spendable -= givenUp(Resource.ENERGY) * player.energyValue;
      }
      // So do resources that Epic corporations use as M€ (Le Martian, Arboralists, ARC, ELM, TRON).
      spendable -= givenUp(Resource.PLANTS) * ResourcesAsMoney.plantValue(player);
      for (const t of chosen) {
        if (t.card !== undefined) {
          spendable -= t.amount * ResourcesAsMoney.cardResourceValue(player, t.card);
        }
      }
      if (remaining > spendable) {
        throw new InputError(`That raises ${credit} M€; the cube costs ${cost} M€ and you can't pay the remaining ${remaining} M€`);
      }
      if (credit === 0) {
        throw new InputError('Choose at least one asset, or pay with M€ instead');
      }
      const handCards = chosen.find((t) => t.tradeIn.kind === 'handCard' && t.amount > 0);
      const finish = () => {
        Crises.applyTradeIns(player, crisis, chosen);
        Crises.payAndPlaceCube(player, crisis, remaining);
        if (credit > cost) {
          player.game.log('${0} lost ${1} M€ of trade-in value over the cost', (b) => b.player(player).number(credit - cost));
        }
        return undefined;
      };
      if (handCards !== undefined) {
        return new SelectCard(message('Select ${0} card(s) to discard', (b) => b.number(handCards.amount)), 'Discard', player.cardsInHand, {min: handCards.amount, max: handCards.amount})
          .andThen((cards) => {
            for (const card of cards) {
              player.discardCardFromHand(card, {log: true});
            }
            return finish();
          });
      }
      return finish();
    });
    and.title = message('Use assets (M€ only for this cube), then pay the rest of ${0} M€', (b) => b.number(cost));
    return and;
  }

  private static applyTradeIns(player: IPlayer, crisis: ActiveCrisis, chosen: ReadonlyArray<TradeIn>): void {
    for (const t of chosen) {
      if (t.amount === 0) {
        continue;
      }
      const tradeIn = t.tradeIn;
      switch (tradeIn.kind) {
      case 'resource':
        player.stock.add(tradeIn.resource, -t.amount, {log: true});
        break;
      case 'production':
        player.production.add(tradeIn.resource, -t.amount, {log: true});
        break;
      case 'tag':
        player.tags.spend(tradeIn.tag, t.amount);
        player.game.log('${0} spent ${1} ${2} tag(s) on ${3}', (b) => b.player(player).number(t.amount).rawString(tradeIn.tag).string(crisis.name));
        break;
      case 'cardResource':
        if (t.card !== undefined) {
          player.removeResourceFrom(t.card, t.amount, {log: true});
        }
        break;
      case 'handCard':
        // Discarded when the cards were chosen.
        break;
      }
    }
  }

  private static payAndPlaceCube(player: IPlayer, crisis: ActiveCrisis, amount: number): void {
    const place = () => {
      const crises = Crises.of(player.game);
      if (crises === undefined || !crises.active.includes(crisis)) {
        return;
      }
      crisis.playerCubes.push(player.id);
      crises.foughtThisTurn.add(player.id);
      player.game.log('${0} placed a cube on ${1}', (b) => b.player(player).string(crisis.name));
      player.increaseTerraformRating(1, {log: true});
      crises.checkResolved(player.game, crisis);
    };
    if (amount > 0) {
      player.game.defer(new SelectPaymentDeferred(player, amount, {title: message('Select how to pay ${0} M€ for a cube on ${1}', (b) => b.number(amount).string(crisis.name))}))
        .andThen(place);
    } else {
      place();
    }
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Model and serialization
  // ---------------------------------------------------------------------------------------------------------------

  public static models(game: IGame): Array<CrisisModel> | undefined {
    const crises = Crises.of(game);
    if (crises === undefined) {
      return undefined;
    }
    return crises.active.map((c) => ({
      name: c.name,
      playerCubes: c.playerCubes.map((id) => game.players.find((p) => p.id === id)?.color ?? 'neutral'),
      silverCubes: c.silverCubes,
      needed: game.players.length,
      cost: Crises.cost(game, c),
    }));
  }

  public serialize(): SerializedCrises {
    return {
      pending: this.pending.map((p) => ({...p})),
      draws: this.draws,
      active: this.active.map((c) => ({name: c.name, playerCubes: [...c.playerCubes], silverCubes: c.silverCubes})),
      resolved: [...this.resolved],
      foughtThisTurn: Array.from(this.foughtThisTurn),
    };
  }

  public static deserialize(d: SerializedCrises): Crises {
    const crises = new Crises();
    crises.pending = d.pending.map((p) => ({...p}));
    crises.draws = d.draws;
    crises.active = d.active.map((c) => ({name: c.name, playerCubes: [...c.playerCubes], silverCubes: c.silverCubes}));
    crises.resolved = [...d.resolved];
    crises.foughtThisTurn = new Set(d.foughtThisTurn);
    return crises;
  }
}
