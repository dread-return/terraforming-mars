import {Postludes, PostludesState} from './postludes/Postludes';
import {HighOrbit, HighOrbitState} from './highOrbit/HighOrbit';
import {Mercury, MercuryState} from './mercury/Mercury';
import {ActDeck, deserializeMercury} from './mercury/ActDeck';
import {MercuryColonies} from './mercury/MercuryColonies';
import {MarketColonies} from './mercury/MercuryColonyTiles';
import * as constants from '../common/constants';
import {venusLevelAfterSteps, venusStepsBetween} from './venusNext/venusScale';
import {BeginnerCorporation} from './cards/corporation/BeginnerCorporation';
import {Board} from './boards/Board';
import {getGlobalParameterTracks, GlobalParameterTracks, grantGlobalParameterTrackBonuses} from '@/server/boards/GlobalParameterTracks';
import {CardName} from '../common/cards/CardName';
import {ClaimedMilestone, serializeClaimedMilestones, deserializeClaimedMilestones} from './milestones/ClaimedMilestone';
import {ColonyDealer} from './colonies/ColonyDealer';
import {IColony} from './colonies/IColony';
import {Color} from '../common/Color';
import {ICorporationCard, isICorporationCard} from './cards/corporation/ICorporationCard';
import {Database} from './database/Database';
import {FundedAward, serializeFundedAwards, deserializeFundedAwards} from './awards/FundedAward';
import {IAward} from './awards/IAward';
import {IMilestone} from './milestones/IMilestone';
import {Space} from './boards/Space';
import {Tile} from './Tile';
import {LogMessageBuilder} from './logs/LogMessageBuilder';
import {LogHelper} from './LogHelper';
import {LogMessage} from '../common/logs/LogMessage';
import {milestoneManifest} from './milestones/Milestones';
import {awardManifest} from './awards/Awards';
import {PartyHooks} from './turmoil/parties/PartyHooks';
import {Phase} from '../common/Phase';
import {IPlayer} from './IPlayer';
import {Player} from './Player';
import {PlayerId, GameId, SpectatorId, SpaceId} from '../common/Types';
import {PlayerInput} from './PlayerInput';
import {CardResource} from '../common/CardResource';
import {Resource} from '../common/Resource';
import {AndThen, IDeferredAction, SimpleDeferredAction} from './deferredActions/DeferredAction';
import {Priority} from './deferredActions/Priority';
import {DeferredActionsQueue} from './deferredActions/DeferredActionsQueue';
import {SelectPaymentDeferred} from './deferredActions/SelectPaymentDeferred';
import {SelectInitialCards} from './inputs/SelectInitialCards';
import {PlaceOceanTile} from './deferredActions/PlaceOceanTile';
import {RemoveColonyFromGame} from './deferredActions/RemoveColonyFromGame';
import {GainResourcesDeferred} from './deferredActions/GainResourcesDeferred';
import {SerializedGame} from './SerializedGame';
import {SpaceBonus} from '../common/boards/SpaceBonus';
import {ADJACENCY_TILES_WITHOUT_ARES, CITY_TILES, TileType} from '../common/TileType';
import {Turmoil} from './turmoil/Turmoil';
import {AutomaGameSetup} from './automa/AutomaGameSetup';
import {RandomMAOptionType} from '../common/ma/RandomMAOptionType';
import {AresHandler} from './ares/AresHandler';
import {AresData} from '../common/ares/AresData';
import {GameSetup} from './GameSetup';
import {GameCards} from './GameCards';
import {GlobalParameter} from '../common/GlobalParameter';
import {AresSetup} from './ares/AresSetup';
import {MoonData} from './moon/MoonData';
import {MoonExpansion} from './moon/MoonExpansion';
import {VenusMapData} from './venus2/VenusMapData';
import {VenusPhase2Expansion, isVenusPhase2Track} from './venus2/VenusPhase2Expansion';
import {TurmoilHandler} from './turmoil/TurmoilHandler';
import {GameRandom, SeededRandom, UnseededRandom, deserializeRandom} from '../common/utils/Random';
import {chooseMilestonesAndAwards} from './ma/MilestoneAwardSelector';
import {BoardType} from './boards/BoardType';
import {MultiSet} from 'mnemonist';
import {GrantVenusAltTrackBonusDeferred} from './venusNext/GrantVenusAltTrackBonusDeferred';
import {PathfindersExpansion} from './pathfinders/PathfindersExpansion';
import {PathfindersData} from './pathfinders/PathfindersData';
import {DeltaProject} from './cards/delta/DeltaProject';
import {MiningCard} from './cards/base/MiningCard';
import {AddResourcesToCard} from './deferredActions/AddResourcesToCard';
import {ColonyDeserializer} from './colonies/ColonyDeserializer';
import {GameLoader} from './database/GameLoader';
import {Simulation} from './game/Simulation';
import {DEFAULT_GAME_OPTIONS, GameOptions} from './game/GameOptions';
import {isShowVP, showVPFromLegacy} from '../common/game/ShowVP';
import {CorporationDeck, PreludeDeck, ProjectDeck, CeoDeck} from '@/server/cards/Decks';
import {Logger} from './logs/Logger';
import {addDays, stringToNumber} from './database/utils';
import {Tag} from '../common/cards/Tag';
import {IGame, Score, PlacementBonusOptions} from './IGame';
import {awardFundingCost, getMilestoneAwardLimits} from '../common/ma/MilestoneAwardLimits';
import {GlobalParameterMaximums, withVenusPhase2Track} from '../common/boards/GlobalParameterMaximums';
import {MarsBoard} from './boards/MarsBoard';
import {UnderworldData} from './underworld/UnderworldData';
import {UnderworldExpansion} from './underworld/UnderworldExpansion';
import {SendDelegateToArea} from './deferredActions/SendDelegateToArea';
import {BuildColony} from './deferredActions/BuildColony';
import {newInitialDraft, newPreludeDraft, newCEOsDraft, newStandardDraft} from './Draft';
import {restorePartyDraft, startPartyDraft} from './turmoil/giga/PartyDraft';
import {GigaHooks} from './turmoil/giga/GigaHooks';
import {partition, sum, toID, toName} from '../common/utils/utils';
import {OrOptions} from './inputs/OrOptions';
import {SelectResource} from './inputs/SelectResource';
import {SelectOption} from './inputs/SelectOption';
import {SelectSpace} from './inputs/SelectSpace';
import {maybeRenamedMilestone} from '../common/ma/MilestoneName';
import {maybeRenamedAward} from '../common/ma/AwardName';
import {AresHazards} from './ares/AresHazards';
import {hazardSeverity} from '../common/AresTileType';
import {IStandardProjectCard} from './cards/IStandardProjectCard';
import {BoardName, normalizeBoardName} from '../common/boards/BoardName';
import {SpaceType} from '../common/boards/SpaceType';
import {ICard} from './cards/ICard';
import {generateGameName} from './GameName';
import {byKey} from '@/common/utils/Ordering';
import {sanitizeEscapeVelocityOptions} from '@/common/game/escapeVelocity';
import {ColoniesHandler} from './colonies/ColoniesHandler';
import {IdesOfMars} from './cards/idesofmars/IdesOfMars';
import {Nuclear} from './cards/nuclear/Nuclear';
import {IndividualTracks} from './individualTracks/IndividualTracks';
import {Eternity} from './cards/eternity/Eternity';
import {temperatureAfterSteps, temperatureStepsLeft} from '../common/boards/temperatureTrack';
import {Radiation} from './boards/Radiation';
import {Orbit} from './boards/Orbit';
import {OrbitPlanet} from '../common/boards/orbit';
import {Glaciers} from './boards/Glaciers';
import {Scavenger} from './cards/epic/Scavenger';
import {ExtendedGlobalParameters, migrateExtendedGlobalParameters} from './variants/ExtendedGlobalParameters';
import {EpicHooks} from './cards/epic/EpicHooks';
import {FrenchOpen} from './cards/frenchopen/FrenchOpen';
import {Crises} from './turmoil/crises/Crises';
import {GainStock} from '@/server/deferredActions/GainStock';
import {Units} from '@/common/Units';
import {removeLaidBonuses} from '@/server/boards/stacking';

// Can be overridden by tests
let createGameLog: () => Array<LogMessage> = () => [];

export function setGameLog(f: () => Array<LogMessage>) {
  createGameLog = f;
}

export class Game implements IGame, Logger {
  public readonly id: GameId;
  public readonly name: string;
  public readonly gameOptions: Readonly<GameOptions>;
  public readonly players: ReadonlyArray<IPlayer>;
  public readonly marsBotPlayer: IPlayer | undefined;
  public readonly playersPlusMarsBot: ReadonlyArray<IPlayer>;
  // The API makes this readonly.
  public playersInGenerationOrder: ReadonlyArray<IPlayer> = [];

  // Game-level data
  public lastSaveId: number = 0;
  private clonedGamedId: string | undefined;
  public rng: GameRandom;
  public spectatorId: SpectatorId;
  public deferredActions: DeferredActionsQueue = new DeferredActionsQueue();
  public createdTime: Date = new Date(0);
  public gameAge: number = 0; // Each log event increases it
  public gameLog: Array<LogMessage> = createGameLog();
  public undoCount: number = 0; // Each undo increases it
  public inputsThisRound = 0;
  public resettable: boolean = false;
  public globalsPerGeneration: Array<Partial<Record<GlobalParameter, number>>> = [];

  public generation: number = 1;
  public phase: Phase = Phase.RESEARCH;
  public projectDeck: ProjectDeck;
  public preludeDeck: PreludeDeck;
  public ceoDeck: CeoDeck;
  public postludes: PostludesState | undefined = undefined;
  public highOrbit: HighOrbitState | undefined = undefined;
  public mercury: MercuryState | undefined = undefined;
  public corporationDeck: CorporationDeck;
  public board: MarsBoard;

  // Global parameters
  private oxygenLevel: number = constants.MIN_OXYGEN_LEVEL;
  private temperature: number = constants.MIN_TEMPERATURE;
  private venusScaleLevel: number = constants.MIN_VENUS_SCALE;
  public readonly max: GlobalParameterMaximums;

  // Player data
  public activePlayer: IPlayer;
  /** Players that are done with the game after final greenery placement. */
  private donePlayers = new Set<PlayerId>();
  private passedPlayers = new Set<PlayerId>();
  /**
   * Players' order variant (gameOptions.passOrder): the order players passed in the last action phase,
   * kept from the production phase on, since passedPlayers is cleared there. It sets this generation's turn order.
   */
  private lastPassOrder: Array<PlayerId> = [];
  /** Players' order variant: the pass order this generation's turn order is built from (lastPassOrder at its start). */
  private turnOrderBase: Array<PlayerId> = [];
  private researchedPlayers = new Set<PlayerId>();
  /** The first player of this generation. */
  public first: IPlayer;

  // Drafting
  public draftRound: number = 1;
  public initialDraftIteration: number = 1;

  // Milestones and awards
  public claimedMilestones: Array<ClaimedMilestone> = [];
  public milestones: Array<IMilestone> = [];
  public fundedAwards: Array<FundedAward> = [];
  public awards: Array<IAward> = [];

  // Expansion-specific data
  public colonies: Array<IColony> = [];
  public discardedColonies: Array<IColony> = []; // Not serialized
  public turmoil: Turmoil | undefined;
  public aresData: AresData | undefined;
  public moonData: MoonData | undefined;
  public venusMapData: VenusMapData | undefined;
  public pathfindersData: PathfindersData | undefined;
  public underworldData: UnderworldData = UnderworldExpansion.initializeGameWithoutUnderworld();
  public inTurmoil: boolean = false;

  // Card-specific data
  // Mons Insurance promo corp
  public monsInsuranceOwner: IPlayer | undefined; // Not serialized
  // Crash Site promo project
  public someoneHasRemovedOtherPlayersPlants: boolean = false;
  // Syndicate Pirate Raids
  public syndicatePirateRaider?: PlayerId;
  // Gagarin Mobile Base
  public gagarinBase: Array<SpaceId> = [];
  // St. Joseph of Cupertino Mission
  stJosephCathedrals: Array<SpaceId> = [];
  // Mars Nomads
  nomadSpace: SpaceId | undefined = undefined;
  // Trade Embargo
  public tradeEmbargo: boolean = false;
  // Nuclear (GIGA) contamination track, 0 to 19.
  public contamination: number = 0;
  // Legacy of Mars: how many temperature raises have counted towards melting glaciers (see Glaciers.ts).
  public meltCount: number = 0;
  // Legacy of Mars: radiation protection in µT, on the boards that have it (see Radiation.ts).
  public radiation: number = 0;
  // Legacy of Mars: which player visited each planet in orbit this generation (see Orbit.ts).
  public orbitVisits: Partial<Record<OrbitPlanet, PlayerId>> = {};
  // Legacy of Mars: how far each player's ship has travelled along the orbit track (Medea).
  public orbitPositions: Partial<Record<PlayerId, number>> = {};
  // Behold The Emperor
  public beholdTheEmperor: boolean = false;
  // Double Down
  public inDoubleDown: boolean = false;
  public doubleDownPrelude: CardName | undefined = undefined;

  // Vermin
  public verminInEffect: boolean = false;
  public exploitationOfVenusInEffect: boolean = false;

  /* The set of tags available in this game. */
  public readonly tags: ReadonlyArray<Tag>;

  public underworldDraftEnabled = true;
  public readonly globalParameterTracks: GlobalParameterTracks;
  public readonly standardProjects: ReadonlyArray<IStandardProjectCard>;

  private constructor(
    id: GameId,
    name: string,
    players: Array<IPlayer>,
    marsBotPlayer: IPlayer | undefined,
    first: PlayerId,
    activePlayer: PlayerId,
    spectatorId: SpectatorId,
    gameOptions: GameOptions,
    rng: GameRandom,
    board: MarsBoard,
    projectDeck: ProjectDeck,
    corporationDeck: CorporationDeck,
    preludeDeck: PreludeDeck,
    ceoDeck: CeoDeck,
    tags: ReadonlyArray<Tag>) {
    this.id = id;
    this.name = name;
    this.gameOptions = {...gameOptions};
    this.players = players;
    const playerIds = players.map(toID);
    if (playerIds.includes(first) === false) {
      throw new Error('Cannot find first player ' + first + ' in [' + playerIds + ']');
    }
    if (playerIds.includes(activePlayer) === false) {
      throw new Error('Cannot find active player ' + activePlayer + ' in [' + playerIds + ']');
    }
    if (new Set(playerIds).size !== players.length) {
      throw new Error('Duplicate player found: [' + playerIds + ']');
    }
    const colors = players.map((p) => p.color);
    if (new Set(colors).size !== players.length) {
      throw new Error('Duplicate color found: [' + colors + ']');
    }

    this.activePlayer = this.getPlayerById(activePlayer);
    this.first = this.getPlayerById(first);
    this.setFirstPlayer(this.first);
    this.spectatorId = spectatorId;
    this.rng = rng;
    this.projectDeck = projectDeck;
    this.corporationDeck = corporationDeck;
    this.preludeDeck = preludeDeck;
    this.ceoDeck = ceoDeck;
    this.board = board;
    this.max = withVenusPhase2Track(board.max, isVenusPhase2Track(gameOptions));
    // Some Legacy of Mars tracks start elsewhere. A loaded game sets these again from its save.
    this.oxygenLevel = this.max.oxygenMin;
    this.temperature = this.max.temperatureMin;
    this.radiation = this.max.radiation?.min ?? 0;

    this.players.forEach((player) => {
      player.setup(this);
      if (player.tableau.has(CardName.MONS_INSURANCE)) {
        this.monsInsuranceOwner = player;
      }
    });
    this.marsBotPlayer = marsBotPlayer;
    this.playersPlusMarsBot = marsBotPlayer === undefined ? players : [...players, marsBotPlayer];
    this.marsBotPlayer?.setup(this);

    this.tags = tags;
    this.globalParameterTracks = getGlobalParameterTracks(gameOptions.boardName, isVenusPhase2Track(gameOptions));
    this.standardProjects = this.computeStandardProjects();
  }

  private setFirstPlayer(first: IPlayer) {
    if (!this.isSoloMode()) {
      this.log('First player this generation is ${0}', (b) => b.player(first));
    }
    this.first = first;
    this.computeGenerationOrder();
  }

  /**
   * Sets playersInGenerationOrder from the first player: the seats from the first player on, or with the
   * Players' order variant, the order players passed last generation (with `first` moved to the front when a
   * card made someone else first player).
   */
  private computeGenerationOrder(): void {
    const passOrder = this.passOrderPlayers(this.turnOrderBase);
    if (passOrder !== undefined) {
      this.playersInGenerationOrder = [this.first, ...passOrder.filter((p) => p.id !== this.first.id)];
      return;
    }
    const e = [...this.players, ...this.players];
    const idx = e.findIndex((p) => p.id === this.first.id);
    this.playersInGenerationOrder = e.slice(idx, idx + this.players.length);
  }

  /** Players' order variant: everyone, in the order they passed last generation. Undefined when it doesn't apply. */
  private passOrderPlayers(ids: ReadonlyArray<PlayerId>): Array<IPlayer> | undefined {
    if (this.gameOptions.passOrder !== true || this.players.length < 2) {
      return undefined;
    }
    const order = ids
      .map((id) => this.players.find((p) => p.id === id))
      .filter((p): p is IPlayer => p !== undefined);
    if (order.length !== this.players.length || new Set(order).size !== order.length) {
      return undefined;
    }
    return order;
  }

  public static newInstance(id: GameId,
    players: Array<IPlayer>,
    firstPlayer: PlayerId,
    spectatorId: SpectatorId,
    partialOptions: Partial<GameOptions> = {},
    rng: GameRandom = new SeededRandom(0)): Game {
    const gameOptions = {...DEFAULT_GAME_OPTIONS, ...partialOptions};
    // Mercury vs Mars needs Colonies and Turmoil.
    if (gameOptions.expansions.mercury) {
      gameOptions.expansions.colonies = true;
      gameOptions.expansions.turmoil = true;
      gameOptions.expansions = {...gameOptions.expansions, colonies: true, turmoil: true};
    }
    // Merger+2P is a form of the Merger variant (Merger leaves the prelude deck, more corps needed).
    if (gameOptions.mergerPlus2P) {
      gameOptions.twoCorpsVariant = true;
    }

    if (gameOptions.clonedGamedId !== undefined) {
      throw new Error('Cloning should not come through this execution path.');
    }
    if (gameOptions.customPreludes !== undefined && gameOptions.customPreludes.includes(CardName.DELTA_PROJECT)) {
      throw new Error('Delta Project cannot be included in custom preludes. It is given to all players as part of the Delta Project.');
    }
    if (gameOptions.bannedCards !== undefined && gameOptions.bannedCards.includes(CardName.DELTA_PROJECT)) {
      throw new Error('Delta Project cannot be banned. It is given to all players as part of the Delta Project.');
    }

    const board = GameSetup.newBoard(gameOptions, rng);
    const gameCards = new GameCards(gameOptions);

    const projectDeck = new ProjectDeck(gameCards.getProjectCards(), [], rng);
    projectDeck.shuffle();

    // Some fan corporations (EpicHooks.NOT_IN_SOLO) need opponents, so they're left out of solo games.
    const corporationCards = gameCards.getCorporationCards().filter((card) => players.length > 1 || !EpicHooks.NOT_IN_SOLO.has(card.name));
    const corporationDeck = new CorporationDeck(corporationCards, [], rng);
    corporationDeck.shuffle();

    const preludeDeck = new PreludeDeck(gameCards.getPreludeCards(), [], rng);
    preludeDeck.shuffle();

    const ceoDeck = new CeoDeck(gameCards.getCeoCards(), [], rng);
    ceoDeck.shuffle();

    // Postludes have their own deck, and the cubes for the spaces where they are gained.
    const postludes = gameOptions.expansions.postludes ?
      Postludes.newState(gameCards.getPostludeCards(), players.length, rng) :
      undefined;

    const activePlayer = firstPlayer;

    const tags = new Set<Tag>();
    for (const deck of [projectDeck, corporationDeck, preludeDeck, ceoDeck, ...(postludes === undefined ? [] : [postludes.deck])]) {
      for (const card of deck.drawPile) {
        for (const tag of card.tags) {
          tags.add(tag);
        }
      }
    }

    // High Orbit: infrastructure cards are not in a deck, but their tag is in the game.
    if (gameOptions.expansions.highorbit) {
      tags.add(Tag.INFRASTRUCTURE);
    }

    if (players.length === 1) {
      gameOptions.draftVariant = false;
      gameOptions.initialDraftVariant = false;
      gameOptions.preludeDraftVariant = false;
      gameOptions.randomMA = RandomMAOptionType.NONE;
      gameOptions.customMA = undefined;

      // Single player game player starts with 14TR
      players[0].setTerraformRating(14);
    }

    const name = generateGameName(UnseededRandom.INSTANCE);
    const marsBotPlayer = gameOptions.automa ? AutomaGameSetup.createMarsBotPlayer(id) : undefined;
    const game = new Game(id, name, players, marsBotPlayer, firstPlayer, activePlayer, spectatorId, gameOptions, rng, board, projectDeck, corporationDeck, preludeDeck, ceoDeck, Array.from(tags));
    game.postludes = postludes;
    Postludes.attach(game);
    if (gameOptions.expansions.highorbit) {
      game.highOrbit = HighOrbit.newState(gameOptions, rng);
      HighOrbit.attach(game);
    }
    if (gameOptions.expansions.mercury) {
      game.mercury = Mercury.newState(new ActDeck(gameCards.getActCards(), [], rng));
    }
    // This evaluation of created time doesn't match what's stored in the database, but that's fine.
    game.createdTime = new Date();
    // Initialize Ares data
    if (gameOptions.expansions.ares) {
      game.aresData = AresSetup.initialData(gameOptions.aresHazards, players);
    }

    const {milestones, awards} = chooseMilestonesAndAwards(gameOptions);
    game.milestones = milestones.map(milestoneManifest.createOrThrow);
    game.awards = awards.map(awardManifest.createOrThrow);

    // Add colonies stuff
    if (gameOptions.expansions.colonies) {
      const colonyDealer = new ColonyDealer(rng, gameOptions);
      colonyDealer.drawColonies(players.length);
      game.colonies = colonyDealer.colonies;
      game.discardedColonies = colonyDealer.discardedColonies;
      // Mercury vs Mars: Market Colonies is always in play, on top of the random colonies.
      MercuryColonies.addMarketColonies(game, () => new MarketColonies());
    }

    // Add Turmoil stuff
    if (gameOptions.expansions.turmoil) {
      game.turmoil = Turmoil.newInstance(game, gameOptions.politicalAgendasExtension, gameOptions.gigaTurmoil);
    }

    // Must configure this before solo placement.
    if (gameOptions.expansions.underworld) {
      game.underworldData = UnderworldExpansion.initialize(rng, gameOptions.boardName === BoardName.AMAZONIS_PLANITIA);
    }

    if (players.length === 1) {
      if (marsBotPlayer !== undefined) {
        AutomaGameSetup.setup(game, marsBotPlayer);
      } else {
        //  Setup solo player's starting tiles
        GameSetup.setupNeutralPlayer(game);
      }
    }

    // Setup Ares hazards
    if (gameOptions.expansions.ares && gameOptions.aresHazards) {
      AresSetup.setupHazards(game);
    }

    if (gameOptions.expansions.moon) {
      game.moonData = MoonExpansion.initialize(gameOptions, rng);
    }

    if (gameOptions.expansions.venusphase2 && gameOptions.expansions.venus) {
      game.venusMapData = VenusPhase2Expansion.initialize(gameOptions, rng);
      game.board.venusMap = game.venusMapData.board;
    }

    if (gameOptions.expansions.pathfinders) {
      game.pathfindersData = PathfindersExpansion.initialize(game);
    }

    if (game.gameOptions.expansions.deltaProject) {
      for (const player of game.players) {
        player.preludeCardsInHand.push(new DeltaProject());
        player.deltaProjectData = {position: 0, jovianBonus: false};
      }
    }

    if (IndividualTracks.enabled(game)) {
      for (const player of game.players) {
        player.individualTracksData = IndividualTracks.initialPlayerData();
      }
    }

    // Failsafe for exceeding corporation pool
    // (I do not think this is necessary any further given how corporation cards are stored now)
    const minCorpsRequired = players.length * gameOptions.startingCorporations;
    if (minCorpsRequired > corporationDeck.drawPile.length) {
      gameOptions.startingCorporations = 2;
    }

    // Initialize each player:
    // Give them their corporation cards, other cards, starting production,
    // handicaps.
    for (const player of game.playersInGenerationOrder) {
      player.setTerraformRating(player.terraformRating + player.handicap);
      if (!gameOptions.expansions.corpera) {
        player.production.override({
          megacredits: 1,
          steel: 1,
          titanium: 1,
          plants: 1,
          energy: 1,
          heat: 1,
        });
      }

      if (!player.beginner ||
        // Bypass beginner choice if any extension is chosen
        gameOptions.expansions.ceo ||
        gameOptions.expansions.prelude ||
        gameOptions.expansions.prelude2 ||
        gameOptions.expansions.venus ||
        gameOptions.expansions.colonies ||
        gameOptions.expansions.turmoil ||
        gameOptions.initialDraftVariant ||
        gameOptions.preludeDraftVariant ||
        gameOptions.expansions.underworld ||
        gameOptions.expansions.moon) {
        player.dealtCorporationCards.push(...corporationDeck.drawN(game, gameOptions.startingCorporations));
        if (gameOptions.initialDraftVariant === false) {
          player.dealtProjectCards.push(...projectDeck.drawN(game, 10));
        }
        if (gameOptions.expansions.prelude) {
          gameOptions.startingPreludes = Math.max(gameOptions.startingPreludes ?? 0, constants.PRELUDE_CARDS_DEALT_PER_PLAYER);
          player.dealtPreludeCards.push(...preludeDeck.drawN(game, gameOptions.startingPreludes));
        }
        if (gameOptions.expansions.ceo) {
          gameOptions.startingCeos = Math.max(gameOptions.startingCeos ?? 0, constants.CEO_CARDS_DEALT_PER_PLAYER);
          player.dealtCeoCards.push(...ceoDeck.drawN(game, gameOptions.startingCeos));
        }
      } else {
        game.playerHasPickedCorporationCard(player, new BeginnerCorporation());
      }
    }

    // Mercury vs Mars: 2 Treaties and 1 Rivalry for everybody.
    Mercury.dealStartingActs(game);

    // Print game_id if solo game
    if (players.length === 1) {
      game.log('The id of this game is ${0}', (b) => b.rawString(id));
    }

    players.forEach((player) => {
      game.log('Good luck ${0}!', (b) => b.player(player), {reservedFor: player});
    });

    game.log('Generation ${0}', (b) => b.forNewGeneration().number(game.generation));

    game.gotoInitialPhase();

    return game;
  }

  /**
   * Starts the game with the project draft, or initial research phase.
   *
   * Giga Turmoil's party draft comes later: once everybody has chosen their initial cards, and before the corporations
   * and preludes are played. See playerHasPickedCorporationCard.
   */
  private gotoInitialPhase(): void {
    // Initial Draft
    if (this.gameOptions.initialDraftVariant) {
      this.phase = Phase.INITIALDRAFTING;
      newInitialDraft(this).startDraft();
    } else {
      this.gotoInitialResearchPhase();
    }
  }

  public save(): void {
    if (Simulation.active) {
      return;
    }
    GameLoader.getInstance().saveGame(this);
  }

  public serialize(): SerializedGame {
    const result: SerializedGame = {
      activePlayer: this.activePlayer.id,
      awards: this.awards.map(toName),
      beholdTheEmperor: this.beholdTheEmperor,
      board: this.board.serialize(),
      claimedMilestones: serializeClaimedMilestones(this.claimedMilestones),
      ceoDeck: this.ceoDeck.serialize(),
      postludes: this.postludes === undefined ? undefined : Postludes.serialize(this.postludes),
      highOrbit: this.highOrbit === undefined ? undefined : HighOrbit.serialize(this.highOrbit),
      mercury: this.mercury === undefined ? undefined : Mercury.serialize(this.mercury),
      colonies: this.colonies.map((colony) => colony.serialize()),
      corporationDeck: this.corporationDeck.serialize(),
      createdTimeMs: this.createdTime.getTime(),
      rng: this.rng.serialize(),
      deferredActions: [],
      donePlayers: Array.from(this.donePlayers),
      draftRound: this.draftRound,
      exploitationOfVenusInEffect: this.exploitationOfVenusInEffect,
      first: this.first.id,
      fundedAwards: serializeFundedAwards(this.fundedAwards),
      gagarinBase: this.gagarinBase,
      stJosephCathedrals: this.stJosephCathedrals,
      nomadSpace: this.nomadSpace,
      gameAge: this.gameAge,
      gameLog: this.gameLog,
      gameOptions: this.gameOptions,
      generation: this.generation,
      globalsPerGeneration: this.globalsPerGeneration,
      id: this.id,
      initialDraftIteration: this.initialDraftIteration,
      lastSaveId: this.lastSaveId,
      milestones: this.milestones.map(toName),
      moonData: MoonData.serialize(this.moonData),
      venusMapData: VenusMapData.serialize(this.venusMapData),
      name: this.name,
      oxygenLevel: this.oxygenLevel,
      passedPlayers: Array.from(this.passedPlayers),
      lastPassOrder: this.lastPassOrder,
      turnOrderBase: this.turnOrderBase,
      pathfindersData: PathfindersData.serialize(this.pathfindersData),
      phase: this.phase,
      players: this.players.map((p) => p.serialize()),
      preludeDeck: this.preludeDeck.serialize(),
      projectDeck: this.projectDeck.serialize(),
      researchedPlayers: Array.from(this.researchedPlayers),
      someoneHasRemovedOtherPlayersPlants: this.someoneHasRemovedOtherPlayersPlants,
      spectatorId: this.spectatorId,
      syndicatePirateRaider: this.syndicatePirateRaider,
      tags: this.tags,
      temperature: this.temperature,
      tradeEmbargo: this.tradeEmbargo,
      contamination: this.contamination,
      meltCount: this.meltCount,
      radiation: this.radiation,
      orbitVisits: this.orbitVisits,
      orbitPositions: this.orbitPositions,
      underworldData: this.underworldData,
      undoCount: this.undoCount,
      venusScaleLevel: this.venusScaleLevel,
      verminInEffect: this.verminInEffect,
    };
    if (this.aresData !== undefined) {
      result.aresData = this.aresData;
    }
    if (this.clonedGamedId !== undefined) {
      result.clonedGamedId = this.clonedGamedId;
    }
    if (this.turmoil !== undefined) {
      result.turmoil = this.turmoil.serialize();
    }
    return result;
  }

  public isSoloMode() :boolean {
    return this.players.length === 1 && !this.gameOptions.automa;
  }

  // Function to retrieve a player by it's id
  public getPlayerById(id: PlayerId): IPlayer {
    const player = this.players.find((p) => p.id === id);
    if (player === undefined) {
      throw new Error(`player ${id} does not exist on game ${this.id}`);
    }
    return player;
  }

  public defer<T>(action: IDeferredAction<T>, priority?: Priority): AndThen<T> {
    if (priority !== undefined) {
      action.priority = priority;
    }
    this.deferredActions.push(action);
    if (Game.willGiveResources(action)) {
      Eternity.onResourceGained(action.player);
    }
    return action;
  }

  /** Returns true when `action` is certain to give its player a resource, without asking them first. */
  private static willGiveResources(action: IDeferredAction<unknown>): boolean {
    if (action instanceof GainResourcesDeferred) {
      return action.options.count !== 0;
    }
    if (action instanceof GainStock) {
      return Units.values(action.units).some((value) => value > 0);
    }
    if (action instanceof AddResourcesToCard) {
      return action.options.count !== 0 && action.getCards().length > 0;
    }
    return false;
  }

  /**
   * Run every deferred action, including any added while running them, and then call `cb`.
   */
  public drainQueue(cb: () => void): void {
    this.deferredActions.runAll(cb);
  }

  public milestoneClaimed(milestone: IMilestone): boolean {
    return this.claimedMilestones.some(
      (claimedMilestone) => claimedMilestone.milestone.name === milestone.name,
    );
  }

  /**
   * Records that `player` claimed `milestone` and pays Van Allen's owner.
   *
   * The caller has already checked that `milestone` is unclaimed and charged `player`.
   */
  public claimMilestone(player: IPlayer, milestone: IMilestone): void {
    this.log('${0} claimed ${1} milestone', (b) => b.player(player).milestone(milestone));
    // Individual tracks: a claim past the usual limit uses up the player's extra claim.
    if (this.allMilestonesClaimed() && !player.canClaimAnyMilestone()) {
      IndividualTracks.spendExtraClaim(player);
    }
    this.claimedMilestones.push({player, milestone});
    EpicHooks.onMilestoneOrAward(player);
    // VanAllen CEO Hook for Milestones
    const vanAllen = this.getCardPlayerOrUndefined(CardName.VANALLEN);
    if (vanAllen !== undefined) {
      vanAllen.stock.add(Resource.MEGACREDITS, 3, {log: true, from: {card: CardName.VANALLEN}});
    }
  }

  public marsIsTerraformed(): boolean {
    const oxygenMaxed = this.oxygenLevel >= this.max.oxygen;
    const temperatureMaxed = this.temperature >= this.max.temperature;
    const oceansMaxed = !this.canAddOcean();
    // Legacy of Mars: radiation protection also has to be maxed on the boards that have it.
    let globalParametersMaxed = oxygenMaxed && temperatureMaxed && oceansMaxed && Radiation.isMaxed(this);

    if (this.moonData && this.gameOptions.requiresMoonTrackCompletion) {
      const moonMaxed =
        this.moonData.habitatRate === constants.MAXIMUM_HABITAT_RATE &&
        this.moonData.miningRate === constants.MAXIMUM_MINING_RATE &&
        this.moonData.logisticRate === constants.MAXIMUM_LOGISTIC_RATE;
      globalParametersMaxed = globalParametersMaxed && moonMaxed;
    }

    const venusMaxed = this.getVenusScaleLevel() === this.max.venus;
    // Solo games with Venus needs Venus maxed to end the game.
    if (this.players.length === 1 && this.gameOptions.expansions.venus) {
      return globalParametersMaxed && venusMaxed;
    }
    // Option "requiresVenusTrackCompletion" also makes maximizing Venus a game-end requirement
    if (this.gameOptions.expansions.venus && this.gameOptions.requiresVenusTrackCompletion) {
      return globalParametersMaxed && venusMaxed;
    }
    return globalParametersMaxed;
  }

  public lastSoloGeneration(): number {
    let lastGeneration = 14;
    const options = this.gameOptions;
    if (options.expansions.prelude) {
      lastGeneration -= 2;
    }

    // Only add 2 more generations when using the track completion option
    // and not the solo TR option.
    if (options.expansions.moon) {
      if (!options.soloTR && options.requiresMoonTrackCompletion) {
        lastGeneration += 2;
      }
    }
    if (!options.soloTR && options.boardName === BoardName.AMAZONIS_PLANITIA) {
      lastGeneration += 1;
    }
    return lastGeneration;
  }

  public isSoloModeWin(): boolean {
    // Solo TR victory condition
    if (this.gameOptions.soloTR) {
      return this.players[0].terraformRating >= 63;
    }

    // Complete terraforming victory condition.
    if (!this.marsIsTerraformed()) {
      return false;
    }

    // Ares Extreme: Solo player must remove all unprotected hazards to win
    if (this.gameOptions.expansions.ares && this.gameOptions.aresExtremeVariant) {
      if (this.board.getUnprotectedHazards().length > 0) {
        return false;
      }
    }

    // This last conditional doesn't make much sense to me. It's only ever really used
    // on the client at components/GameEnd.ts. Which is probably why it doesn't make
    // obvious sense why when this generation is earlier than the last generation
    // of the game means "true, is solo mode win."
    return this.generation <= this.lastSoloGeneration();
  }

  public getAwardFundingCost(): number {
    return awardFundingCost(getMilestoneAwardLimits(this.gameOptions.boardName), this.fundedAwards.length);
  }

  public fundAward(player: IPlayer, award: IAward): void {
    if (this.allAwardsFunded() && !IndividualTracks.spendExtraClaim(player)) {
      throw new Error('All awards already funded');
    }
    this.log('${0} funded ${1} award',
      (b) => b.player(player).award(award));

    if (this.hasBeenFunded(award)) {
      throw new Error(award.name + ' cannot is already funded.');
    }
    this.fundedAwards.push({
      award: award,
      player: player,
    });
    Postludes.onAwardFunded(player);
    EpicHooks.onMilestoneOrAward(player);
  }

  public hasBeenFunded(award: IAward): boolean {
    return this.fundedAwards.some(
      (fundedAward) => fundedAward.award.name === award.name,
    );
  }

  public allAwardsFunded(): boolean {
    // Awards are disabled for solo games, but not for a game against MarsBot.
    if (this.isSoloMode()) {
      return true;
    }

    return this.fundedAwards.length >= getMilestoneAwardLimits(this.gameOptions.boardName).maxAwards;
  }

  public allMilestonesClaimed(): boolean {
    // Milestones are disabled for solo games, but not for a game against MarsBot.
    if (this.isSoloMode()) {
      return true;
    }

    // Epic Corporations: Achievement Unlocked's claims of an already-claimed milestone don't use up a slot.
    return new Set(this.claimedMilestones.map((c) => c.milestone.name)).size >= getMilestoneAwardLimits(this.gameOptions.boardName).maxMilestones;
  }

  private playerHasPickedCorporationCard(player: IPlayer, corporationCard: ICorporationCard): void {
    player.pickedCorporationCard = corporationCard;
    // Timer could be previously enabled, enabling twice is reentrant safe
    player.timer.enable();
    const players = this.playersInGenerationOrder;
    if (players.every((p) => p.pickedCorporationCard !== undefined)) {
      // Giga Turmoil: the parties are drafted after the initial cards are chosen, before anything is played.
      if (this.turmoil?.awaitingPartyDraft() === true) {
        startPartyDraft(this, () => this.playPickedCorporations());
        return;
      }
      this.playPickedCorporations();
    }
  }

  private playPickedCorporations(): void {
    for (const p of this.playersInGenerationOrder) {
      // This if clause is necessary because `every` above doesn't help.
      if (p.pickedCorporationCard) {
        p.playCorporationCard(p.pickedCorporationCard);
      }
    }
  }

  private selectInitialCards(player: IPlayer): PlayerInput {
    return new SelectInitialCards(player, (corporation: ICorporationCard) => {
      this.playerHasPickedCorporationCard(player, corporation);
      return undefined;
    });
  }

  public hasPassedThisActionPhase(player: IPlayer): boolean {
    return this.passedPlayers.has(player.id);
  }

  private setNextFirstPlayer() {
    // Players' order variant: this generation's turn order comes from last generation's passing.
    this.turnOrderBase = [...this.lastPassOrder];
    // Eternity: Initiative Manipulator lets its passer keep the first player marker.
    const kept = Eternity.keptFirstPlayer(this);
    if (kept !== undefined) {
      this.overrideFirstPlayer(kept);
      return;
    }
    // Eternity: DGT Mars Crew's action makes its owner first player the generation after.
    const dgtOwner = this.getCardPlayerOrUndefined(CardName.DGT_MARS_CREW);
    if (dgtOwner?.tableau.get(CardName.DGT_MARS_CREW)?.generationUsed === this.generation - 1) {
      this.overrideFirstPlayer(dgtOwner);
      return;
    }
    const spaceWargamesOwner = this.getCardPlayerOrUndefined(CardName.SPACE_WARGAMES);
    if (spaceWargamesOwner) {
      const spaceWargames = spaceWargamesOwner.tableau.get(CardName.SPACE_WARGAMES);
      // This was set last generation hence the -1.
      if (spaceWargames?.generationUsed === this.generation - 1) {
        this.overrideFirstPlayer(spaceWargamesOwner);
        return;
      }
    }
    // Players' order variant: whoever passed first last generation goes first.
    const passOrder = this.passOrderPlayers(this.turnOrderBase);
    if (passOrder !== undefined) {
      this.setFirstPlayer(passOrder[0]);
      return;
    }
    this.incrementFirstPlayer();
  }

  /** Players' order variant: logs the turn order at the start of a generation. */
  private logTurnOrder(): void {
    if (this.passOrderPlayers(this.turnOrderBase) === undefined) {
      return;
    }
    const order = this.playersInGenerationOrder;
    const text = 'Turn order this generation (by last generation\'s passing): ' + order.map((_p, i) => '${' + i + '}').join(', ');
    this.log(text, (b) => order.forEach((p) => b.player(p)));
  }

  // Public for testing.
  public incrementFirstPlayer(): void {
    let firstIndex = this.players.map(toID).indexOf(this.first.id);
    if (firstIndex === -1) {
      throw new Error('Didn\'t find player');
    }
    firstIndex = (firstIndex + 1) % this.players.length;
    const first = this.players[firstIndex];
    this.setFirstPlayer(first);
  }

  // Only used in the prelude The New Space Race and card Space Wargames.
  public overrideFirstPlayer(newFirstPlayer: IPlayer): void {
    if (newFirstPlayer.game.id !== this.id) {
      throw new Error(`player ${newFirstPlayer.id} is not part of this game`);
    }
    this.setFirstPlayer(newFirstPlayer);
  }

  public gotoInitialResearchPhase(): void {
    this.phase = Phase.RESEARCH;

    this.save();

    for (const player of this.players) {
      if (player.pickedCorporationCard === undefined && player.dealtCorporationCards.length > 0) {
        player.setWaitingFor(this.selectInitialCards(player));
      }
    }
    if (this.players.length === 1 && this.gameOptions.expansions.colonies) {
      this.players[0].production.add(Resource.MEGACREDITS, -2);
      this.defer(new RemoveColonyFromGame(this.players[0]));
    }
  }

  public gotoResearchPhase(): void {
    this.phase = Phase.RESEARCH;
    this.researchedPlayers.clear();
    this.save();
    this.players.forEach((player) => {
      player.runResearchPhase();
    });
  }

  private gotoDraftPhase(): void {
    this.phase = Phase.DRAFTING;
    this.draftRound = 1;
    newStandardDraft(this).startDraft();
  }

  public gameIsOver(): boolean {
    if (this.isSoloMode()) {
      // Solo games continue until the designated generation end even if Mars is already terraformed
      return this.generation === this.lastSoloGeneration();
    }
    return this.marsIsTerraformed();
  }

  public isDoneWithFinalProduction(): boolean {
    return this.phase === Phase.END || (this.gameIsOver() && this.phase === Phase.PRODUCTION);
  }

  private gotoProductionPhase(): void {
    this.phase = Phase.PRODUCTION;
    this.lastPassOrder = Array.from(this.passedPlayers);
    this.passedPlayers.clear();
    this.someoneHasRemovedOtherPlayersPlants = false;
    // Mercury vs Mars: Crop Exchange.
    Mercury.onProductionPhase(this);
    this.players.forEach((player) => {
      player.colonies.cardDiscount = 0; // Iapetus reset hook
      player.runProductionPhase();
    });
    IndividualTracks.grantLeaderRewards(this);
    this.postProductionPhase();
  }

  private postProductionPhase(): void {
    this.drainQueue(() => {
      if (this.gameIsOver()) {
        this.log('Final greenery placement', (b) => b.forNotice());
        this.takeNextFinalGreeneryAction();
        return;
      } else {
        this.players.forEach((player) => {
          player.colonies.returnTradeFleets();
        });
      }

      // solar Phase Option
      this.phase = Phase.SOLAR;

      // Maybe spawn a new hazard on Mars every 3 generations
      if (this.gameOptions.expansions.ares && this.gameOptions.aresExtremeVariant && this.generation % 3 === 0) {
        const direction = Math.floor(this.rng.nextInt(2)) === 0 ? 'top' : 'bottom';
        const tileType = this.board.getOceanSpaces().length >= 3 ? TileType.EROSION_MILD : TileType.DUST_STORM_MILD;

        try {
          const space = AresHazards.randomlyPlaceHazard(this, tileType, direction);
          this.log('${0} placed at ${1}', (b) => b.tileType(tileType).space(space));
        } catch (e) {
          // #7734, the map is probably full.
          this.log('The map is full. No random hazard can be placed this generation.');
        }
      }

      if (this.gameOptions.solarPhaseOption && ! this.marsIsTerraformed()) {
        this.gotoWorldGovernmentTerraforming();
        return;
      }
      this.finishSolarPhase();
    });
  }

  private finishSolarPhase() {
    this.drainQueue(() => {
      ColoniesHandler.endGeneration(this);
      UnderworldExpansion.endGeneration(this);
      // Epic Corporations: Ares Technology reorders the global events (may ask its owner).
      EpicHooks.beforeTurmoilPhase(this);
      this.drainQueue(() => this.gotoTurmoilPhase());
    });
  }

  private gotoTurmoilPhase() {
    const turmoil = this.turmoil;
    if (turmoil === undefined) {
      this.startGeneration();
      return;
    }

    // this.phase = Phase.TURMOIL;
    this.inTurmoil = true;
    turmoil.runTurmoilPhase(this, () => {
      // Mercury vs Mars: influence becomes assets.
      Mercury.onTurmoilPhaseEnd(this);
      // The new government might have added actions.
      this.drainQueue(() => {
        this.inTurmoil = false;
        this.startGeneration();
      });
    });
  }

  private updatePlayerVPForTheGeneration(): void {
    this.players.forEach((player) => {
      player.victoryPointsByGeneration.push(player.getVictoryPoints().total);
    });
  }

  private updateGlobalsForTheGeneration(): void {
    if (!Array.isArray(this.globalsPerGeneration)) {
      this.globalsPerGeneration = [];
    }
    this.globalsPerGeneration.push({});
    const entry = this.globalsPerGeneration[this.globalsPerGeneration.length - 1];
    entry[GlobalParameter.TEMPERATURE] = this.temperature;
    entry[GlobalParameter.OXYGEN] = this.oxygenLevel;
    entry[GlobalParameter.OCEANS] = this.board.getOceanSpaces().length;
    if (this.gameOptions.expansions.venus) {
      entry[GlobalParameter.VENUS] = this.venusScaleLevel;
    }
    if (this.moonData) {
      entry[GlobalParameter.MOON_HABITAT_RATE] = this.moonData.habitatRate;
      entry[GlobalParameter.MOON_MINING_RATE] = this.moonData.miningRate;
      entry[GlobalParameter.MOON_LOGISTIC_RATE] = this.moonData.logisticRate;
    }
  }

  private startGeneration() {
    this.phase = Phase.INTERGENERATION;
    this.updatePlayerVPForTheGeneration();
    this.updateGlobalsForTheGeneration();

    this.generation++;
    Orbit.onNewGeneration(this);
    this.log('Generation ${0}', (b) => b.forNewGeneration().number(this.generation));
    this.setNextFirstPlayer();
    this.logTurnOrder();
    this.turmoil?.logGovernmentRecap(this);
    Postludes.onGenerationStart(this);
    HighOrbit.onGenerationStart(this);
    Mercury.onGenerationStart(this);
    EpicHooks.onGenerationStart(this);

    this.players.forEach((player) => {
      player.hasIncreasedTerraformRatingThisGeneration = false;
      if (player.tableau.has(CardName.PRESERVATION_PROGRAM)) {
        player.preservationProgram = true;
      }
      player.trThisGeneration = 0;
    });

    if (this.gameOptions.draftVariant) {
      this.gotoDraftPhase();
    } else {
      this.gotoResearchPhase();
    }
  }

  private gotoWorldGovernmentTerraforming() {
    this.worldGovernmentTerraforming();
  }

  public worldGovernmentTerraformingInput(player: IPlayer): OrOptions {
    const orOptions = new OrOptions()
      .setTitle('Select action for World Government Terraforming')
      .setButtonLabel('Confirm');
    if (this.getTemperature() < this.max.temperature) {
      orOptions.options.push(
        new SelectOption('Increase temperature', 'Increase')
          .annotate(GlobalParameter.TEMPERATURE)
          .andThen(() => {
            this.increaseTemperature(player, 1);
            this.log('${0} acted as World Government and increased temperature', (b) => b.player(player));
            return undefined;
          }),
      );
    }
    if (this.getOxygenLevel() < this.max.oxygen) {
      orOptions.options.push(
        new SelectOption('Increase oxygen', 'Increase')
          .annotate(GlobalParameter.OXYGEN)
          .andThen(() => {
            this.increaseOxygenLevel(player, 1);
            this.log('${0} acted as World Government and increased oxygen level', (b) => b.player(player));
            return undefined;
          }),
      );
    }
    if (this.canAddOcean()) {
      orOptions.options.push(
        new SelectSpace('Add an ocean', this.board.getAvailableSpacesForOcean(player))
          .annotate(GlobalParameter.OCEANS)
          .andThen((space) => {
            this.addOcean(player, space);
            this.log('${0} acted as World Government and placed an ocean', (b) => b.player(player));
            return undefined;
          }),
      );
    }
    if (this.getVenusScaleLevel() < this.max.venus && this.gameOptions.expansions.venus) {
      orOptions.options.push(
        new SelectOption('Increase Venus scale', 'Increase').andThen(() => {
          this.increaseVenusScaleLevel(player, 1);
          this.log('${0} acted as World Government and increased Venus scale', (b) => b.player(player));
          return undefined;
        }),
      );
    }

    // Legacy of Mars (Medea, Proxima): radiation protection is a global parameter too.
    if (Radiation.inPlay(this) && !Radiation.isMaxed(this)) {
      orOptions.options.push(
        new SelectOption('Increase radiation protection', 'Increase').andThen(() => {
          Radiation.increase(player, 1);
          this.log('${0} acted as World Government and increased radiation protection', (b) => b.player(player));
          return undefined;
        }),
      );
    }

    if (this.gameOptions.expansions.ares && this.gameOptions.aresExtremeVariant && this.isSoloMode()) {
      const unprotectedHazardSpaces = this.board.getUnprotectedHazards();

      if (unprotectedHazardSpaces.length > 0) {
        orOptions.options.push(
          new SelectSpace(
            'Remove an unprotected hazard',
            unprotectedHazardSpaces).andThen((space) => {
            space.tile = undefined;
            this.log('${0} acted as World Government and removed a hazard tile', (b) => b.player(player));
            return undefined;
          }),
        );
      }
    }

    const moonData = this.moonData;
    if (moonData) {
      if (moonData.habitatRate < constants.MAXIMUM_HABITAT_RATE) {
        orOptions.options.push(
          new SelectOption('Increase the Moon habitat rate', 'Increase').andThen(() => {
            MoonExpansion.raiseHabitatRate(player, 1);
            return undefined;
          }),
        );
      }

      if (moonData.miningRate < constants.MAXIMUM_MINING_RATE) {
        orOptions.options.push(
          new SelectOption('Increase the Moon mining rate', 'Increase').andThen(() => {
            MoonExpansion.raiseMiningRate(player, 1);
            return undefined;
          }),
        );
      }

      if (moonData.logisticRate < constants.MAXIMUM_LOGISTIC_RATE) {
        orOptions.options.push(
          new SelectOption('Increase the Moon logistic rate', 'Increase').andThen(() => {
            MoonExpansion.raiseLogisticRate(player, 1);
            return undefined;
          }),
        );
      }
    }

    return orOptions;
  }

  public worldGovernmentTerraforming(): void {
    const player = this.first;
    const input = this.worldGovernmentTerraformingInput(player);
    // Nothing left that World Government can raise (only a parameter it doesn't move is unfinished).
    if (input.options.length === 0) {
      this.finishSolarPhase();
      return;
    }
    player.setWaitingFor(input, () => {
      this.finishSolarPhase();
    });
  }

  public temporarySolarPhase(player: IPlayer, cb: () => void): void {
    // This temporarily changes the game phase to Solar so the current player does not
    // benefit from the global parameter change.
    const savedPhase = this.phase;
    this.phase = Phase.SOLAR;
    cb();

    this.defer(new SimpleDeferredAction(player, () => {
      this.phase = savedPhase;
      return undefined;
    }), Priority.BACK_OF_THE_LINE);
  }

  private allPlayersHavePassed(): boolean {
    for (const player of this.players) {
      if (!this.hasPassedThisActionPhase(player)) {
        return false;
      }
    }
    return true;
  }

  public playerHasPassed(player: IPlayer): void {
    this.passedPlayers.add(player.id);
  }

  public hasResearched(player: IPlayer): boolean {
    return this.researchedPlayers.has(player.id);
  }

  public playerIsFinishedWithResearchPhase(player: IPlayer): void {
    this.deferredActions.runAllFor(player, () => {
      this.researchedPlayers.add(player.id);
      if (this.researchedPlayers.size === this.players.length) {
        this.researchedPlayers.clear();
        const startActions = () => {
          // Epic Corporations: ProfiCoin is paid for the cards bought this research phase.
          EpicHooks.onResearchPhaseEnd(this);
          this.phase = Phase.ACTION;
          this.passedPlayers.clear();
          this.potentiallyChangeFirstPlayer();

          // Epic Corporations: Cloud Computing may pay to act before the first player.
          if (!EpicHooks.offerCloudPreTurn(this, () => this.startActionsForPlayer(this.first))) {
            this.startActionsForPlayer(this.first);
          }
        };
        // Epic Corporations: Scavenger buys from the discard pile now that everyone has discarded.
        const scavenger = this.players.find((p) => p.tableau.has(CardName.SCAVENGER));
        if (scavenger !== undefined) {
          scavenger.setWaitingFor(Scavenger.research(scavenger, startActions));
        } else {
          startActions();
        }
      }
    });
  }

  public getPlayerBefore(player: IPlayer): IPlayer {
    const playerIndex = this.players.indexOf(player);
    if (playerIndex === -1) {
      throw new Error(`Player ${player.id} not in game ${this.id}`);
    }

    // Go to the end of the array if stand at the start
    return this.players[(playerIndex === 0) ? this.players.length - 1 : playerIndex - 1];
  }

  public getPlayerAfter(player: IPlayer): IPlayer {
    const playerIndex = this.players.indexOf(player);

    if (playerIndex === -1) {
      throw new Error(`Player ${player.id} not in game ${this.id}`);
    }

    // Go to the beginning of the array if we reached the end
    return this.players[(playerIndex + 1 >= this.players.length) ? 0 : playerIndex + 1];
  }

  /**
   * The player who takes the next turn after `player` in this generation's turn order. That's the next seat,
   * except with the Players' order variant, where the turn order follows last generation's passing.
   */
  private getPlayerAfterInTurnOrder(player: IPlayer): IPlayer {
    const order = this.playersInGenerationOrder;
    const idx = order.findIndex((p) => p.id === player.id);
    if (idx === -1) {
      return this.getPlayerAfter(player);
    }
    return order[(idx + 1) % order.length];
  }

  public playerIsFinishedTakingActions(): void {
    this.drainQueue(() => {
      this.inputsThisRound = 0;

      // This next section can be done more simply.
      if (this.allPlayersHavePassed()) {
        // Epic Corporations: Syndicat des Travailleurs Martiens picks a resource first (may ask its owner).
        EpicHooks.beforeProductionPhase(this);
        this.drainQueue(() => this.gotoProductionPhase());
        return;
      }

      // Epic Corporations: after Cloud Computing's extra action, the generation starts with the first player.
      if (EpicHooks.endCloudPreTurn(this)) {
        this.startActionsForPlayer(this.first);
        return;
      }

      const nextPlayer = this.getPlayerAfterInTurnOrder(this.activePlayer);
      if (!this.hasPassedThisActionPhase(nextPlayer)) {
        this.startActionsForPlayer(nextPlayer);
      } else {
        // Recursively find the next player
        this.activePlayer = nextPlayer;
        this.playerIsFinishedTakingActions();
      }
    });
  }

  private async gotoEndGame(): Promise<void> {
    // Log id or cloned game id
    if (this.clonedGamedId !== undefined && this.clonedGamedId.startsWith('#')) {
      const clonedGamedId = this.clonedGamedId;
      this.log('This game was a clone from game ${0}', (b) => b.rawString(clonedGamedId));
    } else {
      const id = this.id;
      this.log('This game id was ${0}', (b) => b.rawString(id));
    }

    const scores: Array<Score> = [];
    this.players.forEach((player) => {
      const corporation = player.playedCards.filter(isICorporationCard).map(toName).join('|');
      const vpb = player.getVictoryPoints();
      scores.push({corporation: corporation, playerScore: vpb.total});
    });

    if (Simulation.active) {
      this.phase = Phase.END;
      return;
    }
    Database.getInstance().saveGameResults(this.id, this.players.length, this.generation, this.gameOptions, scores);
    this.phase = Phase.END;
    const gameLoader = GameLoader.getInstance();
    await gameLoader.saveGame(this);
    gameLoader.completeGame(this);
  }

  // Part of final greenery placement.
  public canPlaceGreenery(player: IPlayer): boolean {
    // Crises (Blight): no greenery tiles, including the final ones.
    if (Crises.bansTile(this, 'greenery')) {
      return false;
    }
    return !this.donePlayers.has(player.id) &&
            IdesOfMars.affordableGreenerySpaces(player).length > 0;
  }

  // Called when a player cannot or chose not to place any more greeneries.
  public playerIsDoneWithGame(player: IPlayer): void {
    this.donePlayers.add(player.id);
    // Go back in to find someone else to play final greeneries.
    this.takeNextFinalGreeneryAction();
  }

  /**
   * Find the next player who might be able to place a final greenery and ask them.
   *
   * If nobody can add a greenery, end the game.
   */
  public /* for testing */ takeNextFinalGreeneryAction(): void {
    for (const player of this.playersInGenerationOrder) {
      if (this.donePlayers.has(player.id)) {
        continue;
      }

      // You many not place greeneries in solo mode unless you have already won the game
      // (e.g. completed global parameters, reached TR63.)
      if (this.isSoloMode() && !this.isSoloModeWin()) {
        this.log('Final greenery phase is skipped since you did not complete the win condition.', (b) => b.forNotice());
        continue;
      }

      if (this.canPlaceGreenery(player)) {
        this.activePlayer = player;
        this.save();
        player.takeActionForFinalGreenery();
        return;
      } else if (player.getWaitingFor() !== undefined) {
        return;
      } else {
        this.donePlayers.add(player.id);
      }
    }
    // Hidden City (Ides of Mars): place its city after final greenery placement.
    if (IdesOfMars.takeHiddenCityAction(this, () => this.takeNextFinalGreeneryAction())) {
      return;
    }
    this.updatePlayerVPForTheGeneration();
    this.updateGlobalsForTheGeneration();
    this.gotoEndGame();
  }

  private startActionsForPlayer(player: IPlayer) {
    this.activePlayer = player;
    player.actionsTakenThisGame++;
    player.actionsTakenThisRound = 0;
    Crises.onStartTurn(player);

    player.takeAction();
  }

  public increaseOxygenLevel(player: IPlayer, increments: -2 | -1 | 1 | 2): void {
    if (this.oxygenLevel >= this.max.oxygen) {
      return undefined;
    }

    // Each step is 1%, or 0.5% on the GIGA board.
    const oxygenStep = this.max.oxygenStep;

    // PoliticalAgendas Reds P3 && Magnetic Field Stimulation Delays hook
    if (increments < 0) {
      this.oxygenLevel = Math.max(this.max.oxygenMin, this.oxygenLevel + increments * oxygenStep);
      return undefined;
    }

    // Crises (Atmosphere Thinning): the oxygen can't rise.
    if (Crises.skipParameter(player, 'oxygen')) {
      return undefined;
    }

    // Literal typing makes |increments| a const
    const steps = Math.min(increments, Math.round((this.max.oxygen - this.oxygenLevel) / oxygenStep));
    const newOxygenLevel = this.oxygenLevel + steps * oxygenStep;

    if (this.phase !== Phase.SOLAR) {
      TurmoilHandler.onGlobalParameterIncrease(player, GlobalParameter.OXYGEN, steps);
      player.onGlobalParameterIncrease(GlobalParameter.OXYGEN, steps);
      // Aerosol Isotopes (Nuclear) hook
      Nuclear.onOxygenRaised(player, steps);
      player.increaseTerraformRating(steps);
    }

    grantGlobalParameterTrackBonuses(player, 'oxygen', this.oxygenLevel, newOxygenLevel);

    this.oxygenLevel = newOxygenLevel;

    AresHandler.ifAres(this, (aresData) => {
      AresHandler.onOxygenChange(this, aresData);
    });
  }

  public getOxygenLevel(): number {
    return this.oxygenLevel;
  }

  public increaseVenusScaleLevel(player: IPlayer, increments: -1 | 1 | 2 | 3): number {
    if (this.venusScaleLevel >= this.max.venus) {
      return 0;
    }

    // PoliticalAgendas Reds P3 hook
    if (increments === -1) {
      this.venusScaleLevel = venusLevelAfterSteps(this.venusScaleLevel, increments, this.max.venus, this.max.venusStep);
      return -1;
    }

    // Literal typing makes |increments| a const
    const steps = Math.min(increments, venusStepsBetween(this.venusScaleLevel, this.max.venus, this.max.venus, this.max.venusStep));
    const newValue = venusLevelAfterSteps(this.venusScaleLevel, steps, this.max.venus, this.max.venusStep);

    grantGlobalParameterTrackBonuses(player, 'venus', this.venusScaleLevel, newValue);

    if (this.phase !== Phase.SOLAR) {
      // Venus Phase 2's track replaces the Alt. Venus board's, granting the same resources on its last steps.
      const venusPhase2Track = isVenusPhase2Track(this.gameOptions);
      if (venusPhase2Track || this.gameOptions.altVenusBoard) {
        const minimumBonus = venusPhase2Track ? constants.VENUS_PHASE_2_MINIMUM_RESOURCE_BONUS : constants.ALT_VENUS_MINIMUM_BONUS;
        const minimalBaseline = Math.max(this.venusScaleLevel, minimumBonus);
        const maximumBaseline = Math.min(newValue, this.max.venus);
        const standardResourcesGranted = Math.max(venusStepsBetween(minimalBaseline, maximumBaseline, this.max.venus, this.max.venusStep), 0);

        const grantWildResource = newValue >= this.max.venus;
        // The second half of this expression removes any increases before the first resource step.
        if (grantWildResource || standardResourcesGranted > 0) {
          this.defer(new GrantVenusAltTrackBonusDeferred(player, standardResourcesGranted, grantWildResource));
        }
      }
      for (const card of player.playedCards) {
        for (let i = 0; i < FrenchOpen.effectMultiplier(player, card); i++) {
          card.onGlobalParameterIncrease?.(player, GlobalParameter.VENUS, steps);
        }
      }
      if (this.exploitationOfVenusInEffect) {
        player.stock.add(Resource.MEGACREDITS, steps * 2, {log: true, from: {card: CardName.EXPLOITATION_OF_VENUS}});
      }
      TurmoilHandler.onGlobalParameterIncrease(player, GlobalParameter.VENUS, steps);
      player.onGlobalParameterIncrease(GlobalParameter.VENUS, steps);
      player.increaseTerraformRating(steps);
    }

    // Check for Aphrodite corporation
    const aphrodite = this.players.find((player) => player.tableau.has(CardName.APHRODITE));
    if (aphrodite !== undefined) {
      aphrodite.stock.add(Resource.MEGACREDITS, 2 * steps, {log: true, from: {card: CardName.APHRODITE}});
    }
    // Mercury vs Mars: Spires of Venus.
    Mercury.onVenusRaised(this, steps);

    this.venusScaleLevel = newValue;

    return steps;
  }

  public getVenusScaleLevel(): number {
    return this.venusScaleLevel;
  }

  public increaseTemperature(player: IPlayer, increments: -2 | -1 | 1 | 2 | 3): undefined {
    if (this.temperature >= this.max.temperature) {
      // Legacy of Mars: raising a maxed temperature still melts glaciers.
      if (increments > 0) {
        Glaciers.onTemperatureRaised(player, increments);
      }
      return undefined;
    }

    // Each step is 2 °C, or 1 °C on the GIGA board; Ganymede (Legacy of Mars) has uneven steps.
    if (increments === -2 || increments === -1) {
      this.temperature = temperatureAfterSteps(this.max, this.temperature, increments);
      return undefined;
    }

    // Crises (Global Cooling): the temperature can't rise.
    if (Crises.skipParameter(player, 'temperature')) {
      return undefined;
    }

    // Glaciers (Epic variant): below 0 °C the player may melt a glacier instead of a raise.
    const meltChoices = Glaciers.meltInsteadChoices(player, Math.min(increments, temperatureStepsLeft(this.max, this.temperature)));
    if (meltChoices > 0) {
      const raiseSteps = Math.min(increments, temperatureStepsLeft(this.max, this.temperature));
      this.defer(new SimpleDeferredAction(player, () => Glaciers.chooseMeltInstead(player, raiseSteps, meltChoices, (n) => {
        if (n > 0) {
          this.raiseTemperature(player, n as 1 | 2 | 3);
        }
      })));
      return undefined;
    }
    return this.raiseTemperature(player, increments);
  }

  /** Raises the temperature `increments` steps (the part of increaseTemperature after the checks). */
  private raiseTemperature(player: IPlayer, increments: 1 | 2 | 3): undefined {
    // Literal typing makes |increments| a const
    const steps = Math.min(increments, temperatureStepsLeft(this.max, this.temperature));
    const newTemperature = temperatureAfterSteps(this.max, this.temperature, steps);

    if (this.phase !== Phase.SOLAR) {
      for (const card of player.playedCards) {
        for (let i = 0; i < FrenchOpen.effectMultiplier(player, card); i++) {
          card.onGlobalParameterIncrease?.(player, GlobalParameter.TEMPERATURE, steps);
        }
      }
      player.onGlobalParameterIncrease(GlobalParameter.TEMPERATURE, steps);
      Eternity.onGlobalParameterIncrease(player, GlobalParameter.TEMPERATURE, steps);
      TurmoilHandler.onGlobalParameterIncrease(player, GlobalParameter.TEMPERATURE, steps);
      player.increaseTerraformRating(steps);
    }

    grantGlobalParameterTrackBonuses(player, 'temperature', this.temperature, newTemperature);

    // Legacy of Mars: each step at or above the melting point, and each raise past the maximum, counts towards melting.
    Glaciers.onTemperatureRaised(player, Glaciers.meltingRaises(this, this.temperature, steps, increments));

    this.temperature = newTemperature;
    if (this.temperature >= this.max.temperature) {
      // Eternity: Thawing Glacier melts into an ocean.
      Eternity.onTemperatureMaxed(this);
    }

    AresHandler.ifAres(this, (aresData) => {
      AresHandler.onTemperatureChange(this, aresData);
    });
    UnderworldExpansion.onTemperatureChange(this, steps);
    return undefined;
  }

  public getTemperature(): number {
    return this.temperature;
  }

  public getGeneration(): number {
    return this.generation;
  }

  public getPassedPlayers():Array<Color> {
    const passedPlayersColors: Array<Color> = [];
    this.passedPlayers.forEach((player) => {
      passedPlayersColors.push(this.getPlayerById(player).color);
    });
    return passedPlayersColors;
  }

  // addTile applies to the Mars board, but not the Moon board, see MoonExpansion.addTile for placing
  // a tile on The Moon.
  public addTile(player: IPlayer, space: Space, tile: Tile): void {
    Eternity.whilePlacing(player, space, () => this.addTileInner(player, space, tile));
  }

  private addTileInner(player: IPlayer, space: Space, tile: Tile): void {
    // Epic Corporations: a city or greenery on an ocean tile (Atlantis, Bolson Construction, Babylonia).
    tile = EpicHooks.convertTile(player, space, tile);

    // Crises: a banned kind of tile is not placed (the rest of the card or project still happens).
    if (Crises.skipTile(player, Crises.marsTileKinds(tile))) {
      return;
    }

    // Part 1, basic validation checks.

    // Land claim a player can claim land for themselves
    // Sediment (Rob Antilles) and Evacuation Zone (Nuclear) may go on someone else's space.
    if (space.player !== undefined && space.player !== player && space.tile?.tileType !== TileType.SEDIMENT && tile.tileType !== TileType.EVACUATION_ZONE) {
      throw new Error('This space is land claimed by ' + space.player.name);
    }

    if (!MarsBoard.canCover(space, tile)) {
      throw new Error('Selected space is occupied: ' + space.id);
    }

    // Oceans are not subject to Ares adjacency production penalties.
    const subjectToHazardAdjacency = tile.tileType !== TileType.OCEAN;

    AresHandler.ifAres(this, () => {
      AresHandler.assertCanPay(player, space, subjectToHazardAdjacency);
    });
    // Adjacency costs (Nuclear Zone's 2 M€) apply without Ares too: the fork uses the Ares Nuclear Zone in every game,
    // and Nuclear (GIGA) charges for every Nuclear Zone. Without Ares there are no hazards, so only those costs apply.
    const adjacencyCostsWithoutAres = !this.gameOptions.expansions.ares;
    if (adjacencyCostsWithoutAres) {
      AresHandler.assertCanPay(player, space, subjectToHazardAdjacency);
    }

    // Part 2. Collect additional fees.
    // Adjacency costs are before the hellas ocean tile because this is a mandatory cost.
    AresHandler.ifAres(this, () => {
      AresHandler.payAdjacencyAndHazardCosts(player, space, subjectToHazardAdjacency);
    });
    if (adjacencyCostsWithoutAres) {
      AresHandler.payAdjacencyAndHazardCosts(player, space, subjectToHazardAdjacency);
    }

    TurmoilHandler.resolveTilePlacementCosts(player);

    // Part 3. Setup for bonuses
    const initialTileType = space.tile?.tileType;
    const coveringHazard = AresHandler.hasHazardTile(space);
    const onTopOfTile = space.tile !== undefined && !coveringHazard;
    const arcadianCommunityBonus = space.player === player && player.tableau.has(CardName.ARCADIAN_COMMUNITIES);

    if (onTopOfTile) {
      removeLaidBonuses(space);
    }

    // Part 4. Place the tile
    this.simpleAddTile(player, space, tile);

    // Part 5. Collect the bonuses
    if (this.phase !== Phase.SOLAR) {
      if (Eternity.skipNextSpaceBonus) {
        Eternity.skipNextSpaceBonus = false;
      } else {
        this.grantPlacementBonuses(player, space, {coveringHazard, skipUnaffordable: onTopOfTile});
      }
      this.grantTilePlacementBonuses(player, space, arcadianCommunityBonus);

      AresHandler.ifAres(this, (aresData) => {
        AresHandler.maybeIncrementMilestones(aresData, player, space, hazardSeverity(initialTileType));
      });

      // Nuclear (GIGA): red special tiles take resources from whoever places next to them.
      Nuclear.payResourceMalus(player, space);

      if (CITY_TILES.has(tile.tileType)) {
        IndividualTracks.onCityPlaced(player);
      }

      if (this.gameOptions.boardName === BoardName.HOLLANDIA) {
        const spaces = this.board.spaces.filter(Board.ownedBy(player));
        const [inside, outside] = partition(spaces, ((space) => space.spaceType === SpaceType.DEFLECTION_ZONE));
        player.withinDeflectionZone = inside.length > 0 && outside.length === 0;
      }
    } else {
      // This still applies during the solar phase, but only rewards the
      // bonus for tile owners.
      AresHandler.ifAres(this, () => {
        AresHandler.earnAdjacencyBonuses(player, space);
      });
      space.player = undefined;
    }

    // Clear out underworld components.
    UnderworldExpansion.onTilePlaced(this, space);

    this.triggerTilePlaced(player, space);

    // Sedimentary Rocks (Rob Antilles): 3 M€ for placing a city on a Sediment tile.
    if (initialTileType === TileType.SEDIMENT && CITY_TILES.has(tile.tileType)) {
      player.stock.add(Resource.MEGACREDITS, 3, {log: true});
    }

    if (initialTileType !== undefined) {
      AresHandler.ifAres(this, () => {
        AresHandler.grantBonusForRemovingHazard(player, initialTileType);
      });
    }
  }

  /** Runs every card's "when a tile is placed" effect for a tile `player` placed on `space`. */
  public triggerTilePlaced(player: IPlayer, space: Space): void {
    this.triggerForAllCards((p, c) => {
      // French Open: Thieves' Guild doubles the effect of the card it holds.
      for (let i = 0; i < FrenchOpen.effectMultiplier(p, c); i++) {
        c.onTilePlaced?.(p, player, space, BoardType.MARS);
      }
    });
  }

  public triggerForAllCards(f: (cardOwner: IPlayer, card: ICard) => void) {
    for (const p of this.playersInGenerationOrder) {
      for (const playedCard of p.tableau) {
        f(p, playedCard);
      }
    }
  }

  public grantPlacementBonuses(player: IPlayer, space: Space, options?: PlacementBonusOptions) {
    // Epic Corporations: Moar gains 1 more of the resources a tile on Mars gives it.
    const moar = space.spaceType === SpaceType.COLONY ? undefined : EpicHooks.moarBefore(player);
    this.grantPlacementBonusesInner(player, space, options);
    EpicHooks.moarAfter(player, moar);
  }

  private grantPlacementBonusesInner(player: IPlayer, space: Space, options?: PlacementBonusOptions) {
    const coveringHazard = options?.coveringHazard === true;
    // Epic Corporations: Archi-Tech takes the bonus of areas next to its marked areas.
    const recipient = coveringHazard || space.spaceType === SpaceType.COLONY ? player : EpicHooks.placementBonusRecipient(player, space);
    // Some bonuses cost M€ (e.g. the ocean on Hellas). On top of a tile, a player who can't pay goes without.
    const unaffordable = options?.skipUnaffordable === true && !MarsBoard.canAffordPlacementBonuses(recipient, space);
    const spaceBonuses = coveringHazard || unaffordable ? [] : space.bonus;
    if (unaffordable) {
      this.log('${0} could not pay for the placement bonus', (b) => b.player(recipient));
    } else if (!coveringHazard) {
      this.grantSpaceBonusesAsPlacement(recipient, space);
      // Postludes: Amusement Park doubles the bonus of the spaces around it.
      if (Postludes.doublesPlacementBonus(player, space)) {
        this.log('${0} gained the placement bonus twice next to ${1}', (b) => b.player(recipient).cardName(CardName.AMUSEMENT_PARK));
        this.grantSpaceBonusesAsPlacement(recipient, space);
      }
    }

    const adjacentOceanCount = this.board.getAdjacentSpaces(space).filter(Board.isOceanSpace).length;
    const oceanAdjacencyBonus = adjacentOceanCount * player.oceanBonus;
    if (oceanAdjacencyBonus > 0) {
      player.stock.add(Resource.MEGACREDITS, oceanAdjacencyBonus);
      this.log('${0} gained ${1}:r:mc: from ${2} ocean(s)', (b) => b.player(player).number(oceanAdjacencyBonus).number(adjacentOceanCount));
    }

    if (recipient === player) {
      Eternity.onPlacementBonus(player, spaceBonuses, oceanAdjacencyBonus);
    } else {
      Eternity.onPlacementBonus(recipient, spaceBonuses);
      Eternity.onPlacementBonus(player, [], oceanAdjacencyBonus);
    }
  }

  /**
   * Domes and Wilderness: an upgrade is a new tile on top of an existing city or greenery, so it collects
   * the same bonuses as any tile placed there: the area's printed bonus, the ocean adjacency bonus, and
   * the adjacency bonuses of neighboring tiles. (It pays no adjacency or hazard costs.)
   */
  public grantUpgradeBonuses(player: IPlayer, space: Space): void {
    removeLaidBonuses(space);
    if (Eternity.skipNextSpaceBonus) {
      Eternity.skipNextSpaceBonus = false;
    } else {
      this.grantPlacementBonuses(player, space, {skipUnaffordable: true});
    }
    this.grantTilePlacementBonuses(player, space, space.player === player && player.tableau.has(CardName.ARCADIAN_COMMUNITIES));
  }

  /**
   * Postludes: a postlude is a new tile on top of a city, greenery or ocean, so it collects the area's bonus,
   * the ocean adjacency bonus and the adjacency bonuses of neighboring tiles.
   *
   * It isn't a city, greenery or ocean being placed, so party policies and cards that react to those do nothing.
   */
  public grantPostludeBonuses(player: IPlayer, space: Space): void {
    removeLaidBonuses(space);
    this.grantPlacementBonuses(player, space, {skipUnaffordable: true});
    this.grantNeighborBonuses(player, space);
  }

  /**
   * Bonuses that only apply when a tile is actually placed.
   *
   * Mars Nomads moves a token rather than placing a tile, so it collects the placement
   * bonuses above without these.
   */
  private grantTilePlacementBonuses(player: IPlayer, space: Space, arcadianCommunityBonus: boolean) {
    // TODO(kberg): these might not apply for some bonuses, e.g. Frontier Town.
    // https://boardgamegeek.com/thread/3344366/article/44658730#44658730
    this.grantNeighborBonuses(player, space);

    TurmoilHandler.resolveTilePlacementBonuses(player, space.spaceType);
    GigaHooks.onTilePlaced(player, space);

    if (arcadianCommunityBonus) {
      this.defer(new GainResourcesDeferred(player, Resource.MEGACREDITS, {count: 3}));
    }

    if (space.undergroundResources === 'place6mc') {
      this.defer(new GainResourcesDeferred(player, Resource.MEGACREDITS, {count: 6}));
    }
  }

  /** Gives `player` the adjacency bonuses of the tiles around `space`. */
  public grantNeighborBonuses(player: IPlayer, space: Space): void {
    if (this.gameOptions.expansions.ares) {
      AresHandler.earnAdjacencyBonuses(player, space);
    } else {
      // Rob Antilles special tiles and Deimos Down carry adjacency bonuses even without Ares.
      AresHandler.earnAdjacencyBonuses(player, space, {onlyTiles: ADJACENCY_TILES_WITHOUT_ARES});
    }
    Postludes.onTilePlaced(player, space);
    Mercury.onTilePlaced(player, space);
  }

  public simpleAddTile(player: IPlayer, space: Space, tile: Tile) {
    // Legacy of Mars: oceans placed below the melting point are glaciers.
    if (tile.tileType === TileType.OCEAN && Glaciers.placesFrozen(this, space)) {
      tile = {...tile, frozen: true};
    }
    space.tile = tile;
    if (tile.tileType === TileType.OCEAN) {
      space.player = undefined;
    } else {
      space.player = player;
    }
    LogHelper.logTilePlacement(player, space, tile.tileType);
  }

  public grantSpaceBonuses(player: IPlayer, space: Space, onStandardResource?: (resource: Resource) => void) {
    const bonuses = MultiSet.from(space.bonus);
    bonuses.forEachMultiplicity((count: number, bonus: SpaceBonus) => {
      this.grantSpaceBonus(player, bonus, count, onStandardResource, space);
    });
  }

  public grantSpaceBonusesAsPlacement(player: IPlayer, space: Space) {
    this.grantSpaceBonuses(player, space, (resource) => {
      this.triggerForAllCards((p, c) => c.onStandardResourcePlacementBonus?.(p, player, space, resource));
    });
  }

  public grantSpaceBonus(player: IPlayer, spaceBonus: SpaceBonus, count: number = 1, onStandardResource?: (resource: Resource) => void, space?: Space) {
    switch (spaceBonus) {
    case SpaceBonus.DRAW_CARD:
      player.drawCard(count);
      break;
    case SpaceBonus.PLANT:
      player.stock.add(Resource.PLANTS, count, {log: true});
      break;
    case SpaceBonus.STEEL:
      player.stock.add(Resource.STEEL, count, {log: true});
      break;
    case SpaceBonus.TITANIUM:
      player.stock.add(Resource.TITANIUM, count, {log: true});
      break;
    case SpaceBonus.HEAT:
      player.stock.add(Resource.HEAT, count, {log: true});
      break;
    case SpaceBonus.OCEAN:
      // Hellas special requirements ocean tile
      if (this.canAddOcean()) {
        this.defer(new SelectPaymentDeferred(player, this.board.oceanBonusCost(space), {title: 'Select how to pay for placement bonus ocean'}))
          .andThen(() => {
            this.defer(new PlaceOceanTile(player, {title: 'Select space for ocean from placement bonus'}));
            return undefined;
          });
      }
      break;
    case SpaceBonus.MICROBE:
      this.defer(new AddResourcesToCard(player, CardResource.MICROBE, {count: count}));
      break;
    case SpaceBonus.ANIMAL:
      this.defer(new AddResourcesToCard(player, CardResource.ANIMAL, {count: count}));
      break;
    case SpaceBonus.DATA:
      this.defer(new AddResourcesToCard(player, CardResource.DATA, {count: count}));
      break;
    case SpaceBonus.ENERGY_PRODUCTION:
      player.production.add(Resource.ENERGY, count, {log: true});
      break;
    case SpaceBonus.SCIENCE:
      this.defer(new AddResourcesToCard(player, CardResource.SCIENCE, {count: count}));
      break;
    case SpaceBonus.TEMPERATURE:
      if (this.getTemperature() < this.max.temperature) {
        this.defer(new SelectPaymentDeferred(
          player,
          constants.VASTITAS_BOREALIS_NOVA_BONUS_TEMPERATURE_COST,
          {title: 'Select how to pay for placement bonus temperature'}))
          .andThen(() => this.increaseTemperature(player, 1));
      }
      break;
    case SpaceBonus.ENERGY:
      player.stock.add(Resource.ENERGY, count, {log: true});
      break;
    case SpaceBonus.ASTEROID:
      this.defer(new AddResourcesToCard(player, CardResource.ASTEROID, {count: count}));
      break;
    case SpaceBonus.DELEGATE:
      if (this.turmoil) {
        this.defer(new SendDelegateToArea(player, undefined, {count}));
      }
      break;
    case SpaceBonus.COLONY:
      this.defer(new SelectPaymentDeferred(
        player,
        constants.TERRA_CIMMERIA_COLONY_COST,
        {title: 'Select how to pay for building a colony'}))
        .andThen(() => this.defer(new BuildColony(player)));
      break;
    case SpaceBonus.HEAT_PRODUCTION:
      player.production.add(Resource.HEAT, count, {log: true});
      break;
    case SpaceBonus.INCENTIVE_5MC:
      player.stock.add(Resource.MEGACREDITS, 5 * count, {log: true});
      break;
    case SpaceBonus.MEGACREDITS:
      player.stock.add(Resource.MEGACREDITS, count, {log: true});
      break;
    case SpaceBonus.STANDARD_RESOURCE: {
      const gainStandardResource = (resource: Resource) => {
        player.stock.add(resource, 1, {log: true});
        onStandardResource?.(resource);
        return undefined;
      };
      if (player.lastCardPlayed) {
        const lastCardPlayed = player.tableau.get(player.lastCardPlayed);
        // Mining cards treat this bonus as the steel or titanium production the player chose.
        if (lastCardPlayed instanceof MiningCard) {
          const miningResource = lastCardPlayed.bonusResource?.[0];
          if (miningResource !== undefined) {
            gainStandardResource(miningResource);
            break;
          }
        }
      }

      // Industries can stack several of these on one space, so each one asks separately.
      for (let i = 0; i < count; i++) {
        player.defer(new SelectResource('Select a standard resource to gain')
          .andThen(gainStandardResource));
      }
      break;
    }
    default:
      throw new Error('Unhandled space bonus ' + spaceBonus + '. Report this exact error, please.');
    }
  }

  public addGreenery(
    player: IPlayer, space: Space,
    shouldRaiseOxygen: boolean = true): undefined {
    // Crises (Blight): no greenery, and so no oxygen from it.
    if (Crises.skipTile(player, ['greenery'])) {
      return undefined;
    }
    Eternity.whilePlacing(player, space, () => {
      this.addTile(player, space, {
        tileType: TileType.GREENERY,
      });
      // Turmoil Greens ruling policy
      PartyHooks.applyGreensRulingPolicy(player, space);
    });

    if (shouldRaiseOxygen) {
      this.increaseOxygenLevel(player, 1);
    }
    return undefined;
  }

  public addCity(
    player: IPlayer, space: Space,
    cardName: CardName | undefined = undefined): void {
    this.addTile(player, space, {
      tileType: TileType.CITY,
      card: cardName,
    });
  }

  public canAddOcean(): boolean {
    return this.board.getOceanSpaces().length < this.max.oceans;
  }

  public canRemoveOcean(): boolean {
    const count = this.board.getOceanSpaces().length;
    return count > 0 && count < this.max.oceans;
  }

  public addOcean(player: IPlayer, space: Space): void {
    // Crises (Global Cooling): no ocean tile, and so no TR from it.
    if (Crises.skipTile(player, ['ocean'])) {
      return;
    }
    // Legacy of Mars, Ganymede and Medea: no ocean track; the ocean's substitute goes there instead.
    if (Glaciers.replacesOceans(this)) {
      Glaciers.placeSubstituteOcean(player, space);
      return;
    }
    if (this.canAddOcean() === false) {
      // Extended global parameters option, or Aquarin Ent. (Epic Corporations): oceans past the maximum
      // still go on the board, with no global parameter or TR gain.
      if (ExtendedGlobalParameters.oceansPastMax(player)) {
        this.addTile(player, space, {tileType: TileType.OCEAN});
        this.log('${0} placed an extra ocean (the required oceans are all on the board, so no TR)', (b) => b.player(player));
      }
      return;
    }

    this.addTile(player, space, {tileType: TileType.OCEAN});

    if (this.phase !== Phase.SOLAR) {
      TurmoilHandler.onGlobalParameterIncrease(player, GlobalParameter.OCEANS);
      player.onGlobalParameterIncrease(GlobalParameter.OCEANS, 1);
      player.increaseTerraformRating();
    }
    AresHandler.ifAres(this, (aresData) => {
      AresHandler.onOceanPlaced(aresData, player);
    });
  }

  public removeTile(spaceId: SpaceId): void {
    const space = this.board.getSpaceOrThrow(spaceId);
    space.tile = undefined;
    space.player = undefined;
  }

  /**
   * Returns the Player holding this card, or throws.
   */
  public getCardPlayerOrThrow(name: CardName): IPlayer {
    const player = this.getCardPlayerOrUndefined(name);
    if (player === undefined) {
      throw new Error(`No player has played ${name}`);
    }
    return player;
  }

  /**
   * Returns the Player holding this card, or returns undefined.
   */
  public getCardPlayerOrUndefined(name: CardName): IPlayer | undefined {
    return this.players.find((player) => player.tableau.has(name));
  }

  private potentiallyChangeFirstPlayer() {
    for (const player of this.players) {
      // Check cards player has in hand
      for (const card of [...player.preludeCardsInHand, ...player.cardsInHand]) {
        if (card.name === CardName.THE_NEW_SPACE_RACE) {
          this.log(
            '${0} has ${1}, which is played before any other Prelude and makes them first player.',
            (b) => b.player(player).card(card));
          player.playCard(card);
        }
      }
    }
  }

  private computeStandardProjects(): Array<IStandardProjectCard> {
    const gameOptions = this.gameOptions;
    const venusPhase2 = gameOptions.expansions.venusphase2 === true && gameOptions.expansions.venus === true;
    return new GameCards(gameOptions)
      .getStandardProjects()
      .filter((card) => {
        switch (card.name) {
        // Selling patents and postludes aren't displayed as cards. They are their own options in the action menu.
        case CardName.SELL_PATENTS_STANDARD_PROJECT:
        case CardName.SELL_POSTLUDES_STANDARD_PROJECT:
          return false;
          // For buffer gas, show ONLY IF in solo AND 63TR mode
        case CardName.BUFFER_GAS_STANDARD_PROJECT:
          return this.isSoloMode() && gameOptions.soloTR;
        // With Venus Phase 2 there's no Air Scrapping: players raise Venus by building on it (its own standard
        // projects). Leo, 2026-12-16.
        case CardName.AIR_SCRAPPING_STANDARD_PROJECT:
          return !venusPhase2 && (gameOptions.altVenusBoard === false || isVenusPhase2Track(gameOptions));
        case CardName.AIR_SCRAPPING_STANDARD_PROJECT_VARIANT:
          return !venusPhase2 && gameOptions.altVenusBoard === true && !isVenusPhase2Track(gameOptions);
        case CardName.MOON_HABITAT_STANDARD_PROJECT_VARIANT_2:
        case CardName.MOON_MINE_STANDARD_PROJECT_VARIANT_2:
        case CardName.MOON_ROAD_STANDARD_PROJECT_VARIANT_2:
          return gameOptions.moonStandardProjectVariant === true;
        case CardName.MOON_HABITAT_STANDARD_PROJECT_VARIANT_1:
        case CardName.MOON_MINE_STANDARD_PROJECT_VARIANT_1:
        case CardName.MOON_ROAD_STANDARD_PROJECT_VARIANT_1:
          return gameOptions.moonStandardProjectVariant1 === true;
        case CardName.TRADE_FLEET_STANDARD_PROJECT:
          return gameOptions.expansions.colonies === true && gameOptions.coloniesTradeFleetProject === true;
        case CardName.FLOATING_ARRAY_STANDARD_PROJECT:
        case CardName.GAS_MINE_STANDARD_PROJECT:
        case CardName.CLOUD_CITY_STANDARD_PROJECT:
          return gameOptions.expansions.venusphase2 === true && gameOptions.expansions.venus === true;
        case CardName.EXCAVATE_STANDARD_PROJECT:
          return gameOptions.expansions.underworld === true;
        // The Legacy of Mars boards: their own standard projects, and the ones their boards leave out.
        case CardName.RADIATION_PROTECTION_STANDARD_PROJECT:
          return this.max.radiation !== undefined;
        case CardName.TITANIUM_MINING_AREA_STANDARD_PROJECT:
        case CardName.MOHOLE_STANDARD_PROJECT:
          return gameOptions.boardName === BoardName.LEGACY_MEDEA;
        case CardName.PROTECTION_STANDARD_PROJECT:
          return gameOptions.boardName === BoardName.LEGACY_PROXIMA;
        case CardName.ASTEROID_STANDARD_PROJECT:
          return gameOptions.boardName !== BoardName.LEGACY_MEDEA && gameOptions.boardName !== BoardName.LEGACY_PROXIMA;
        case CardName.AQUIFER_STANDARD_PROJECT:
          return this.max.oceans > 0;
        case CardName.COLLUSION_STANDARD_PROJECT:
          return gameOptions.expansions.underworld === true && gameOptions.expansions.turmoil === true;
        default:
          return true;
        }
      })
      .toSorted(byKey('cost'));
  }

  public log(message: string, f?: (builder: LogMessageBuilder) => void, options?: {reservedFor?: IPlayer}) {
    const builder = new LogMessageBuilder(message);
    f?.(builder);
    const logMessage = builder.build();
    logMessage.playerId = options?.reservedFor?.id;
    this.gameLog.push(logMessage);
    this.gameAge++;
  }

  public discardForCost(cardCount: number, toPlace?: TileType) {
    // This method uses drawNOrThrow, which means if there are really no more cards, it breaks the game.
    // I predict it will be an exceedingly rare problem.
    const cards = this.projectDeck.drawNOrThrow(this, cardCount);
    this.projectDeck.discard(...cards);
    const cost = sum(cards.map((card) => card.cost));
    if (toPlace !== undefined) {
      this.log('Drew and discarded ${0} to place a ${1}', (b) => b.cards(cards, {cost: true}).tileType(toPlace));
    } else {
      this.log('Drew and discarded ${0}', (b) => b.cards(cards, {cost: true}));
    }
    return cost;
  }

  public expectedPurgeTimeMs(): number {
    if (this.createdTime.getTime() === 0) {
      return 0;
    }
    const days = stringToNumber(process.env.MAX_GAME_DAYS, 10);
    return addDays(this.createdTime, days).getTime();
  }

  public static deserialize(d: SerializedGame): Game {
    const gameOptions = d.gameOptions;
    gameOptions.boardName = normalizeBoardName(gameOptions.boardName);
    if (gameOptions.escapeVelocity !== undefined) {
      gameOptions.escapeVelocity = sanitizeEscapeVelocityOptions(gameOptions.escapeVelocity);
    }
    migrateExtendedGlobalParameters(gameOptions);
    // TODO(kberg): Remove after 2027-02-01
    // Older games store the boolean showOtherPlayersVP instead of showVP.
    const legacyOptions: GameOptions & {showOtherPlayersVP?: boolean} = gameOptions;
    if (!isShowVP(legacyOptions.showVP)) {
      gameOptions.showVP = showVPFromLegacy(legacyOptions.showOtherPlayersVP);
    }
    delete legacyOptions.showOtherPlayersVP;
    const players = d.players.map((element) => Player.deserialize(element));
    // MarsBot isn't serialized with the players, so it is recreated from the game id.
    const marsBotPlayer = gameOptions.automa ? AutomaGameSetup.createMarsBotPlayer(d.id) : undefined;
    const board = GameSetup.deserializeBoard(marsBotPlayer === undefined ? players : [...players, marsBotPlayer], gameOptions, d);

    let rng: GameRandom;
    if (d.rng !== undefined) {
      rng = deserializeRandom(d.rng);
    } else if (d.seed !== undefined) {
      // TODO(ignac8): Remove the SeededRandom fallback for old saves after 2027-01-01.
      rng = new SeededRandom(d.seed, d.currentSeed);
    } else {
      throw new Error(`Game ${d.id} has neither rng nor seed`);
    }

    const projectDeck = ProjectDeck.deserialize(d.projectDeck, rng);
    const corporationDeck = CorporationDeck.deserialize(d.corporationDeck, rng);
    const preludeDeck = PreludeDeck.deserialize(d.preludeDeck, rng);

    const ceoDeck = CeoDeck.deserialize(d.ceoDeck, rng);

    const game = new Game(d.id, d.name, players, marsBotPlayer, d.first, d.activePlayer, d.spectatorId, gameOptions, rng, board, projectDeck, corporationDeck, preludeDeck, ceoDeck, d.tags);
    game.resettable = true;
    if (gameOptions.expansions.postludes && d.postludes !== undefined) {
      game.postludes = Postludes.deserialize(d.postludes, rng);
      Postludes.attach(game);
    }
    if (gameOptions.expansions.highorbit && d.highOrbit !== undefined) {
      game.highOrbit = HighOrbit.deserialize(d.highOrbit);
      HighOrbit.attach(game);
    }
    if (gameOptions.expansions.mercury && d.mercury !== undefined) {
      game.mercury = deserializeMercury(d.mercury, rng);
    }
    game.spectatorId = d.spectatorId;
    game.createdTime = new Date(d.createdTimeMs);

    const milestones: Array<IMilestone> = [];
    d.milestones.forEach((milestoneName) => {
      milestoneName = maybeRenamedMilestone(milestoneName);
      const milestone = milestoneManifest.create(milestoneName);
      if (milestone !== undefined) {
        milestones.push(milestone);
      }
    });

    game.milestones = milestones;
    game.claimedMilestones = deserializeClaimedMilestones(d.claimedMilestones, game.playersPlusMarsBot, milestones);

    const awards: Array<IAward> = [];
    d.awards.forEach((awardName) => {
      awardName = maybeRenamedAward(awardName);
      const award = awardManifest.create(awardName);
      if (award !== undefined) {
        awards.push(award);
      }
    });

    game.awards = awards;
    game.fundedAwards = deserializeFundedAwards(d.fundedAwards, game.playersPlusMarsBot, awards);

    if (gameOptions.expansions.ares) {
      game.aresData = d.aresData;
    }
    // Reload colonies elements if needed
    if (gameOptions.expansions.colonies) {
      game.colonies = ColonyDeserializer.deserializeAndFilter(d.colonies);
      const colonyDealer = new ColonyDealer(rng, gameOptions);
      colonyDealer.restore(game.colonies);
      game.discardedColonies = colonyDealer.discardedColonies;
    }

    // Reload turmoil elements if needed
    if (d.turmoil && gameOptions.expansions.turmoil) {
      game.turmoil = Turmoil.deserialize(d.turmoil, game.playersPlusMarsBot, game.rng);
    }

    // Reload moon elements if needed
    if (d.moonData !== undefined && gameOptions.expansions.moon === true) {
      game.moonData = MoonData.deserialize(d.moonData, players);
    }

    if (d.venusMapData !== undefined && gameOptions.expansions.venusphase2 === true) {
      game.venusMapData = VenusMapData.deserialize(d.venusMapData, players);
      game.board.venusMap = game.venusMapData.board;
    }

    if (d.pathfindersData !== undefined && gameOptions.expansions.pathfinders === true) {
      game.pathfindersData = PathfindersData.deserialize(d.pathfindersData);
    }

    if (d.underworldData !== undefined) {
      game.underworldData = d.underworldData;
    }
    game.passedPlayers = new Set<PlayerId>(d.passedPlayers);
    game.lastPassOrder = d.lastPassOrder ?? [];
    game.turnOrderBase = d.turnOrderBase ?? [];
    game.computeGenerationOrder();
    game.donePlayers = new Set<PlayerId>(d.donePlayers);
    game.researchedPlayers = new Set<PlayerId>(d.researchedPlayers);

    game.lastSaveId = d.lastSaveId;
    game.clonedGamedId = d.clonedGamedId;
    game.gameAge = d.gameAge;
    game.gameLog = d.gameLog;
    game.generation = d.generation;
    game.phase = d.phase;
    game.oxygenLevel = d.oxygenLevel;
    game.undoCount = d.undoCount ?? 0;
    game.temperature = d.temperature;
    game.venusScaleLevel = d.venusScaleLevel;
    game.activePlayer = game.getPlayerById(d.activePlayer);
    game.draftRound = d.draftRound;
    game.initialDraftIteration = d.initialDraftIteration;
    game.someoneHasRemovedOtherPlayersPlants = d.someoneHasRemovedOtherPlayersPlants;
    game.syndicatePirateRaider = d.syndicatePirateRaider;
    game.gagarinBase = d.gagarinBase;
    // TODO(kberg): Remove after 2028-01-01
    // Cathedrals can sit on space colony cities, whose ids used to lack the leading 'c'.
    game.stJosephCathedrals = d.stJosephCathedrals.map((id) => board.spaces.some((space) => space.id === id) ? id : `c${id}` as SpaceId);
    game.nomadSpace = d.nomadSpace;
    game.tradeEmbargo = d.tradeEmbargo ?? false;
    game.contamination = d.contamination ?? 0;
    game.meltCount = d.meltCount ?? 0;
    game.radiation = d.radiation ?? game.max.radiation?.min ?? 0;
    game.orbitVisits = d.orbitVisits ?? {};
    game.orbitPositions = d.orbitPositions ?? {};
    game.beholdTheEmperor = d.beholdTheEmperor ?? false;
    game.globalsPerGeneration = d.globalsPerGeneration;
    game.verminInEffect = d.verminInEffect;
    game.exploitationOfVenusInEffect = d.exploitationOfVenusInEffect;
    // Still in Draft or Research of generation 1
    if (game.generation === 1 && game.turmoil?.partyDraft !== undefined) {
      // Giga Turmoil: still choosing parties.
      restorePartyDraft(game, () => game.playPickedCorporations());
    } else if (game.generation === 1 && players.some((p) => p.playedCards.filter(isICorporationCard).length === 0)) {
      if (game.phase === Phase.INITIALDRAFTING) {
        switch (game.initialDraftIteration) {
        case 1:
        case 2:
          newInitialDraft(game).restoreDraft();
          break;
        case 3:
          newPreludeDraft(game).restoreDraft();
          break;
        case 4:
          newCEOsDraft(game).restoreDraft();
        }
      } else {
        game.gotoInitialResearchPhase();
      }
    } else if (game.phase === Phase.DRAFTING) {
      newStandardDraft(game).restoreDraft();
    } else if (game.phase === Phase.RESEARCH) {
      game.gotoResearchPhase();
    } else if (game.phase === Phase.PRODUCTION) {
      if (game.gameIsOver() && game.isDoneWithFinalProduction()) {
        game.takeNextFinalGreeneryAction();
      }
    } else if (game.phase === Phase.END) {
      // There's nowhere that we need to go for end game.
    } else {
      // We should be in ACTION phase, let's prompt the active player for actions
      game.activePlayer.takeAction();
    }

    if (game.phase === Phase.END && !Simulation.active) {
      GameLoader.getInstance().mark(game.id);
    }
    return game;
  }

  public logIllegalState(description: string, metadata: {}) {
    const gameMetadata = {
      gameId: this.id,
      lastSaveId: this.lastSaveId,
      logAge: this.gameLog.length,
      currentPlayer: this.activePlayer.id,

      metadata: metadata,
    };
    console.warn('Illegal state: ' + description, JSON.stringify(gameMetadata, null, ' '));
  }

  public getActionCount() {
    return sum(this.players.map((p) => p.actionsTakenThisGame));
  }
}
