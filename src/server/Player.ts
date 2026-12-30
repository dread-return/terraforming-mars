import {SelectAmount} from './inputs/SelectAmount';
import {ExtendedGlobalParameters} from './variants/ExtendedGlobalParameters';
import {antiFraudActive} from './cards/solaris/antiFraud';
import {HighOrbit} from './highOrbit/HighOrbit';
import {Postludes} from './postludes/Postludes';
import * as constants from '../common/constants';
import {convertEnergyToHeat, energyStorageCapacity, onProductionWithEnergyStorage} from './cards/robantilles/EnergyStorage';
import {PlayerId} from '../common/Types';
import {MILESTONE_COST, PRODUCTION_MINIMUMS, REDS_RULING_POLICY_COST} from '../common/constants';
import {cardsFromJSON, ceosFromJSON, corporationCardsFromJSON, newCorporationCard, newPrelude, preludesFromJSON} from './createCard';
import {CardName} from '../common/cards/CardName';
import {CardType} from '../common/cards/CardType';
import {Color} from '../common/Color';
import {ICorporationCard} from './cards/corporation/ICorporationCard';
import {IGame} from './IGame';
import {Game} from './Game';
import {Payment, PaymentOptions, DEFAULT_PAYMENT_VALUES} from '../common/inputs/Payment';
import {SpendableResource, SPENDABLE_RESOURCES, SPENDABLE_CARD_RESOURCES, SpendableCardResource, CARD_FOR_SPENDABLE_RESOURCE} from '../common/inputs/Spendable';
import {IAward} from './awards/IAward';
import {ICard, isIActionCard, IActionCard} from './cards/ICard';
import {IMilestone} from './milestones/IMilestone';
import {BaseMerchant} from '@/server/milestones/BaseMerchant';
import {IProjectCard} from './cards/IProjectCard';
import {OrOptions} from './inputs/OrOptions';
import {PartyHooks} from './turmoil/parties/PartyHooks';
import {GigaHooks} from './turmoil/giga/GigaHooks';
import {PartyName} from '../common/turmoil/PartyName';
import {Phase} from '../common/Phase';
import {PlayerInput} from './PlayerInput';
import {Resource} from '../common/Resource';
import {CardResource} from '../common/CardResource';
import {SelectCard} from './inputs/SelectCard';
import {SellPatentsStandardProject} from './cards/base/standardProjects/SellPatentsStandardProject';
import {SellPostludesStandardProject} from './cards/postludes/SellPostludesStandardProject';
import {SimpleDeferredAction} from './deferredActions/DeferredAction';
import {Priority} from './deferredActions/Priority';
import {SelectPaymentDeferred} from './deferredActions/SelectPaymentDeferred';
import {SelectProjectCardToPlay} from './inputs/SelectProjectCardToPlay';
import {SelectOption} from './inputs/SelectOption';
import {SelectSpace} from './inputs/SelectSpace';
import {SelfReplicatingRobots} from './cards/promo/SelfReplicatingRobots';
import {OrganicWasteRecycling} from './cards/robantilles/OrganicWasteRecycling';
import {SerializedPlayer} from './SerializedPlayer';
import {StormCraftIncorporated} from './cards/colonies/StormCraftIncorporated';
import {Tag} from '../common/cards/Tag';
import {Clock, Timer} from '../common/Timer';
import {TurmoilHandler} from './turmoil/TurmoilHandler';
import {AllOptions, DrawCards, DrawOptions} from './deferredActions/DrawCards';
import {Units} from '../common/Units';
import {MoonExpansion} from './moon/MoonExpansion';
import {Radiation} from './boards/Radiation';
import {Orbit} from './boards/Orbit';
import {ConvertPlants} from './cards/base/standardActions/ConvertPlants';
import {ConvertHeat} from './cards/base/standardActions/ConvertHeat';
import {TwilightFarming} from './cards/base/standardActions/TwilightFarming';
import {trackMissing} from '../common/boards/requirementScale';
import {KELVINISTS_POLICY_3} from './turmoil/parties/Kelvinists';
import {GlobalParameter} from '../common/GlobalParameter';
import {LogHelper} from './LogHelper';
import {UndoActionOption} from './inputs/UndoActionOption';
import {PathfindersExpansion} from './pathfinders/PathfindersExpansion';
import {ColoniesHandler} from './colonies/ColoniesHandler';
import {MonsInsurance} from './cards/promo/MonsInsurance';
import {HeadStart} from './cards/promo/HeadStart';
import {InputResponse} from '../common/inputs/InputResponse';
import {Tags} from './player/Tags';
import {Colonies} from './player/Colonies';
import {Production} from './player/Production';
import {Stock} from './player/Stock';
import {getBehaviorExecutor} from './behavior/BehaviorExecutor';
import {CeoExtension} from './CeoExtension';
import {ICeoCard, isCeoCard} from './cards/ceos/ICeoCard';
import {message} from './logs/MessageBuilder';
import {calculateVictoryPoints} from './game/calculateVictoryPoints';
import {VictoryPointsBreakdown} from '../common/game/VictoryPointsBreakdown';
import {Supercapacitors} from './cards/promo/Supercapacitors';
import {CanAffordOptions, CardAction, ExtraPaymentValues, IPlayer} from './IPlayer';
import {IPreludeCard} from './cards/prelude/IPreludeCard';
import {copyAndClear, inplaceRemove, oneWayDifference, sum, toName} from '../common/utils/utils';
import {generateRandomId} from './utils/server-ids';
import {PreludesExpansion} from './preludes/PreludesExpansion';
import {ChooseCards} from './deferredActions/ChooseCards';
import {UnderworldPlayerData} from '../common/underworld/UnderworldPlayerData';
import {DeltaProjectPlayerModel} from '../common/models/DeltaProjectPlayerModel';
import {IndividualTracksPlayerModel} from '../common/models/IndividualTracksPlayerModel';
import {IndividualTracks} from './individualTracks/IndividualTracks';
import {UnderworldExpansion} from './underworld/UnderworldExpansion';
import {Counter} from './behavior/Counter';
import {TRSource} from '../common/cards/TRSource';
import {IParty} from './turmoil/parties/IParty';
import {newStandardDraft} from './Draft';
import {Message} from '../common/logs/Message';
import {DiscordId} from './server/auth/discord';
import {AlliedParty} from '../common/turmoil/Types';
import {PlayedCards} from './cards/PlayedCards';
import {From} from './logs/From';
import {SelectStandardProjectToPlay} from './inputs/SelectStandardProjectToPlay';
import {Turmoil} from './turmoil/Turmoil';
import {IdesOfMars} from './cards/idesofmars/IdesOfMars';
import {Nuclear} from './cards/nuclear/Nuclear';
import {Eternity} from './cards/eternity/Eternity';
import {Mercury} from './mercury/Mercury';
import {mercuryCanUseSteel} from './mercury/MercuryCards';
import {IActCard, isActCard} from './mercury/ActCard';
import {EpicHooks} from './cards/epic/EpicHooks';
import {ResourcesAsMoney} from './cards/epic/ResourcesAsMoney';
import {FrenchOpen} from './cards/frenchopen/FrenchOpen';
import {BotDifficulty} from '../common/game/NewGameConfig';
import {Crises} from './turmoil/crises/Crises';
import {stringToBoolean} from './database/utils';

const THROW_STATE_ERRORS = stringToBoolean(process.env.THROW_STATE_ERRORS, false);
const DEFAULT_GLOBAL_PARAMETER_STEPS = {
  [GlobalParameter.OCEANS]: 0,
  [GlobalParameter.OXYGEN]: 0,
  [GlobalParameter.TEMPERATURE]: 0,
  [GlobalParameter.VENUS]: 0,
  [GlobalParameter.MOON_HABITAT_RATE]: 0,
  [GlobalParameter.MOON_MINING_RATE]: 0,
  [GlobalParameter.MOON_LOGISTIC_RATE]: 0,
} as const;

export class Player implements IPlayer {
  public readonly id: PlayerId;
  protected waitingFor?: PlayerInput;
  protected waitingForCb?: () => void;
  public game: IGame;
  public tags: Tags;
  public colonies: Colonies;
  public readonly production: Production;
  public readonly stock: Stock;
  public readonly opponents: ReadonlyArray<IPlayer> = [];
  private _alliedParty: AlliedParty | undefined;

  // Used only during set-up
  public pickedCorporationCard?: ICorporationCard;

  // Terraforming Rating
  public terraformRating: number = 20;
  public hasIncreasedTerraformRatingThisGeneration: boolean = false;


  // Resource values
  private titaniumValue: number = 3;
  private steelValue: number = 2;
  // Helion
  private heatAsMegaCreditsFromCards: boolean = false;
  /**
   * Heat may be spent as M€: Helion and similar cards set this, and with the Extended global parameters
   * option everyone may once the temperature is maxed.
   */
  public get canUseHeatAsMegaCredits(): boolean {
    return this.heatAsMegaCreditsFromCards || (this.game !== undefined && ExtendedGlobalParameters.heatAsMegacredits(this.game));
  }
  public set canUseHeatAsMegaCredits(value: boolean) {
    this.heatAsMegaCreditsFromCards = value;
  }
  // Martian Lumber Corp
  public canUsePlantsAsMegacredits: boolean = false;
  // Luna Trade Federation
  public canUseTitaniumAsMegacredits: boolean = false;

  // This generation / this round
  public actionsTakenThisRound: number = 0;
  /** High Orbit: set by a free action (ore conversion) so it doesn't count as one of the turn's actions. Not saved. */
  public freeActionTaken: boolean = false;
  public actionsThisGeneration: Set<CardName> = new Set();
  public lastCardPlayed: CardName | undefined;
  public pendingInitialActions: Array<ICorporationCard> = [];

  // Cards
  public dealtCorporationCards: Array<ICorporationCard> = [];
  public dealtPreludeCards: Array<IPreludeCard> = [];
  public dealtCeoCards: Array<ICeoCard> = [];
  public dealtProjectCards: Array<IProjectCard> = [];
  public cardsInHand: Array<IProjectCard> = [];
  public preludeCardsInHand: Array<IPreludeCard> = [];
  public actCardsInHand: Array<IActCard> = [];
  public ceoCardsInHand: Set<ICeoCard> = new Set();
  public playedCards: PlayedCards = new PlayedCards();
  public draftedCards: Array<IProjectCard> = [];
  public draftHand: Array<IProjectCard> = [];
  public cardCost: number = constants.CARD_COST;
  public needsToDraft?: boolean;

  public timer: Timer = Timer.newInstance();
  public autopass = false;

  // Turmoil
  public turmoilPolicyActionUsed: boolean = false;
  public politicalAgendasActionUsedCount: number = 0;

  public oceanBonus: number = constants.OCEAN_BONUS;

  // Custom cards
  // PoliticalAgendas Scientists P41
  public hasTurmoilScienceTagBonus: boolean = false;
  // Ecoline
  public plantsNeededForGreenery: number = 8;
  // Lawsuit
  public removingPlayers: Array<PlayerId> = [];
  // Warmonger
  public warmongerCards: number = 0;
  // For Playwrights and Odyssey.
  // removedFromPlayCards is a bit of a misname: it holds replayed events, so their
  // 'next card' discounts still apply. It is never cleared; stale entries are
  // harmless because those discounts only apply while lastCardPlayed matches.
  public removedFromPlayCards: Array<IProjectCard> = [];
  public preservationProgram = false;
  public trThisGeneration = 0;
  public underworldData: UnderworldPlayerData = UnderworldExpansion.initializePlayer();
  public deltaProjectData?: DeltaProjectPlayerModel;
  public individualTracksData?: IndividualTracksPlayerModel;
  public standardProjectsThisGeneration: Set<CardName> = new Set();
  public projectCardsThisGeneration: Array<CardName> = [];
  public temporaryGlobalParameterRequirementBonus = 0;

  // The number of actions a player can take this round.
  // It's almost always 2, but certain cards can change this value (Mars Maths, Tool with the First Order)
  public availableActionsThisRound = 2;

  public withinDeflectionZone = false;

  // Stats
  public actionsTakenThisGame: number = 0;
  public victoryPointsByGeneration: Array<number> = [];
  public totalDelegatesPlaced: number = 0;
  public globalParameterSteps: Record<GlobalParameter, number> = {...DEFAULT_GLOBAL_PARAMETER_STEPS};

  public user?: DiscordId;
  public inputRequestedAt?: number;
  public requestId?: string;
  public clock: Clock = new Clock();

  public get isMarsBot(): boolean {
    return this === this.game.marsBotPlayer;
  }

  public get megaCredits(): number {
    return this.stock.megacredits;
  }

  public get steel(): number {
    return this.stock.steel;
  }

  public get titanium(): number {
    return this.stock.titanium;
  }

  public get plants(): number {
    return this.stock.plants;
  }

  public get energy(): number {
    return this.stock.energy;
  }
  public get heat(): number {
    return this.stock.heat;
  }

  public get alliedParty(): AlliedParty | undefined {
    return this._alliedParty;
  }

  public set megaCredits(megacredits: number) {
    this.stock.megacredits = megacredits;
  }

  public set steel(steel: number) {
    this.stock.steel = steel;
  }

  public set titanium(titanium: number) {
    this.stock.titanium = titanium;
  }

  public set plants(plants: number) {
    this.stock.plants = plants;
  }

  public set energy(energy: number) {
    this.stock.energy = energy;
  }

  public set heat(heat: number) {
    this.stock.heat = heat;
  }

  public setAlliedParty(p: IParty) {
    this._alliedParty = {
      partyName: p.name,
      agenda: {
        bonusId: p.bonuses[0].id,
        policyId: p.policies[0].id,
      },
    };
    const alliedPolicy = Turmoil.getTurmoil(this.game).getPartyByName(p.name).policies.find((t) => t.id === p.policies[0].id);
    alliedPolicy?.onPolicyStartForPlayer?.(this);
  }

  /** True when a computer plays this seat (see src/server/bots). Bots have no browser: BotDriver answers their inputs. */
  /** Set when the server plays this seat. */
  public botDifficulty: BotDifficulty | undefined = undefined;

  public get isBot(): boolean {
    return this.botDifficulty !== undefined;
  }

  constructor(
    public name: string,
    public color: Color,
    public beginner: boolean,
    public handicap: number = 0,
    id: PlayerId) {
    this.id = id;
    // This seems pretty bad. The game will be set before the Player is actually
    // used, and if that doesn't happen, well, it's a worthy error.
    // The alternative, to make game type Game | undefined, will cause compilation
    // issues throughout the app.
    // Ideally the right thing is to invert how players and games get created.
    // But one thing at a time.
    this.game = undefined as unknown as Game;
    this.tags = new Tags(this);
    this.colonies = new Colonies(this);
    this.production = new Production(this);
    this.stock = new Stock(this);
  }

  public setup(game: IGame) {
    this.game = game;
    (this.opponents as Array<IPlayer>).push(...game.players.filter((p) => p !== this));
  }

  /**
   * @deprecated use |playedCards|.
   */
  public get tableau(): PlayedCards {
    return this.playedCards;
  }

  public getTitaniumValue(): number {
    return this.titaniumValue + GigaHooks.titaniumValueBonus(this);
  }

  public increaseTitaniumValue(): void {
    this.titaniumValue++;
  }

  public decreaseTitaniumValue(): void {
    if (this.titaniumValue > 0) {
      this.titaniumValue--;
    }
  }

  public getSelfReplicatingRobotsTargetCards(): Array<IProjectCard> {
    const result: Array<IProjectCard> = [];
    const selfReplicatingRobots = this.tableau.get(CardName.SELF_REPLICATING_ROBOTS);
    if (selfReplicatingRobots instanceof SelfReplicatingRobots) {
      result.push(...selfReplicatingRobots.targetCards);
    }
    // Organic Waste Recycling (Rob Antilles) hosts cards the same way.
    const organicWasteRecycling = this.tableau.get(CardName.ORGANIC_WASTE_RECYCLING);
    if (organicWasteRecycling instanceof OrganicWasteRecycling) {
      result.push(...organicWasteRecycling.targetCards);
    }
    result.push(...this.tyrellTargetCards());
    return result;
  }

  /** Epic Corporations: cards hosted on Tyrell Corporation, like Self-Replicating Robots. */
  private tyrellTargetCards(): Array<IProjectCard> {
    const tyrell = this.tableau.get(CardName.TYRELL_CORPORATION) as unknown as {targetCards?: Array<IProjectCard>} | undefined;
    return tyrell?.targetCards ?? [];
  }

  public getSteelValue(): number {
    // Radiation Shielding (Nuclear) hook
    return this.steelValue + Nuclear.steelValueBonus(this);
  }

  public increaseSteelValue(): void {
    this.steelValue++;
  }

  public decreaseSteelValue(): void {
    if (this.steelValue > 0) {
      this.steelValue--;
    }
  }

  public increaseTerraformRating(steps: number = 1, opts: {log?: boolean, from?: From} = {}) {
    const inActionPhase = this.game.phase === Phase.ACTION;
    const isFirstTrThisGeneration = this.trThisGeneration === 0;
    if (inActionPhase) {
      this.trThisGeneration += steps;
    }
    if (this.preservationProgram === true && inActionPhase && isFirstTrThisGeneration) {
      steps--;
      this.game.log('${0} for ${1} is blocking 1:i:tr:', (b) => b.cardName(CardName.PRESERVATION_PROGRAM).player(this));
      this.preservationProgram = false;
      if (steps === 0) {
        return;
      }
    }
    const raiseRating = () => {
      this.terraformRating += steps;
      this.hasIncreasedTerraformRatingThisGeneration = true;
      Postludes.onTerraformRatingChanged(this);

      if (opts.log === true) {
        if (opts.from !== undefined) {
          const from = opts.from;
          this.game.log('${0} gained ${1}:i:tr: from ${2}', (b) => b.player(this).number(steps).from(from));
        } else {
          this.game.log('${0} gained ${1}:i:tr:', (b) => b.player(this).number(steps));
        }
      }
      for (const cardOwner of this.game.playersInGenerationOrder) {
        for (const card of cardOwner.tableau) {
          for (let i = 0; i < FrenchOpen.effectMultiplier(cardOwner, card); i++) {
            card.onIncreaseTerraformRatingByAnyPlayer?.(cardOwner, this, steps);
          }
        }
      }
    };

    if (PartyHooks.reds01PolicyInEffect(this)) {
      if (!this.canAfford(REDS_RULING_POLICY_COST * steps)) {
        // Cannot pay Reds, will not increase TR
        return;
      }
      this.game.defer(
        new SelectPaymentDeferred(this, REDS_RULING_POLICY_COST * steps, {title: 'Select how to pay for TR increase'}),
        Priority.COST)
        .andThen(raiseRating);
    } else {
      raiseRating();
    }
  }

  public decreaseTerraformRating(steps: number = 1, opts: {log?: boolean} = {}) {
    // Eternity: Interstella ignores effects that reduce TR.
    if (Eternity.ignoresTrLoss(this)) {
      this.game.log('${0} ignored a TR loss (Interstella)', (b) => b.player(this));
      return;
    }
    this.terraformRating -= steps;
    if (opts.log === true) {
      this.game.log('${0} lost ${1}:i:tr:', (b) => b.player(this).number(steps));
    }
  }

  public setTerraformRating(value: number) {
    return this.terraformRating = value;
  }

  public getVictoryPoints(): VictoryPointsBreakdown {
    return calculateVictoryPoints(this);
  }

  public plantsAreProtected(): boolean {
    return this.withinDeflectionZone || antiFraudActive(this.game) ||
      this.playedCards.has(CardName.PROTECTED_HABITATS) ||
      this.playedCards.has(CardName.ASTEROID_DEFLECTION_SYSTEM) ||
      // Epic Corporations: G-AI-A.
      this.tableau.has(CardName.G_AI_A);
  }

  public alloysAreProtected(): boolean {
    return this.playedCards.has(CardName.LUNAR_SECURITY_STATIONS) ||
      this.playedCards.has(CardName.MARTIAN_ARMED_FORCES);
  }

  public isProtected(resource: Resource) {
    // Solaris: Anti Fraud Investigation stops all resource removal this generation.
    if (antiFraudActive(this.game)) {
      return true;
    }
    switch (resource) {
    case Resource.PLANTS:
      return this.plantsAreProtected();
    case Resource.STEEL:
    case Resource.TITANIUM:
      return this.alloysAreProtected() || Eternity.isProtected(this, resource);
    case Resource.MEGACREDITS:
      return this.playedCards.has(CardName.MARTIAN_ARMED_FORCES) || Eternity.isProtected(this, resource);
    }
    return false;
  }

  public canHaveProductionReduced(resource: Resource, minQuantity: number, attacker: IPlayer) {
    const reducable = this.production[resource] - PRODUCTION_MINIMUMS[resource];
    if (reducable < minQuantity) {
      return false;
    }

    if (resource === Resource.STEEL || resource === Resource.TITANIUM) {
      if (this.alloysAreProtected()) {
        return false;
      }
    }

    if (attacker !== this && this.playedCards.has(CardName.PRIVATE_SECURITY)) {
      return false;
    }
    if (Eternity.productionProtected(this, resource, attacker)) {
      return false;
    }
    return true;
  }

  public maybeBlockAttack(perpetrator: IPlayer, msg: Message | string, cb: (proceed: boolean) => PlayerInput | undefined): void {
    this.defer(
      UnderworldExpansion.maybeBlockAttack(this, perpetrator, msg, cb),
      Priority.MAYBE_BLOCK_ATTACK);
  }

  public attack(perpetrator: IPlayer, resource: Resource, count: number, options?: {log?: boolean, stealing?: boolean}): void {
    if (count === 0) {
      return;
    }
    if (count < 0) {
      throw new Error('Unexpected attack count is less than 0 ' + count);
    }
    const msg = message('Lose ${0} ${1}', (b) => b.number(count).string(resource));
    this.maybeBlockAttack(perpetrator, msg, (proceed) => {
      if (proceed) {
        if (options?.stealing) {
          this.stock.steal(resource, count, perpetrator, {log: options?.log});
        } else {
          this.stock.deduct(resource, count, {log: options?.log, from: {player: perpetrator}});
        }
      }
      return undefined;
    });
  }

  public resolveInsurance() {
    const monsInsuranceOwner = this.game.monsInsuranceOwner;
    if (monsInsuranceOwner !== undefined && monsInsuranceOwner !== this) {
      const monsInsurance = <MonsInsurance>monsInsuranceOwner.tableau.get(CardName.MONS_INSURANCE);
      monsInsurance.payDebt(monsInsuranceOwner, this);
    }
  }

  public resolveInsuranceInSoloGame() {
    const monsInsurance = <MonsInsurance> this.tableau.get(CardName.MONS_INSURANCE);
    monsInsurance?.payDebt(this, undefined);
  }

  public resolveNeutralPlayerAttack(
    title: string | Message,
    options?: {buttonLabel?: string, onAttack?: () => void}): SelectOption | undefined {
    const attack = () => {
      options?.onAttack?.();
      this.resolveInsuranceInSoloGame();
      return undefined;
    };
    if (this.game.monsInsuranceOwner !== this) {
      return attack();
    }
    return new SelectOption(title, options?.buttonLabel).andThen(attack);
  }

  public getColoniesCount() {
    if (!this.game.gameOptions.expansions.colonies) {
      return 0;
    }

    let coloniesCount = 0;

    this.game.colonies.forEach((colony) => {
      coloniesCount += colony.colonies.filter((owner) => owner === this.id).length;
    });

    return coloniesCount;
  }

  /**
   * Return the number of events played by this player.
   *
   * When playing Pharmacy Union, if the card is discarded, then it sits in the event pile.
   * That's why it's included below. The FAQ describes how this applies to things like the
   * Legend Milestone, Media Archives, and NOT Media Group.
   */
  public getPlayedEventsCount(): number {
    let count = this.playedCards.eventCount;
    if (this.tableau.get(CardName.PHARMACY_UNION)?.isDisabled) {
      count++;
    }
    return count;
  }

  public getGlobalParameterRequirementBonus(parameter: GlobalParameter): number {
    let requirementsBonus = this.temporaryGlobalParameterRequirementBonus;
    for (const card of this.tableau) {
      requirementsBonus += card.getGlobalParameterRequirementBonus(this, parameter);
    }

    // PoliticalAgendas Scientists P2 hook
    if (PartyHooks.shouldApplyPolicy(this, PartyName.SCIENTISTS, 'sp02')) {
      requirementsBonus += 2;
    }
    // Giga Turmoil, Scientists policy 2.
    requirementsBonus += GigaHooks.requirementBonus(this);

    requirementsBonus += UnderworldExpansion.getGlobalParameterRequirementBonus(this, parameter);

    return requirementsBonus;
  }

  public onGlobalParameterIncrease(parameter: GlobalParameter, steps: number): void {
    // Tracks this player's contribution to global parameters for end-of-game reporting.
    this.globalParameterSteps[parameter] += steps;
    IndividualTracks.onGlobalParameterIncrease(this, parameter, steps);
    HighOrbit.onGlobalParameterIncrease(this, parameter, steps);
    EpicHooks.onGlobalParameterIncrease(this, parameter, steps);
    // French Open: Green Sun.
    FrenchOpen.onGlobalParameterIncrease(this, steps);
  }

  public removeResourceFrom(card: ICard, count: number = 1, options?: {removingPlayer? : IPlayer, log?: boolean}): void {
    const removingPlayer = options?.removingPlayer;
    if (card.resourceCount) {
      const amountRemoved = Math.min(card.resourceCount, count);
      if (amountRemoved === 0) {
        return;
      }
      card.resourceCount -= amountRemoved;

      if (removingPlayer !== undefined && removingPlayer !== this) {
        this.resolveInsurance();
      }

      if (options?.log ?? true) {
        this.game.log('${0} removed ${1}${2} from ${3}\'s ${4}', (b) =>
          b.player(options?.removingPlayer ?? this)
            .number(amountRemoved)
            .cardResource(card.resourceType)
            .player(this)
            .card(card));
      }

      EpicHooks.onCardResourceRemoved(this, card, removingPlayer, amountRemoved);

      // Lawsuit hook
      if (removingPlayer !== undefined && removingPlayer !== this && this.removingPlayers.includes(removingPlayer.id) === false) {
        this.removingPlayers.push(removingPlayer.id);
      }
      // Vermin hook (1 of 2)
      if (card.name === CardName.VERMIN) {
        this.game.verminInEffect = card.resourceCount >= 10;
      }
    }
  }

  public addResourceTo(card: ICard, options: number | {qty?: number, log: boolean, logZero?: boolean, from?: From} = 1): void {
    let count = typeof(options) === 'number' ? options : (options.qty ?? 1);

    // Bioreactors (Rob Antilles): whenever you add microbes to a card, add one more.
    if (count > 0 && card.resourceType === CardResource.MICROBE && this.tableau.has(CardName.BIOREACTORS)) {
      count++;
    }
    // Genecraft (Epic): the same, once per addition.
    if (count > 0 && card.resourceType === CardResource.MICROBE && this.tableau.has(CardName.GENECRAFT)) {
      count++;
    }

    if (card.resourceCount !== undefined) {
      card.resourceCount += count;
    }

    if (typeof(options) !== 'number' && options.log === true) {
      if (options.logZero === true || count !== 0) {
        LogHelper.logAddResource(this, card, count, options.from);
      }
    }

    if (count > 0) {
      Eternity.onResourceGained(this);
      for (const playedCard of this.tableau) {
        for (let i = 0; i < FrenchOpen.effectMultiplier(this, playedCard); i++) {
          playedCard.onResourceAdded?.(this, card, count);
        }
      }
    }

    // Vermin hook (2 of 2)
    if (card.name === CardName.VERMIN) {
      this.game.verminInEffect = card.resourceCount >= 10;
    }
  }

  public getCardsWithResources(resource?: CardResource): Array<ICard> {
    let result = this.tableau.filter((card) => card.resourceType !== undefined && card.resourceCount && card.resourceCount > 0);

    if (resource !== undefined) {
      result = result.filter((card) => card.resourceType === resource);
    }

    return result;
  }

  public getResourceCards(resource?: CardResource): Array<ICard> {
    let result = this.tableau.filter((card) => card.resourceType !== undefined);

    if (resource !== undefined) {
      // Exotica's goods take any resource, like Martian Express's wares.
      result = result.filter((card) => card.resourceType === resource || card.resourceType === CardResource.WARE || card.resourceType === CardResource.GOODS);
    }

    return result;
  }

  public getResourceCount(resource: CardResource): number {
    return sum(this.getCardsWithResources(resource).map((card) => card.resourceCount));
  }

  public getPlayableActionCards(): Array<ICard & IActionCard> {
    const result: Array<ICard & IActionCard> = [];
    // Giga Turmoil, Bureaucrats policy 1: only so many actions on cards in play.
    const limit = GigaHooks.cardActionLimit(this);
    if (limit !== undefined && this.actionsThisGeneration.size >= limit) {
      return result;
    }
    for (const card of this.tableau) {
      if (isIActionCard(card) && !this.actionsThisGeneration.has(card.name) && !isCeoCard(card)) {
        if (card.canAct(this)) {
          result.push(card);
        }
      }
    }
    return result;
  }

  public runProductionPhase(): void {
    this.actionsThisGeneration.clear();
    this.removingPlayers = [];
    this.standardProjectsThisGeneration.clear();
    this.projectCardsThisGeneration = [];

    this.turmoilPolicyActionUsed = false;
    this.politicalAgendasActionUsedCount = 0;
    if (this.playedCards.has(CardName.SUPERCAPACITORS)) {
      Supercapacitors.onProduction(this);
    } else if (energyStorageCapacity(this) > 0) {
      onProductionWithEnergyStorage(this);
    } else {
      // Epic Corporations: Mega ThermoElectric and MeissnerVolt keep their energy.
      if (!EpicHooks.keepsEnergy(this)) {
        convertEnergyToHeat(this, this.energy);
      }
      this.finishProductionPhase();
    }
  }

  public finishProductionPhase() {
    // Epic Corporations: ECME empties its stock (after energy became heat) before producing.
    EpicHooks.beforeProduction(this);
    // Eternity: Price Manipulation Subsidies turns this generation's other production into 2 M€ each.
    if (Eternity.priceManipulationActive(this.game)) {
      const p = this.production;
      const units = p.steel + p.titanium + p.plants + p.energy + p.heat;
      this.megaCredits += p.megacredits + this.terraformRating + 2 * units;
      this.game.log('${0} gained ${1} M€ instead of their other production (Price Manipulation Subsidies)', (b) => b.player(this).number(2 * units));
      for (const card of this.tableau) {
        card.onProductionPhase?.(this);
      }
      for (const card of this.playedCards) {
        if (isCeoCard(card)) {
          card.opgActionIsActive = false;
        }
      }
      return;
    }
    this.megaCredits += this.production.megacredits + this.terraformRating;
    this.steel += this.production.steel;
    this.titanium += this.production.titanium;
    this.plants += this.production.plants;
    this.energy += this.production.energy;
    this.heat += this.production.heat;
    // Epic Corporations: Syndicat des Travailleurs Martiens.
    EpicHooks.afterProduction(this);

    for (const card of this.tableau) {
      card.onProductionPhase?.(this);
    }

    // Turn off CEO OPG actions that were activated this generation
    for (const card of this.playedCards) {
      if (isCeoCard(card)) {
        card.opgActionIsActive = false;
      }
    }
  }

  /**
   * ../..return {number} the number of available megacredits. Which is just a shorthand for megacredits,
   * plus any units of heat available thanks to Helion (and Stormcraft, by proxy).
   */
  /** Eternity's Powered Steel and Epic's Cold Fusion let their owner use energy as M€. */
  public get canUseEnergyAsMegaCredits(): boolean {
    return this.tableau.has(CardName.POWERED_STEEL) || this.tableau.has(CardName.COLD_FUSION) || GigaHooks.energyValue(this) !== undefined;
  }

  /** How many M€ one energy is worth when paying. */
  public get energyValue(): number {
    return GigaHooks.energyValue(this) ?? DEFAULT_PAYMENT_VALUES.energy;
  }

  public megacreditsPerEnergy(): number | undefined {
    return GigaHooks.megacreditsPerEnergy(this);
  }

  public availableEnergy(reserve: number = 0): number {
    const rate = GigaHooks.megacreditsPerEnergy(this);
    if (rate === undefined) {
      return this.energy;
    }
    return this.energy + Math.floor(Math.max(0, this.megaCredits - reserve) / rate);
  }

  public payEnergy(amount: number, reserve: number = 0): void {
    const rate = GigaHooks.megacreditsPerEnergy(this);
    if (rate === undefined || amount <= 0) {
      this.stock.deduct(Resource.ENERGY, amount);
      return;
    }
    // Pays `withMegacredits` of the energy in M€, the rest in energy, as far as the player still has them.
    const pay = (withMegacredits: number) => {
      const megacredits = Math.min(withMegacredits, Math.floor(this.megaCredits / rate));
      const energy = Math.min(amount - megacredits, this.energy);
      if (energy > 0) {
        this.stock.deduct(Resource.ENERGY, energy);
      }
      if (megacredits > 0) {
        this.stock.deduct(Resource.MEGACREDITS, megacredits * rate);
        this.game.log('${0} paid ${1} M€ in place of ${2} energy', (b) => b.player(this).number(megacredits * rate).number(megacredits));
      }
    };
    const least = Math.max(0, amount - this.energy);
    const most = Math.min(amount, Math.floor(Math.max(0, this.megaCredits - reserve) / rate));
    if (most <= least) {
      pay(least);
      return;
    }
    this.defer(new SelectAmount(
      message('Pay how many of the ${0} energy with M€ (${1} M€ each)?', (b) => b.number(amount).number(rate)),
      'Pay', least, most).andThen((n) => {
      pay(n);
      return undefined;
    }));
  }

  public spendableMegacredits(): number {
    let total = this.megaCredits;
    if (this.canUseHeatAsMegaCredits) {
      total += this.availableHeat();
    }
    if (this.canUseEnergyAsMegaCredits) {
      total += this.energy * this.energyValue;
    }
    if (this.canUseTitaniumAsMegacredits) {
      total += this.titanium * (this.titaniumValue - 1);
    }
    total += ResourcesAsMoney.total(this);
    return total;
  }

  public runResearchPhase(): void {
    // Epic Corporations: General Alliance also draws 2 preludes.
    EpicHooks.onResearchPhaseStart(this);
    if (!this.game.gameOptions.draftVariant || this.game.isSoloMode()) {
      this.draftedCards = newStandardDraft(this.game).draw(this);
    }

    // If there are 4 cards to choose from, choose 4. If there are 5 because of Mars maths or Luna Project Office,
    // choose 4. If there are fewer cards because of an exhausted draw pile, draw whatever is available.
    let selectable = this.draftedCards.length;
    if ((this.playedCards.has(CardName.MARS_MATHS) || this.playedCards.has(CardName.GREAT_FACE_OF_CYDONIA)) && !this.playedCards.has(CardName.LUNA_PROJECT_OFFICE)) {
      selectable = Math.min(selectable, 4);
    }
    // Budget Restrictions (Ides of Mars) hook
    if (this.playedCards.has(CardName.BUDGET_RESTRICTIONS)) {
      selectable = Math.min(selectable, 3);
    }

    const cards = copyAndClear(this.draftedCards);

    // Epic Corporations: Scavenger gets no new cards. Its drafted cards are discarded, and it buys from the discard
    // pile once everyone else has finished buying (Game.playerIsFinishedWithResearchPhase).
    if (this.tableau.has(CardName.SCAVENGER)) {
      // Start a fresh record of this research phase's discards, beginning with its own drafted cards.
      const corp = this.tableau.get(CardName.SCAVENGER);
      if (corp !== undefined) {
        corp.data = {discards: []};
      }
      this.game.projectDeck.discard(...cards);
      EpicHooks.recordScavengerDiscards(this, cards);
      this.game.playerIsFinishedWithResearchPhase(this);
      return;
    }

    const chooseCardsToBuy = () => {
      // TODO(kberg): Using .execute to rely on directly calling setWaitingFor is not great.
      // It's because all players is drafting at the same time. Once again, the server isn't ideal
      // when it comes to handling multiple players at once.
      const action = new ChooseCards(this, cards, {
        paying: true,
        keepMax: selectable,
        // Epic Corporations: Logos Research & Development, Lazarus Laboratories.
        freeCards: EpicHooks.freeResearchCards(this),
        keepOneDiscardFree: EpicHooks.keepsDiscardedResearchCard(this),
        researchPhase: true,
      }).execute();

      // ChooseCards.execute returns an action with an andThen set. That means
      // this has to wrap it around and do clever things.
      // Fortunately it's callback returns void, so this doesn't have to pass
      // something back another PlayerInput.
      const saved = action.cb;
      action.cb = ((response) => {
        saved(response);
        this.game.playerIsFinishedWithResearchPhase(this);
        return undefined;
      });
      return action;
    };

    if (this.game.underworldDraftEnabled &&
      this.underworldData.corruption > 0 &&
      cards.length >= 2 &&
      this.game.projectDeck.size() >= 2) {
      // Player may spend 1 corruption to discard 2 cards and draw 2 cards.
      const options = new OrOptions();
      options.options.push(chooseCardsToBuy());
      options.options.push(new SelectCard('Spend 1 corruption to replace 2 cards', 'Spend Corruption', cards, {min: 2, max: 2}).andThen((discards) => {
        this.game.projectDeck.discard(...discards);
        UnderworldExpansion.loseCorruption(this, 1, {log: true});
        for (const discard of discards) {
          inplaceRemove(cards, discard);
        }
        // Drawing from the top to maintain seeds.
        cards.push(...this.game.projectDeck.drawN(this.game, 2, 'top'));
        this.setWaitingFor(chooseCardsToBuy());

        return undefined;
      }));
      this.setWaitingFor(options);
    } else {
      this.setWaitingFor(chooseCardsToBuy());
    }
  }

  public getCardCost(card: IProjectCard): number {
    let cost = card.cost;
    cost -= this.colonies.cardDiscount;

    for (const playedCard of this.tableau) {
      // French Open: Thieves' Guild doubles the discount of the card it holds.
      cost -= (playedCard.getCardDiscount?.(this, card) ?? 0) * FrenchOpen.effectMultiplier(this, playedCard);
    }

    // Playwrights hook
    this.removedFromPlayCards.forEach((removedFromPlayCard) => {
      if (removedFromPlayCard.getCardDiscount !== undefined) {
        cost -= removedFromPlayCard.getCardDiscount(this, card);
      }
    });

    cost -= TurmoilHandler.getCardDiscount(this, card);

    // Nuclear: penalties from opponents' cards (Water Reservoir Analysis, False Flag Operations).
    cost += Nuclear.cardCostAdjustment(this, card);
    // Eternity: Astral Bog, Exoplanet Builders, Mars Conservationists.
    cost += Eternity.cardCostAdjustment(this, card);
    // Epic Corporations: NOJO, True Mars Foundation.
    cost += EpicHooks.cardCostAdjustment(this, card);

    return Math.max(cost, 0);
  }

  public paymentOptionsForCard(card: IProjectCard): PaymentOptions & ExtraPaymentValues {
    // Epic Corporations: plants (OmniDrone Labs; also Eternity's BamBooBuildings), energy (Milky Skyway) and corporation resources for some cards.
    const omniDronePlants = EpicHooks.plantsValueFor(this, card);
    const milkyEnergy = EpicHooks.energyValueFor(this, card);
    const epic = EpicHooks.epicPayment(this, card);
    const martianLumber = card.tags.includes(Tag.BUILDING) && this.playedCards.has(CardName.MARTIAN_LUMBER_CORP);
    const steel = this.lastCardPlayed === CardName.LAST_RESORT_INGENUITY || card.tags.includes(Tag.BUILDING) || Nuclear.canUseSteel(this, card) || mercuryCanUseSteel(this, card) || EpicHooks.canUseSteel(this, card) || FrenchOpen.canUseSteel(this, card);
    const steelValue = EpicHooks.steelValueForCard(this, card);
    // Epic Corporations (Martian Lumber): plants pay as if they were steel.
    const lumberPlants = steel && this.tableau.has(CardName.MARTIAN_LUMBER) ? steelValue ?? this.getSteelValue() : undefined;
    // Epic Corporations (Le Martian, Arboralists): plants pay for anything.
    const money = ResourcesAsMoney.of(this);
    const moneyPlants = money.plants?.value;
    const plantValues = [martianLumber ? DEFAULT_PAYMENT_VALUES.plants : undefined, omniDronePlants, lumberPlants, moneyPlants].filter((v) => v !== undefined);
    return {
      heat: this.canUseHeatAsMegaCredits,
      energy: this.canUseEnergyAsMegaCredits || milkyEnergy !== undefined,
      steel,
      plants: plantValues.length > 0,
      titanium: this.lastCardPlayed === CardName.LAST_RESORT_INGENUITY || card.tags.includes(Tag.SPACE) || Nuclear.canUseTitanium(this, card) || Eternity.canUseTitanium(this, card) || EpicHooks.canUseTitanium(this, card),
      lunaTradeFederationTitanium: this.canUseTitaniumAsMegacredits,
      seeds: card.tags.includes(Tag.PLANT) || card.name === CardName.GREENERY_STANDARD_PROJECT,
      floaters: card.tags.includes(Tag.VENUS),
      microbes: card.tags.includes(Tag.PLANT),
      lunaArchivesScience: card.tags.includes(Tag.MOON),
      spireScience: card.type === CardType.STANDARD_PROJECT,
      auroraiData: card.type === CardType.STANDARD_PROJECT,
      graphene: card.tags.includes(Tag.CITY) || card.tags.includes(Tag.SPACE) || EpicHooks.canUseGraphene(this, card),
      kuiperAsteroids: card.name === CardName.AQUIFER_STANDARD_PROJECT || card.name === CardName.ASTEROID_STANDARD_PROJECT,
      propellantOre: HighOrbit.canPayWithPropellantOre(card),
      shipyardOre: false,
      hephaestusAsteroids: card.tags.includes(Tag.MARS) || card.tags.includes(Tag.VENUS),
      // Epic Corporations: hooks for card-specific steel and graphene values (none at the moment).
      steelValue,
      grapheneValue: EpicHooks.grapheneValue(this),
      // The best of the plant values that apply. Epic plant payments always send theirs, so the client shows plants
      // for cards without a building tag too.
      plantsValue: omniDronePlants !== undefined || lumberPlants !== undefined || moneyPlants !== undefined ? Math.max(...plantValues) : undefined,
      energyValue: milkyEnergy,
      epicResources: epic !== undefined,
      leMartianAnimals: money.leMartianAnimals !== undefined,
      arcAnimals: money.arcAnimals !== undefined,
      elmInfluence: money.elmInfluence !== undefined,
      tronAdministration: money.tronAdministration !== undefined,
      epicValue: epic?.value,
    };
  }

  public checkPaymentAndPlayCard(selectedCard: IProjectCard, payment: Payment, cardAction: CardAction = 'add') {
    const cardCost = this.getCardCost(selectedCard);

    const reserved = ResourcesAsMoney.reserveUnitsFor(this, selectedCard.name, MoonExpansion.adjustedReserveCosts(this, selectedCard));

    if (!this.canSpend(payment, reserved)) {
      throw new Error('You do not have that many resources to spend');
    }

    if (payment.floaters > 0) {
      if (selectedCard.name === CardName.STRATOSPHERIC_BIRDS && payment.floaters === this.getSpendable('floaters')) {
        const cardsWithFloater = this.getCardsWithResources(CardResource.FLOATER);
        if (cardsWithFloater.length === 1) {
          throw new Error('Cannot spend all floaters to play Stratospheric Birds');
        }
      }
    }

    if (payment.microbes > 0) {
      if (selectedCard.name === CardName.SOIL_ENRICHMENT && payment.microbes === this.getSpendable('microbes')) {
        const cardsWithMicrobe = this.getCardsWithResources(CardResource.MICROBE);
        if (cardsWithMicrobe.length === 1) {
          throw new Error('Cannot spend all microbes to play Soil Enrichment');
        }
      }
    }

    // Animals on Aeron Genomics that this card uses up can't also pay for it (Le Martian).
    const animalsUsed = selectedCard.additionalProjectCosts?.aeronGenomicsResources ?? 0;
    if (payment.leMartianAnimals > 0 && payment.leMartianAnimals + animalsUsed > this.getSpendable('leMartianAnimals')) {
      throw new Error('Cannot spend that many animals: this card needs some of them');
    }

    const totalToPay = this.payingAmount(payment, this.paymentOptionsForCard(selectedCard));

    if (totalToPay < cardCost) {
      throw new Error('Did not spend enough to pay for card');
    }

    const deductCardResources = (amt: number | undefined, cardName: CardName) => {
      if (amt !== undefined && amt > 0) {
        const card = this.playedCards.get(cardName);
        if (card) {
          this.removeResourceFrom(card, amt, {log: true});
        }
      }
    };
    deductCardResources(selectedCard.additionalProjectCosts?.aeronGenomicsResources, CardName.AERON_GENOMICS);
    deductCardResources(selectedCard.additionalProjectCosts?.thinkTankResources, CardName.THINK_TANK);

    return this.playCard(selectedCard, payment, cardAction);
  }

  public resourcesOnCard(name: CardName): number {
    return this.playedCards.get(name)?.resourceCount ?? 0;
  }

  public getSpendable(SpendableResource: SpendableCardResource): number {
    // High Orbit: every copy of Propellant Depot holds ore.
    if (SpendableResource === 'propellantOre') {
      return HighOrbit.propellantOre(this);
    }
    if (SpendableResource === 'shipyardOre') {
      return HighOrbit.shipyardOre(this);
    }
    // Epic Corporations: resources on the paying corporation (Pegasus Group, Xanthum, Microfac...).
    if (SpendableResource === 'epicResources') {
      return EpicHooks.epicPaymentSource(this)?.resourceCount ?? 0;
    }
    if (SpendableResource === 'leMartianAnimals' || SpendableResource === 'arcAnimals' || SpendableResource === 'elmInfluence' || SpendableResource === 'tronAdministration') {
      return ResourcesAsMoney.of(this)[SpendableResource]?.count ?? 0;
    }
    // Epic Corporations: graphene on Carbon Nanosystems (Epic) can pay too.
    if (SpendableResource === 'graphene') {
      return this.resourcesOnCard(CARD_FOR_SPENDABLE_RESOURCE.graphene) + this.resourcesOnCard(CardName.CARBON_NANOSYSTEMS_EPIC);
    }
    return this.resourcesOnCard(CARD_FOR_SPENDABLE_RESOURCE[SpendableResource]);
  }

  public pay(payment: Payment) {
    const standardUnits = Units.of({
      megacredits: payment.megacredits,
      steel: payment.steel,
      titanium: payment.titanium,
      plants: payment.plants,
      energy: payment.energy,
    });

    this.stock.deductUnits(standardUnits);

    if (payment.heat > 0) {
      this.defer(this.spendHeat(payment.heat));
    }

    for (const resource of SPENDABLE_CARD_RESOURCES) {
      const count = payment[resource];
      if (count === 0) {
        continue;
      }
      if (resource === 'propellantOre') {
        HighOrbit.spendPropellantOre(this, count);
        continue;
      }
      if (resource === 'shipyardOre') {
        HighOrbit.spendShipyardOre(this, count);
        continue;
      }
      if (resource === 'leMartianAnimals') {
        ResourcesAsMoney.spendLeMartianAnimals(this, count);
        continue;
      }
      if (resource === 'epicResources') {
        const source = EpicHooks.epicPaymentSource(this);
        if (source === undefined) {
          throw new Error('No corporation resources to spend');
        }
        this.removeResourceFrom(source, count, {log: true});
        continue;
      }
      if (resource === 'graphene' && this.tableau.has(CardName.CARBON_NANOSYSTEMS_EPIC)) {
        // Epic Corporations: take graphene from the Moon card first, then from Carbon Nanosystems (Epic).
        const moon = this.playedCards.get(CARD_FOR_SPENDABLE_RESOURCE.graphene);
        const fromMoon = Math.min(count, moon?.resourceCount ?? 0);
        if (moon !== undefined && fromMoon > 0) {
          this.removeResourceFrom(moon, fromMoon, {log: true});
        }
        const epic = this.tableau.get(CardName.CARBON_NANOSYSTEMS_EPIC);
        if (epic !== undefined && count - fromMoon > 0) {
          this.removeResourceFrom(epic, count - fromMoon, {log: true});
        }
        continue;
      }
      const name = CARD_FOR_SPENDABLE_RESOURCE[resource];
      const card = this.playedCards.get(name);
      if (card === undefined) {
        throw new Error('Card ' + name + ' not found');
      }
      // TODO(kberg): I suggest not logging this. Or do something fuller.
      this.removeResourceFrom(card, count, {log: true});
    }

    if (payment.megacredits > 0 || payment.steel > 0 || payment.titanium > 0) {
      PathfindersExpansion.addToSolBank(this);
    }
  }

  public playCard(selectedCard: IProjectCard, payment?: Payment, cardAction: CardAction = 'add'): void {
    // Eternity: Big Cheats counts the requirements its card ignores.
    Eternity.beforeCardPlayed(this, selectedCard);
    IndividualTracks.beforeCardPlayed(this, selectedCard);
    if (payment !== undefined) {
      this.pay(payment);
      Nuclear.onProjectCardPaid(this, selectedCard, payment);
    }

    const selfReplicatingRobots = this.tableau.get(CardName.SELF_REPLICATING_ROBOTS);
    if (selfReplicatingRobots instanceof SelfReplicatingRobots) {
      if (inplaceRemove(selfReplicatingRobots.targetCards, selectedCard)) {
        selectedCard.resourceCount = 0;
      }
    }
    const organicWasteRecycling = this.tableau.get(CardName.ORGANIC_WASTE_RECYCLING);
    if (organicWasteRecycling instanceof OrganicWasteRecycling) {
      if (inplaceRemove(organicWasteRecycling.targetCards, selectedCard)) {
        selectedCard.resourceCount = 0;
      }
    }
    if (inplaceRemove(this.tyrellTargetCards(), selectedCard)) {
      selectedCard.resourceCount = 0;
    }

    ColoniesHandler.maybeActivateColonies(this.game, selectedCard);

    if (selectedCard.type !== CardType.PROXY) {
      this.lastCardPlayed = selectedCard.name;
      if (!selectedCard.cost) {
        this.game.log('${0} played ${1}', (b) => b.player(this).card(selectedCard));
      } else {
        this.game.log('${0} played ${1} [ ${2} ]',
          (b) => b
            .player(this)
            .card(selectedCard)
            .markdown(Payment.toLogString(payment)));
      }
    }

    // Play the card
    //
    // IMPORTANT: This is the wrong place to take the play card action.
    // It should be played after putting the card into the playedCards array.
    // That makes sense because every card that has an "including this" behavior is
    // actually hacked to +1 things. That's too bad. It means all our code and tests are
    // a little busted.
    //
    // By the way, this "including this" issue does not happen with corporation cards.
    //
    // This issue is evident when playing New Partner, and drawing Double Down.
    // The issue is fixed in Double Down for the time being. But the right fix is to move this block
    // down. As I say, that's going to break a lot of things, many of which are not evident
    // in tests (because they use card.play instead of player.playCard).
    const action = selectedCard.play(this);
    this.defer(action, Priority.DEFAULT);
    Radiation.onCardPlayed(this, selectedCard.name);

    // This could probably include 'nothing' but for now this will work.
    if (cardAction !== 'discard') {
      // Remove card from hand
      const projectCardIndex = this.cardsInHand.findIndex((card) => card.name === selectedCard.name);
      const preludeCardIndex = this.preludeCardsInHand.findIndex((card) => card.name === selectedCard.name);
      if (projectCardIndex !== -1) {
        this.cardsInHand.splice(projectCardIndex, 1);
      } else if (preludeCardIndex !== -1) {
        this.preludeCardsInHand.splice(preludeCardIndex, 1);
      }
    }

    switch (cardAction) {
    case 'add':
      if (selectedCard.name !== CardName.LAW_SUIT && selectedCard.name !== CardName.PRIVATE_INVESTIGATOR) {
        this.playedCards.push(selectedCard);
      }
      break;
    // Card is already played. Discard it.
    case 'discard':
      this.discardPlayedCard(selectedCard);
      break;
    // Do nothing. Good for fake cards and replaying events.
    case 'nothing':
      break;
    // Do nothing, used for Double Down.
    case 'double-down':
      break;
    }

    // See comment above regarding

    // See DeclareCloneTag for why this skips cards with clone tags.
    if (!selectedCard.tags.includes(Tag.CLONE) && selectedCard.choosesTags !== true && cardAction !== 'double-down') {
      this.onCardPlayed(selectedCard);
    }

    return undefined;
  }

  public triggerOnNonCardTagAdded(tag: Tag): void {
    for (const card of this.tableau) {
      card.onNonCardTagAdded?.(this, tag);
    }
  }

  public onCardPlayed(card: ICard) {
    if (card.type === CardType.PROXY) {
      return;
    }

    /* A player responding to their own cards played. */
    for (const effectCard of this.playedCards) {
      // French Open: Thieves' Guild doubles the effect of the card it holds.
      for (let i = 0; i < FrenchOpen.effectMultiplier(this, effectCard); i++) {
        this.defer(effectCard.onCardPlayed?.(this, card));
      }
    }

    TurmoilHandler.applyOnCardPlayedEffect(this, card);

    /* A player responding to any other player's card played. */
    for (const somePlayer of this.game.playersInGenerationOrder) {
      for (const effectCard of somePlayer.playedCards) {
        for (let i = 0; i < FrenchOpen.effectMultiplier(somePlayer, effectCard); i++) {
          const actionFromPlayedCard = effectCard.onCardPlayedByAnyPlayer?.(somePlayer, card, this);
          this.defer(actionFromPlayedCard);
        }
      }
    }

    PathfindersExpansion.onCardPlayed(this, card);
    Mercury.onCardPlayed(this, card);
    Nuclear.onCardPlayed(this, card);
    Eternity.onCardPlayed(this, card);
  }

  private getPlayCeoOPGAction(): PlayerInput | undefined {
    const cards = CeoExtension.getUsableOPGCeoCards(this);
    if (cards.length === 0) {
      return undefined;
    }
    return this.selectCardAction('Use CEO once per game action', cards);
  }

  private selectCardAction(title: string, cards: Array<ICard & IActionCard>): PlayerInput {
    return new SelectCard<ICard & IActionCard>(
      title,
      'Take action',
      cards,
      {selectBlueCardAction: true})
      .andThen(([card]) => {
        this.game.log('${0} used ${1} action', (b) => b.player(this).card(card));
        const action = card.action(this);
        this.defer(action);
        this.actionsThisGeneration.add(card.name);
        EpicHooks.onCardAction(this, card);
        return undefined;
      });
  }

  public playCorporationCard(corporationCard: ICorporationCard): void {
    const additionalCorp = this.playedCards.corporations().length > 0;

    this.playedCards.push(corporationCard);

    // Update starting MC
    this.megaCredits += corporationCard.startingMegaCredits;
    // Update card cost.
    if (corporationCard.cardCost !== undefined) {
      this.cardCost += corporationCard.cardCost - constants.CARD_COST;
    }

    // Luna Trade Federation may pay with its starting titanium, which only arrives when the corp is played.
    // TODO(kberg): Always pay with SelectPaymentDeferred, which pays with M€ when there's no choice,
    // and log "kept N project cards" in its andThen.
    let deferredCardCost = 0;
    if (additionalCorp === false && corporationCard.name !== CardName.BEGINNER_CORPORATION) {
      // Epic Corporations: First Wave keeps its first 4 setup cards for free.
      // Epic Corporations: NOJO's Jovian cards are free.
      const diff = EpicHooks.cardBuyTotal(this, this.cardsInHand, EpicHooks.freeSetupCards(corporationCard));
      if (corporationCard.name === CardName.LUNA_TRADE_FEDERATION) {
        deferredCardCost = diff;
      } else {
        this.stock.deduct(Resource.MEGACREDITS, diff);
      }
      if (diff > 0) {
        PathfindersExpansion.addToSolBank(this);
      }
    }
    this.game.log('${0} played ${1}', (b) => b.player(this).card(corporationCard));
    // Calculating this before playing the corporation card, which might change the player's hand size.
    const numberOfCardInHand = this.cardsInHand.length;
    ColoniesHandler.maybeActivateColonies(this.game, corporationCard);
    this.defer(corporationCard.play(this));
    if (deferredCardCost > 0) {
      this.game.defer(new SelectPaymentDeferred(this, deferredCardCost, {title: 'Select how to pay for your project cards'}));
    }
    if (corporationCard.initialAction !== undefined && corporationCard.initialActionText !== undefined) {
      this.pendingInitialActions.push(corporationCard);
    }
    if (additionalCorp === false) {
      this.game.log('${0} kept ${1} project cards', (b) => b.player(this).number(numberOfCardInHand));
    }

    this.onCardPlayed(corporationCard);

    if (!additionalCorp) {
      this.game.playerIsFinishedWithResearchPhase(this);
    }
  }

  public drawCard(count?: number, options?: DrawOptions): undefined {
    return DrawCards.keepAll(this, count, options).execute();
  }

  public drawCardKeepSome(count: number, options: AllOptions): void {
    this.game.defer(DrawCards.keepSome(this, count, options));
  }

  public discardPlayedCard(card: IProjectCard) {
    const found = this.playedCards.remove(card);
    if (found === false) {
      console.error(`Error: card ${card.name} not in ${this.id}'s hand`);
      return;
    }
    this.game.projectDeck.discard(card);
    card.onDiscard?.(this);
    card.resourceCount = 0;
    this.game.log('${0} discarded ${1}', (b) => b.player(this).card(card));
  }

  public discardCardFromHand(card: IProjectCard, options?: {log?: boolean}) {
    const found = inplaceRemove(this.cardsInHand, card);
    if (found === false) {
      console.error(`Error: card ${card.name} not in ${this.id}'s hand`);
      return;
    }
    this.game.projectDeck.discard(card);
    Eternity.onDiscardFromHand(this);
    if (options?.log === true) {
      this.game.log('${0} discarded ${1}', (b) => b.player(this).card(card), {reservedFor: this});
    }
  }

  public availableHeat(): number {
    const floaters = this.resourcesOnCard(CardName.STORMCRAFT_INCORPORATED);
    return this.heat + (floaters * 2);
  }

  public spendHeat(amount: number, cb: () => (undefined | PlayerInput) = () => undefined) : PlayerInput | undefined {
    const stormcraft = <StormCraftIncorporated> this.tableau.get(CardName.STORMCRAFT_INCORPORATED);
    if (stormcraft?.resourceCount > 0) {
      return stormcraft.spendHeat(this, amount, cb);
    }
    this.stock.deduct(Resource.HEAT, amount);
    return cb();
  }

  /** Epic Corporations: Achievement Unlocked can always claim milestones it hasn't claimed itself. */
  public canClaimAnyMilestone(): boolean {
    return this.tableau.has(CardName.ACHIEVEMENT_UNLOCKED);
  }

  private milestoneTaken(milestone: IMilestone): boolean {
    if (this.canClaimAnyMilestone()) {
      return this.game.claimedMilestones.some((c) => c.milestone.name === milestone.name && c.player?.id === this.id);
    }
    return this.game.milestoneClaimed(milestone);
  }

  public claimableMilestones(): Array<IMilestone> {
    if (this.game.allMilestonesClaimed() && !IndividualTracks.hasExtraClaim(this) && !this.canClaimAnyMilestone()) {
      return [];
    }
    const cost = this.milestoneCost();
    if (cost === 0 || this.canAfford(cost)) {
      return this.game.milestones
        .filter((milestone) => !this.milestoneTaken(milestone) && milestone.canClaim(this));
    }
    return [];
  }

  public claimMilestone(milestone: IMilestone) {
    if (this.milestoneTaken(milestone)) {
      throw new Error(milestone.name + ' is already claimed');
    }

    if (this.playedCards.has(CardName.VANALLEN)) {
      this.game.claimMilestone(this, milestone);
    } else {
      const baseCost = this.milestoneCost();
      const cost = baseCost + ((milestone.name === 'Briber') ? 12 : 0);
      const reserveUnits = (milestone instanceof BaseMerchant) ? milestone.reserveUnits : Units.EMPTY;
      this.game.defer(new SelectPaymentDeferred(this, cost, {title: 'Select how to pay for milestone', reserveUnits: reserveUnits})).andThen(() => {
        this.game.claimMilestone(this, milestone);
      });
    }
  }

  private isStagedProtestsActive() {
    const owner = this.game.getCardPlayerOrUndefined(CardName.STAGED_PROTESTS);
    if (owner === undefined) {
      return false;
    }
    const stagedProtests = owner.tableau.get(CardName.STAGED_PROTESTS);
    return stagedProtests?.generationUsed === this.game.generation;
  }

  public milestoneCost() {
    if (this.playedCards.has(CardName.VANALLEN) || this.playedCards.has(CardName.NIRGAL_ENTERPRISES)) {
      return 0;
    }
    return this.isStagedProtestsActive() ? MILESTONE_COST + 8 : MILESTONE_COST;
  }

  // Public for tests.
  public awardFundingCost() {
    if (this.playedCards.has(CardName.NIRGAL_ENTERPRISES)) {
      return 0;
    }
    const plus8 = this.isStagedProtestsActive() ? 8 : 0;
    return this.game.getAwardFundingCost() + plus8;
  }

  public fundAward(award: IAward): PlayerInput {
    return new SelectOption(award.name, 'Fund - ' + '(' + award.name + ')').andThen(() => {
      this.game.defer(new SelectPaymentDeferred(this, this.awardFundingCost(), {title: 'Select how to pay for award'}));
      this.game.fundAward(this, award);
      return undefined;
    });
  }

  private endTurnOption(): PlayerInput {
    return new SelectOption('End Turn', 'End').andThen(() => {
      this.actionsTakenThisRound = this.availableActionsThisRound; // This allows for variable actions per turn, like Mars Maths
      this.game.log('${0} ended turn', (b) => b.player(this));
      return undefined;
    });
  }

  public pass(): void {
    // Epic Corporations: Bentenmaru loses its M€ when it passes.
    EpicHooks.onPass(this);
    // Eternity: DGT Mars Crew may still play after passing, so passing only ends its turn.
    if (Eternity.keepsPlayingAfterPass(this)) {
      this.actionsTakenThisRound = this.availableActionsThisRound;
      this.game.log('${0} passed, but may still play later this generation (DGT Mars Crew)', (b) => b.player(this));
      return;
    }
    this.game.playerHasPassed(this);
    this.lastCardPlayed = undefined;
    this.autopass = false;
    this.game.log('${0} passed', (b) => b.player(this));
  }

  private passOption(): PlayerInput {
    const option = new SelectOption('Pass for this generation', 'Pass').andThen(() => {
      this.pass();
      return undefined;
    });
    option.warnings = ['pass'];
    return option;
  }

  public takeActionForFinalGreenery(): void {
    // Resolve any deferredAction before placing the next greenery
    // Otherwise if two tiles are placed next to Philares, only the last benefit is triggered
    // if Philares does not accept the first bonus before the second tile is down
    this.game.drainQueue(() => {
      const resolveFinalGreeneryDeferredActions = () => {
        this.game.deferredActions.runAll(() => this.takeActionForFinalGreenery());
      };

      if (this.game.canPlaceGreenery(this)) {
        const action = new OrOptions()
          .setTitle('Place any final greenery from plants')
          .setButtonLabel('Confirm');
        action.options.push(
          new SelectSpace(
            'Select space for greenery tile',
            IdesOfMars.affordableGreenerySpaces(this))
            .andThen((space) => {
              // Insect Pollinators (Ides of Mars) can make some spaces cheaper.
              const plants = IdesOfMars.plantsForGreeneryOn(this, space);
              // Do not raise oxygen or award TR for final greenery placements
              this.game.addGreenery(this, space, false);
              this.stock.deduct(Resource.PLANTS, plants);

              // Resolve Philares deferred actions and maybe place another greenery
              resolveFinalGreeneryDeferredActions();
              return undefined;
            }));
        action.options.push(
          new SelectOption('Don\'t place a greenery').andThen(() => {
            this.game.playerIsDoneWithGame(this);
            return undefined;
          }),
        );
        this.setWaitingForSafely(action);
        return;
      }

      if (this.game.deferredActions.length > 0) {
        resolveFinalGreeneryDeferredActions();
      } else {
        this.game.playerIsDoneWithGame(this);
      }
    });
  }

  private getCandidateCardsToPlay() {
    const candidateCards: Array<IProjectCard> = [...this.cardsInHand];
    // Self Replicating robots check
    const card = this.tableau.get(CardName.SELF_REPLICATING_ROBOTS);
    if (card instanceof SelfReplicatingRobots) {
      candidateCards.push(...card.targetCards);
    }
    const organicWasteRecycling = this.tableau.get(CardName.ORGANIC_WASTE_RECYCLING);
    if (organicWasteRecycling instanceof OrganicWasteRecycling) {
      candidateCards.push(...organicWasteRecycling.targetCards);
    }
    candidateCards.push(...this.tyrellTargetCards());
    return candidateCards;
  }

  public getPlayableCards(): Array<IProjectCard> {
    const candidateCards = this.getCandidateCardsToPlay();
    const playableCards: Array<IProjectCard> = [];
    for (const card of candidateCards) {
      card.clearWarnings();
      card.additionalProjectCosts = undefined;
      if (this.canPlay(card)) {
        playableCards.push(card);
      }
    }
    return playableCards;
  }

  public affordOptionsForCard(card: IProjectCard): CanAffordOptions {
    let trSource: TRSource = {};
    if (card.tr) {
      trSource = card.tr;
    } else {
      const computedTr = card.computeTr?.(this);
      if (computedTr !== undefined) {
        trSource = computedTr;
      } else if (card.behavior !== undefined) {
        trSource = getBehaviorExecutor().toTRSource(card.behavior, new Counter(this, card));
      }
    }

    const pharmacyUnion = this.tableau.get(CardName.PHARMACY_UNION);
    if ((pharmacyUnion?.resourceCount ?? 0) > 0 && this.tags.cardHasTag(card, Tag.SCIENCE)) {
      trSource.tr = (trSource.tr ?? 0) + 1;
    }

    const cost = this.getCardCost(card);
    const paymentOptionsForCard = this.paymentOptionsForCard(card);
    return {
      cost,
      ...paymentOptionsForCard,
      reserveUnits: ResourcesAsMoney.reserveUnitsFor(this, card.name, MoonExpansion.adjustedReserveCosts(this, card)),
      tr: trSource,
    };
  }

  public canPlay(card: IProjectCard): boolean {
    card.additionalProjectCosts = undefined;
    if (EpicHooks.cannotPlay(this, card)) {
      return false;
    }
    // Crises: cards with a banned tag (or a banned tag requirement) can't be played.
    if (Crises.cannotPlay(this, card)) {
      return false;
    }
    const options = this.affordOptionsForCard(card);
    const canAfford = this.canAffordInternal(options);
    if (!canAfford.canAfford) {
      return false;
    }
    const canPlay = card.canPlay(this, options);
    if (canPlay === false) {
      return false;
    }
    if (canAfford.redsCost > 0) {
      card.additionalProjectCosts = card.additionalProjectCosts ?? {};
      card.additionalProjectCosts.redsCost = canAfford.redsCost;
    }
    if (this.playedCards.has(CardName.PHARMACY_UNION) && card.tags.includes(Tag.MICROBE)) {
      const pharmacyUnion = this.tableau.get(CardName.PHARMACY_UNION);
      if (pharmacyUnion?.isDisabled === false) {
        card.addWarning('pharmacyUnion');
      }
    }
    return true;
  }

  /**
   * Returns the most you can spend if the given reserved units are excluded.
   */
  public maxSpendable(reserveUnits: Units = Units.EMPTY): Payment {
    const payment: Payment = {
      ...Payment.EMPTY,
      megacredits: this.megaCredits - reserveUnits.megacredits,
      steel: this.steel - reserveUnits.steel,
      titanium: this.titanium - reserveUnits.titanium,
      plants: this.plants - reserveUnits.plants,
      heat: this.availableHeat() - reserveUnits.heat,
      energy: this.energy - reserveUnits.energy,
    };
    for (const resource of SPENDABLE_CARD_RESOURCES) {
      payment[resource] = this.getSpendable(resource);
    }
    return payment;
  }

  public canSpend(payment: Payment, reserveUnits?: Units): boolean {
    const maxPayable = this.maxSpendable(reserveUnits);

    return SPENDABLE_RESOURCES.every((key) =>
      0 <= payment[key] && payment[key] <= maxPayable[key]);
  }

  /**
   * Returns the value of the supplied payment given the payment options.
   *
   * For example, if the payment is 3M€ and 2 steel, given that steel by default is
   * worth 2M€, this will return 7.
   *
   * ../..param {Payment} payment the resources being paid.
   * ../..param {PaymentOptions} options any configuration defining the accepted form of payment.
   * ../..return {number} a number representing the value of payment in M€.
   */
  public payingAmount(payment: Payment, options?: Partial<PaymentOptions> & ExtraPaymentValues): number {
    const multiplier = {
      ...DEFAULT_PAYMENT_VALUES,
      steel: options?.steelValue ?? this.getSteelValue(),
      graphene: options?.grapheneValue ?? DEFAULT_PAYMENT_VALUES.graphene,
      titanium: this.getTitaniumValue(),
      energy: options?.energyValue ?? this.energyValue,
      plants: options?.plantsValue ?? DEFAULT_PAYMENT_VALUES.plants,
      epicResources: options?.epicValue ?? DEFAULT_PAYMENT_VALUES.epicResources,
    } satisfies Record<SpendableResource, number>;

    const usable: {[key in SpendableResource]: boolean} = {
      megacredits: true,
      steel: options?.steel ?? false,
      titanium: options?.titanium ?? false,
      heat: this.canUseHeatAsMegaCredits,
      energy: this.canUseEnergyAsMegaCredits || (options?.energy === true && options?.energyValue !== undefined),
      plants: options?.plants ?? false,
      microbes: options?.microbes ?? false,
      floaters: options?.floaters ?? false,
      lunaArchivesScience: options?.lunaArchivesScience ?? false,
      spireScience: options?.spireScience ?? false,
      seeds: options?.seeds ?? false,
      auroraiData: options?.auroraiData ?? false,
      graphene: options?.graphene ?? false,
      kuiperAsteroids: options?.kuiperAsteroids ?? false,
      propellantOre: options?.propellantOre ?? false,
      shipyardOre: options?.shipyardOre ?? false,
      hephaestusAsteroids: options?.hephaestusAsteroids ?? false,
      epicResources: options?.epicResources ?? false,
      leMartianAnimals: false,
      arcAnimals: false,
      elmInfluence: false,
      tronAdministration: false,
    };

    // Epic Corporations: resources used as M€ for anything (Le Martian, Arboralists, ARC, ELM, TRON).
    for (const [unit, {value}] of Object.entries(ResourcesAsMoney.of(this)) as Array<[SpendableResource, {value: number}]>) {
      multiplier[unit] = usable[unit] ? Math.max(multiplier[unit], value) : value;
      usable[unit] = true;
    }

    // HOOK: Luna Trade Federation
    if (usable.titanium === false && payment.titanium > 0 && this.canUseTitaniumAsMegacredits) {
      usable.titanium = true;
      multiplier.titanium -= 1;
    }

    let totalToPay = 0;
    for (const key of SPENDABLE_RESOURCES) {
      if (usable[key]) {
        totalToPay += payment[key] * multiplier[key];
      }
    }

    return totalToPay;
  }

  private static CANNOT_AFFORD = {canAfford: false, redsCost: 0} as const;

  /**
   * Returns information about whether a player can afford to spend money with other costs and ways to pay taken into account.
   */
  private canAffordInternal(options: CanAffordOptions): {redsCost: number, canAfford: boolean} {
    const reserveUnits = options.reserveUnits ?? Units.EMPTY;
    if (reserveUnits.heat > 0) {
      // Special-case heat
      const unitsWithoutHeat = {...reserveUnits, heat: 0};
      if (!this.stock.has(unitsWithoutHeat)) {
        return Player.CANNOT_AFFORD;
      }
      if (this.availableHeat() < reserveUnits.heat) {
        return Player.CANNOT_AFFORD;
      }
    } else {
      if (!this.stock.has(reserveUnits)) {
        return Player.CANNOT_AFFORD;
      }
    }

    const maxPayable = this.maxSpendable(reserveUnits);
    const redsCost = TurmoilHandler.computeTerraformRatingBump(this, options.tr) * REDS_RULING_POLICY_COST;
    if (redsCost > 0) {
      const usableForRedsCost = this.payingAmount(maxPayable, {});
      if (usableForRedsCost < redsCost) {
        return Player.CANNOT_AFFORD;
      }
    }

    const usable = this.payingAmount(maxPayable, options);

    const canAfford = options.cost + redsCost <= usable;
    return {canAfford, redsCost};
  }

  /**
   * Returns `true` if the player can afford to pay `options.cost` mc (possibly replaceable with steel, titanium etc.)
   * and additionally pay the reserveUnits (no replaces here)
   */
  public canAfford(o: number | CanAffordOptions): boolean {
    // Short circuit when players have enough MC.
    if (typeof(o) === 'number' && o <= this.stock.megacredits) {
      return true;
    }
    const options: CanAffordOptions = typeof(o) === 'number' ? {cost: o} : {...o};
    return this.canAffordInternal(options).canAfford;
  }

  public getStandardProjectOption(): SelectStandardProjectToPlay {
    return new SelectStandardProjectToPlay(
      this,
      this.game.standardProjects,
      {
        enabled: this.game.standardProjects.map((card) => card.canAct(this)),
        title: 'Standard projects',
        buttonLabel: 'Confirm',
      });
  }

  private headStartIsInEffect() {
    return HeadStart.actionsRemaining(this) > 0;
  }

  /**
   * Set up a player taking their next action.
   *
   * This method indicates the available actions by setting the `waitingFor` attribute of this player.
   */
  public takeAction(): void {
    this.game.drainQueue(() => {
      const game = this.game;
      EpicHooks.onTakeAction(this);

      if (this.actionsTakenThisRound === 0 || game.gameOptions.undoOption) {
        game.save();
      }

      const headStartIsInEffect = this.headStartIsInEffect();
      this.game.inDoubleDown = false;

      if (!headStartIsInEffect) {
        // Prelude cards have to be played first
        if (this.preludeCardsInHand.length > 0) {
          game.phase = Phase.PRELUDES;

          const selectPrelude = PreludesExpansion.selectPreludeToPlay(this, this.preludeCardsInHand);

          this.setWaitingFor(selectPrelude, () => game.drainQueue(() => {
            this.incrementActionsTaken();
            if (this.preludeCardsInHand.length === 0 && !this.headStartIsInEffect()) {
              game.playerIsFinishedTakingActions();
              return;
            }
            this.takeAction();
          }));

          return;
        }

        if (this.ceoCardsInHand.size > 0) {
          // The CEO phase occurs between the Prelude phase and before the Action phase.
          // All CEO cards are played before players take their first normal actions.
          game.phase = Phase.CEOS;

          // start from the end of the list and work backwards, not sure why.
          const playableCeoCards = Array.from(this.ceoCardsInHand).filter((card) => card.canPlay?.(this) === true).reverse();
          for (const ceo of playableCeoCards) {
            this.playCard(ceo);
          }
          // Null out ceoCardsInHand, anything left was unplayable.
          this.ceoCardsInHand.clear();
          this.takeAction(); // back to top
          return;
        } else {
          game.phase = Phase.ACTION;
        }

        // Mercury vs Mars: the Negotiations phase, right before a player's first action of the generation.
        const negotiations = Mercury.negotiations(this);
        if (negotiations !== undefined) {
          this.setWaitingFor(negotiations, () => game.drainQueue(() => this.takeAction()));
          return;
        }

        if (game.hasPassedThisActionPhase(this) || (this.allOtherPlayersHavePassed() === false && this.actionsTakenThisRound >= this.availableActionsThisRound)) {
          this.actionsTakenThisRound = 0;
          // Eternity: Administrative Restructure limits everyone to 1 action per turn this generation.
          this.availableActionsThisRound = Eternity.actionsPerTurn(this.game, this);
          game.resettable = true;
          game.playerIsFinishedTakingActions();
          return;
        }
      }

      // Terraforming Mars FAQ says:
      //   If for any reason you are not able to perform your mandatory first action (e.g. if
      //   all 3 Awards are claimed before starting your turn as Vitor), you can skip this and
      //   proceed with other actions instead.
      // This code just uses "must skip" instead of "can skip".
      const vitor = this.tableau.get(CardName.VITOR);
      if (vitor !== undefined && this.game.allAwardsFunded()) {
        this.pendingInitialActions = this.pendingInitialActions.filter((card) => card !== vitor);
      }

      // Giga Turmoil (Bureaucrats policy 2): something happens at the start of each turn.
      if (this.actionsTakenThisRound === 0 && this.pendingInitialActions.length === 0) {
        GigaHooks.onTurnStart(this);
      }

      if (this.pendingInitialActions.length > 0) {
        const orOptions = new OrOptions();

        this.pendingInitialActions.forEach((corp) => {
          const option = new SelectOption(
            message('Take first action of ${0} corporation', (b) => b.card(corp)),
            corp.initialActionText)
            .andThen(() => {
              game.log('${0} took the first action of ${1} corporation', (b) => b.player(this).card(corp));
              this.defer(corp.initialAction?.(this));
              inplaceRemove(this.pendingInitialActions, corp);
              return undefined;
            });
          orOptions.options.push(option);
        });

        if (!headStartIsInEffect) {
          orOptions.options.push(this.passOption());
        }

        this.setWaitingFor(orOptions, () => game.drainQueue(() => {
          this.timer.rebate(constants.BONUS_SECONDS_PER_ACTION * 1000);
          // All of the corporations' first actions together make one action.
          if (this.pendingInitialActions.length > 0) {
            this.takeAction();
          } else {
            this.finishAction(headStartIsInEffect);
          }
        }));
        return;
      }

      const actions = this.getActions();
      // Head Start's actions are not optional, so one is only lost when there is nothing to do.
      if (headStartIsInEffect && actions.options.length === 0) {
        game.log('${0} had no action to take for Head Start', (b) => b.player(this));
        this.finishHeadStartAction();
        return;
      }

      this.setWaitingFor(actions, () => game.drainQueue(() => this.finishAction(headStartIsInEffect)));
    });
  }

  /** Counts the action the player just took and moves on to their next one. */
  private finishAction(headStartAction: boolean): void {
    // Epic Corporations: Kong.Inc pays 1 plant per action (not blue-card actions).
    EpicHooks.afterAction(this);
    if (headStartAction) {
      this.actionsTakenThisGame++;
      this.finishHeadStartAction();
    } else {
      this.incrementActionsTaken();
      this.takeAction();
    }
  }

  /** Uses up one Head Start action and moves on to the player's next action. */
  private finishHeadStartAction(): void {
    HeadStart.useAction(this);
    // Head Start was the last prelude: hand the turn on rather than falling into the action phase.
    if (this.game.phase === Phase.PRELUDES && !this.headStartIsInEffect() && this.preludeCardsInHand.length === 0) {
      this.game.playerIsFinishedTakingActions();
      return;
    }
    this.takeAction();
  }

  private incrementActionsTaken(): void {
    // High Orbit: ore conversions are free actions.
    if (this.freeActionTaken) {
      this.freeActionTaken = false;
      return;
    }
    this.actionsTakenThisRound++;
    this.actionsTakenThisGame++;
  }

  public /* for testing */ getActions() {
    const headStartInEffect = this.headStartIsInEffect();
    const firstAction = headStartInEffect ? HeadStart.actionsRemaining(this) >= 2 : this.actionsTakenThisRound === 0;
    const action = new OrOptions()
      .setTitle(firstAction ? 'Take your first action' : 'Take your next action')
      .setButtonLabel('Take action');

    const claimableMilestones = this.claimableMilestones();
    if (claimableMilestones.length > 0) {
      const milestoneOption = new OrOptions().setTitle('Claim a milestone');
      milestoneOption.options = claimableMilestones.map(
        (milestone) => new SelectOption(milestone.name, 'Claim - ' + '('+ milestone.name + ')').andThen(() => {
          this.claimMilestone(milestone);
          return undefined;
        }));
      action.options.push(milestoneOption);
    }

    // Convert Plants
    const convertPlants = new ConvertPlants();
    // Epic Corporations: Kong.Inc also pays 1 plant for this action.
    if (convertPlants.canAct(this) && this.plants >= this.plantsNeededForGreenery + EpicHooks.extraPlantsForGreenery(this) && !Crises.bansTile(this.game, 'greenery')) {
      action.options.push(convertPlants.action(this));
    }

    // Convert Heat. Kelvinists kp03 swaps in a 6-heat variant in this slot.
    // Legacy of Mars, Proxima: no temperature track, so heat goes into Twilight farming instead.
    if (Crises.bansParameter(this.game, 'temperature')) {
      // Crises (Global Cooling): the temperature can't rise, so heat can't be converted.
    } else if (trackMissing('temperature', this.game.max)) {
      const twilightFarming = new TwilightFarming();
      if (twilightFarming.canAct(this)) {
        action.options.push(new SelectOption('Spend 4 heat to gain 2 plants (Twilight farming)', 'Farm').andThen(() => {
          return twilightFarming.action(this);
        }));
      }
    } else if (PartyHooks.shouldApplyPolicy(this, PartyName.KELVINISTS, 'kp03')) {
      if (KELVINISTS_POLICY_3.canAct(this)) {
        action.options.push(KELVINISTS_POLICY_3.action(this));
      }
    } else {
      const convertHeat = new ConvertHeat();
      if (convertHeat.canAct(this)) {
        const option = new SelectOption('Convert 8 heat into temperature', 'Convert heat').andThen(() => {
          return convertHeat.action(this);
        });
        if (convertHeat.warnings.size > 0) {
          option.warnings = Array.from(convertHeat.warnings);
          if (convertHeat.warnings.has('maxtemp')) {
            option.eligibleForDefault = false;
          }
        }
        action.options.push(option);
      }
    }

    // Turmoil
    const turmoilInput = TurmoilHandler.partyAction(this);
    if (turmoilInput !== undefined) {
      action.options.push(turmoilInput);
    }

    // Action cards
    const playableActionCards = this.getPlayableActionCards();
    if (playableActionCards.length > 0) {
      action.options.push(this.selectCardAction('Perform an action from a played card', playableActionCards));
    }

    // CEO cards
    const ceoOpgAction = this.getPlayCeoOPGAction();
    if (ceoOpgAction !== undefined) {
      action.options.push(ceoOpgAction);
    }

    // Playable cards
    const playableCards = this.getPlayableCards();
    if (playableCards.length !== 0) {
      const unplayableCards = oneWayDifference(this.getCandidateCardsToPlay(), playableCards);
      const cards = [...playableCards, ...unplayableCards];
      const enabled = [...Array(playableCards.length).fill(true), ...Array(unplayableCards.length).fill(false)];
      action.options.push(new SelectProjectCardToPlay(this, cards, {
        enabled: enabled,
      }));
    }

    // High Orbit: another player's Spacetek action.
    const spacetek = HighOrbit.spacetekOptions(this);
    if (spacetek !== undefined) {
      action.options.push(spacetek);
    }

    // Trade with colonies
    const coloniesTradeAction = this.colonies.coloniesTradeAction();
    if (coloniesTradeAction !== undefined) {
      action.options.push(coloniesTradeAction);
    }

    // Legacy of Mars: visit a planet in orbit.
    const orbitVisit = Orbit.visitAction(this);
    if (orbitVisit !== undefined) {
      action.options.push(orbitVisit);
    }

    // Mercury vs Mars: develop an Act.
    const developAct = Mercury.developAction(this);
    if (developAct !== undefined) {
      action.options.push(developAct);
    }

    // Crises: fight a crisis in play.
    const fightCrisis = Crises.fightAction(this);
    if (fightCrisis !== undefined) {
      action.options.push(fightCrisis);
    }

    // Add delegates
    const input = this.game.turmoil?.getSendDelegateInput(this);
    if (input !== undefined) {
      action.options.push(input);
    }

    // End turn
    if (this.game.players.length > 1 &&
      this.actionsTakenThisRound > 0 &&
      !this.game.gameOptions.fastModeOption &&
      this.allOtherPlayersHavePassed() === false &&
      !headStartInEffect) {
      action.options.push(this.endTurnOption());
    }

    // Administrative Delay (Ides of Mars)
    const skipTurn = IdesOfMars.skipTurnOption(this);
    if (skipTurn !== undefined && this.game.players.length > 1 && this.allOtherPlayersHavePassed() === false) {
      action.options.push(skipTurn);
    }

    // Fund award
    const fundingCost = this.awardFundingCost();
    if (this.canAfford(fundingCost) && (!this.game.allAwardsFunded() || IndividualTracks.hasExtraClaim(this))) {
      const remainingAwards = new OrOptions()
        .setTitle(message('Fund an award (${0} M€)', (b) => b.number(fundingCost)))
        .setButtonLabel('Confirm');
      remainingAwards.options = this.game.awards
        .filter((award: IAward) => this.game.hasBeenFunded(award) === false)
        .map((award: IAward) => this.fundAward(award));
      action.options.push(remainingAwards);
    }

    // Epic Corporations: free conversions (Nitrogen'r'us, Prefab-U-Haus).
    const epicFree = EpicHooks.freeActionOption(this);
    if (epicFree !== undefined) {
      action.options.push(epicFree);
    }

    // High Orbit: free ore conversions (Asteroid Mine, Auto Factory, Space Trading Station).
    const oreConversions = HighOrbit.oreConversionOption(this);
    if (oreConversions !== undefined) {
      action.options.push(oreConversions);
    }

    // High Orbit: the Infrastructures menu sits right above the standard projects.
    const infrastructures = HighOrbit.infrastructureOption(this);
    if (infrastructures !== undefined) {
      action.options.push(infrastructures);
    }

    // Standard Projects. During Head Start, only options the player can take are offered.
    const standardProjects = this.getStandardProjectOption();
    if (standardProjects.config?.enabled?.includes(true) || !headStartInEffect) {
      action.options.push(standardProjects);
    }

    // High Orbit: Planetary Engineering Corps' discounted standard projects.
    const pecOption = HighOrbit.pecOption(this);
    if (pecOption !== undefined) {
      action.options.push(pecOption);
    }

    // Pass. Head Start's actions can't be passed.
    if (!headStartInEffect) {
      action.options.push(this.passOption());
    }

    // Sell patents
    const sellPatents = new SellPatentsStandardProject();
    if (sellPatents.canAct(this)) {
      action.options.push(sellPatents.action(this));
    }

    // Sell postludes
    const sellPostludes = new SellPostludesStandardProject();
    if (sellPostludes.canAct(this)) {
      action.options.push(sellPostludes.action(this));
    }

    // Propose undo action only if you have done one action this turn
    if (this.actionsTakenThisRound > 0 && this.game.gameOptions.undoOption && !headStartInEffect) {
      action.options.push(new UndoActionOption());
    }

    // Epic Corporations: Kong.Inc with no plants can only take blue-card actions.
    EpicHooks.filterActions(this, action);
    return action;
  }

  private allOtherPlayersHavePassed(): boolean {
    const game = this.game;
    if (game.isSoloMode()) {
      return true;
    }
    const players = game.players;
    const passedPlayers = game.getPassedPlayers();
    return passedPlayers.length === players.length - 1 && passedPlayers.includes(this.color) === false;
  }

  public process(input: InputResponse): void {
    if (this.waitingFor === undefined || this.waitingForCb === undefined) {
      throw new Error('Not waiting for anything');
    }
    const waitingFor = this.waitingFor;
    const waitingForCb = this.waitingForCb;
    const requestId = this.requestId;
    this.waitingFor = undefined;
    this.waitingForCb = undefined;
    this.requestId = undefined;
    try {
      if (!waitingFor.optional) {
        this.timer.stop();
      }
      this.defer(waitingFor.process(input, this));
      waitingForCb();
    } catch (err) {
      this.setWaitingFor(waitingFor, waitingForCb);
      // The player is still answering the same request.
      this.requestId = requestId;
      throw err;
    }
  }

  public getWaitingFor(): PlayerInput | undefined {
    return this.waitingFor;
  }

  public setWaitingFor(input: PlayerInput, cb: () => void = () => {}): void {
    if (this.waitingFor !== undefined) {
      const message = `Overwriting waitingFor ${this.waitingFor.type} with ${input?.type}`;
      if (THROW_STATE_ERRORS) {
        throw new Error(message);
      } else {
        console.warn(message);
      }
    }
    if (!input.optional) {
      this.timer.start();
    }
    this.waitingFor = input;
    this.waitingForCb = cb;
    this.requestId = generateRandomId('');
    this.inputRequestedAt = this.clock.now();
    this.game.inputsThisRound++;
  }

  /**
   * A version of setWaitingFor that does not discard a setWaitingFor call whe
   * this player is already waiting for something. Instead, it modifies the
   * current waitingFor by wrapping it with behavior that calls the next setWaitingFor
   * when it finishes.
   *
   * This was only built for the Philares/Final Greenery case. Might not work elsewhere.
   */
  public setWaitingForSafely(input: PlayerInput, cb: () => void = () => {}): void {
    if (this.waitingFor === undefined) {
      this.setWaitingFor(input, cb);
    } else {
      const savedcb = this.waitingForCb;
      if (savedcb === undefined) {
        this.waitingForCb = cb;
      } else {
        this.waitingForCb = () => {
          savedcb();
          this.setWaitingForSafely(input, cb);
        };
      }
    }
  }

  public clearWaitingFor(): void {
    const waitingFor = this.waitingFor;
    this.waitingFor = undefined;
    this.waitingForCb = undefined;
    this.requestId = undefined;
    if (waitingFor !== undefined && !waitingFor.optional) {
      this.timer.stop();
    }
  }

  public serialize(): SerializedPlayer {
    const result: SerializedPlayer = {
      id: this.id,
      user: this.user,
      // Used only during set-up
      pickedCorporationCard: this.pickedCorporationCard?.name,
      // Terraforming Rating
      terraformRating: this.terraformRating,
      hasIncreasedTerraformRatingThisGeneration: this.hasIncreasedTerraformRatingThisGeneration,
      // Resources
      megaCredits: this.megaCredits,
      megaCreditProduction: this.production.megacredits,
      steel: this.steel,
      steelProduction: this.production.steel,
      titanium: this.titanium,
      titaniumProduction: this.production.titanium,
      plants: this.plants,
      plantProduction: this.production.plants,
      energy: this.energy,
      energyProduction: this.production.energy,
      heat: this.heat,
      heatProduction: this.production.heat,
      // Resource values
      titaniumValue: this.titaniumValue,
      steelValue: this.steelValue,
      // Helion
      canUseHeatAsMegaCredits: this.heatAsMegaCreditsFromCards,
      // Martian Lumber Corp
      canUsePlantsAsMegaCredits: this.canUsePlantsAsMegacredits,
      // Luna Trade Federation
      canUseTitaniumAsMegacredits: this.canUseTitaniumAsMegacredits,
      preservationProgram: this.preservationProgram,
      trThisGeneration: this.trThisGeneration,
      // This generation / this round
      actionsTakenThisRound: this.actionsTakenThisRound,
      availableActionsThisRound: this.availableActionsThisRound,
      actionsThisGeneration: Array.from(this.actionsThisGeneration),
      pendingInitialActions: this.pendingInitialActions.map(toName),
      // Cards
      dealtCorporationCards: this.dealtCorporationCards.map(toName),
      dealtPreludeCards: this.dealtPreludeCards.map(toName),
      dealtCeoCards: this.dealtCeoCards.map(toName),
      dealtProjectCards: this.dealtProjectCards.map(toName),
      cardsInHand: this.cardsInHand.map(toName),
      preludeCardsInHand: this.preludeCardsInHand.map(toName),
      actCardsInHand: this.actCardsInHand.length > 0 ? this.actCardsInHand.map(toName) : undefined,
      ceoCardsInHand: Array.from(this.ceoCardsInHand).map(toName),
      playedCards: this.playedCards.serialize(),
      draftedCards: this.draftedCards.map(toName),
      cardCost: this.cardCost,
      needsToDraft: this.needsToDraft,
      cardDiscount: this.colonies.cardDiscount,
      // Colonies
      fleetSize: this.colonies.getFleetSize(),
      fleetsBought: this.colonies.fleetsBought > 0 ? this.colonies.fleetsBought : undefined,
      tradesThisGeneration: this.colonies.usedTradeFleets,
      colonyTradeOffset: this.colonies.tradeOffset,
      colonyTradeDiscount: this.colonies.tradeDiscount,
      colonyVictoryPoints: this.colonies.victoryPoints,
      // Turmoil
      turmoilPolicyActionUsed: this.turmoilPolicyActionUsed,
      politicalAgendasActionUsedCount: this.politicalAgendasActionUsedCount,
      hasTurmoilScienceTagBonus: this.hasTurmoilScienceTagBonus,
      oceanBonus: this.oceanBonus,
      // Custom cards
      // Leavitt Station.
      scienceTagCount: this.tags.extraScienceTags,
      plantTagCount: this.tags.extraPlantTags,
      jovianTagCount: this.tags.extraJovianTags,
      spentTags: Object.keys(this.tags.spent).length > 0 ? {...this.tags.spent} : undefined,
      // Ecoline
      plantsNeededForGreenery: this.plantsNeededForGreenery,
      // Lawsuit
      removingPlayers: this.removingPlayers,
      warmongerCards: this.warmongerCards,
      // Playwrights
      removedFromPlayCards: this.removedFromPlayCards.map(toName),
      // Standard Technology: Underworld
      standardProjectsThisGeneration: Array.from(this.standardProjectsThisGeneration),
      projectCardsThisGeneration: this.projectCardsThisGeneration,
      withinDeflectionZone: this.withinDeflectionZone,

      name: this.name,
      color: this.color,
      beginner: this.beginner,
      botDifficulty: this.botDifficulty,
      handicap: this.handicap,
      timer: this.timer.serialize(),
      // Stats
      actionsTakenThisGame: this.actionsTakenThisGame,
      victoryPointsByGeneration: this.victoryPointsByGeneration,
      totalDelegatesPlaced: this.totalDelegatesPlaced,
      underworldData: this.underworldData,
      alliedParty: this._alliedParty,
      draftHand: this.draftHand.map(toName),
      autoPass: this.autopass,
      globalParameterSteps: this.globalParameterSteps,
    };

    if (this.lastCardPlayed !== undefined) {
      result.lastCardPlayed = this.lastCardPlayed;
    }
    result.deltaProject = this.deltaProjectData;
    result.individualTracks = this.individualTracksData;
    return result;
  }

  public static deserialize(d: SerializedPlayer): Player {
    const player = new Player(d.name, d.color, d.beginner, Number(d.handicap), d.id);
    // Games saved before difficulties existed only had a flag.
    player.botDifficulty = d.botDifficulty ?? (d.isBot === true ? 'easy' : undefined);

    player.actionsTakenThisGame = d.actionsTakenThisGame;
    player.actionsThisGeneration = new Set(d.actionsThisGeneration);
    player.actionsTakenThisRound = d.actionsTakenThisRound;
    player.availableActionsThisRound = d.availableActionsThisRound ?? 2;
    player.canUseHeatAsMegaCredits = d.canUseHeatAsMegaCredits;
    player.canUsePlantsAsMegacredits = d.canUsePlantsAsMegaCredits;
    player.canUseTitaniumAsMegacredits = d.canUseTitaniumAsMegacredits;
    player.cardCost = d.cardCost;
    player.colonies.cardDiscount = d.cardDiscount;
    player.colonies.tradeDiscount = d.colonyTradeDiscount;
    player.colonies.tradeOffset = d.colonyTradeOffset;
    player.colonies.setFleetSize(d.fleetSize);
    player.colonies.fleetsBought = d.fleetsBought ?? 0;
    player.colonies.victoryPoints = d.colonyVictoryPoints;
    player.victoryPointsByGeneration = d.victoryPointsByGeneration;
    player.energy = d.energy;
    player.hasIncreasedTerraformRatingThisGeneration = d.hasIncreasedTerraformRatingThisGeneration;
    player.hasTurmoilScienceTagBonus = d.hasTurmoilScienceTagBonus;
    player.heat = d.heat;
    player.lastCardPlayed = d.lastCardPlayed;
    player.standardProjectsThisGeneration = new Set(d.standardProjectsThisGeneration);
    player.projectCardsThisGeneration = d.projectCardsThisGeneration ?? [];
    player.megaCredits = d.megaCredits;
    player.needsToDraft = d.needsToDraft;
    player.oceanBonus = d.oceanBonus;
    player.plants = d.plants;
    player.plantsNeededForGreenery = d.plantsNeededForGreenery;
    player.production.override(Units.of({
      energy: d.energyProduction,
      heat: d.heatProduction,
      megacredits: d.megaCreditProduction,
      plants: d.plantProduction,
      steel: d.steelProduction,
      titanium: d.titaniumProduction,
    }));
    player.removingPlayers = d.removingPlayers;
    player.warmongerCards = d.warmongerCards ?? 0;
    player.tags.extraScienceTags = d.scienceTagCount;
    player.tags.extraPlantTags = d.plantTagCount;
    player.tags.extraJovianTags = d.jovianTagCount ?? 0;
    player.tags.spent = {...(d.spentTags ?? {})};
    player.steel = d.steel;
    player.steelValue = d.steelValue;
    player.terraformRating = d.terraformRating;
    player.titanium = d.titanium;
    player.titaniumValue = d.titaniumValue;
    player.totalDelegatesPlaced = d.totalDelegatesPlaced;
    player.colonies.usedTradeFleets = d.tradesThisGeneration;
    player.turmoilPolicyActionUsed = d.turmoilPolicyActionUsed;
    player.politicalAgendasActionUsedCount = d.politicalAgendasActionUsedCount;
    player.user = d.user;

    // Rebuild removed from play cards (Playwrights, Odyssey)
    player.removedFromPlayCards = cardsFromJSON(d.removedFromPlayCards);

    if (d.pickedCorporationCard !== undefined) {
      player.pickedCorporationCard = newCorporationCard(d.pickedCorporationCard);
    }

    // Mostly corporations, but Eternity's Relativistic Reverberation queues itself as a first action too.
    player.pendingInitialActions = [];
    for (const name of d.pendingInitialActions ?? []) {
      const card = newCorporationCard(name) ?? newPrelude(name) as unknown as ICorporationCard | undefined;
      if (card !== undefined) {
        player.pendingInitialActions.push(card);
      } else {
        console.warn(`card ${name} not found while loading game.`);
      }
    }
    player.dealtCorporationCards = corporationCardsFromJSON(d.dealtCorporationCards);
    player.dealtPreludeCards = preludesFromJSON(d.dealtPreludeCards);
    player.dealtCeoCards = ceosFromJSON(d.dealtCeoCards);
    player.dealtProjectCards = cardsFromJSON(d.dealtProjectCards);
    player.deltaProjectData = d.deltaProject;
    player.individualTracksData = d.individualTracks;
    player.cardsInHand = cardsFromJSON(d.cardsInHand);
    player.preludeCardsInHand = preludesFromJSON(d.preludeCardsInHand);
    player.actCardsInHand = cardsFromJSON(d.actCardsInHand ?? []).filter(isActCard);
    player.ceoCardsInHand = new Set(ceosFromJSON(d.ceoCardsInHand));
    player.playedCards.deserialize(d.playedCards);
    player.draftedCards = cardsFromJSON(d.draftedCards);
    player.autopass = d.autoPass ?? false;
    player.preservationProgram = d.preservationProgram ?? false;
    player.trThisGeneration = d.trThisGeneration;

    player.timer = Timer.deserialize(d.timer);
    // Older saved games only have afterFirstAction, which is false for a player who has a corporation but hasn't acted yet.
    if (d.timer.afterFirstAction !== undefined && (player.pickedCorporationCard !== undefined || player.playedCards.corporations().length > 0)) {
      player.timer.enable();
    }
    player.underworldData = d.underworldData;

    if (d.alliedParty !== undefined) {
      player._alliedParty = d.alliedParty;
    }

    player.draftHand = cardsFromJSON(d.draftHand);
    if (d.globalParameterSteps) {
      player.globalParameterSteps = {...DEFAULT_GLOBAL_PARAMETER_STEPS, ...d.globalParameterSteps};
    }
    player.withinDeflectionZone = d.withinDeflectionZone ?? false;
    return player;
  }

  /* Shorthand for deferring things */
  public defer(input: PlayerInput | undefined | void | (() => PlayerInput | undefined), priority: Priority = Priority.DEFAULT): void {
    if (input === undefined) {
      return;
    }
    const cb = typeof(input) === 'function' ? input : () => input;
    const action = new SimpleDeferredAction(this, cb, priority);
    this.game.defer(action);
  }
}
