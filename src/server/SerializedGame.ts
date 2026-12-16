import {OrbitPlanet} from '../common/boards/orbit';
import {SerializedPostludes} from './postludes/Postludes';
import {SerializedHighOrbit} from './highOrbit/HighOrbit';
import {SerializedMercury} from './mercury/Mercury';
import {SerializedVenusMapData} from './venus2/VenusMapData';
import {Phase} from '../common/Phase';
import {SerializedRandom} from '../common/utils/Random';
import {SerializedClaimedMilestone} from './milestones/ClaimedMilestone';
import {SerializedFundedAward} from './awards/FundedAward';
import {DeferredAction} from './deferredActions/DeferredAction';
import {SerializedColony} from './SerializedColony';
import {SerializedPlayer} from './SerializedPlayer';
import {SerializedTurmoil} from './turmoil/SerializedTurmoil';
import {PlayerId, GameId, SpectatorId, SpaceId} from '../common/Types';
import {GameOptions} from './game/GameOptions';
import {AresData} from '../common/ares/AresData';
import {LogMessage} from '../common/logs/LogMessage';
import {SerializedBoard} from './boards/SerializedBoard';
import {SerializedMoonData} from './moon/SerializedMoonData';
import {SerializedPathfindersData} from './pathfinders/SerializedPathfindersData';
import {SerializedDeck} from './cards/SerializedDeck';
import {UnderworldData} from './underworld/UnderworldData';
import {AwardName} from '../common/ma/AwardName';
import {GlobalParameter} from '../common/GlobalParameter';
import {MilestoneName} from '../common/ma/MilestoneName';
import {Tag} from '../common/cards/Tag';

export type SerializedGame = {
    activePlayer: PlayerId;
    aresData?: AresData;
    awards: Array<AwardName>;
    beholdTheEmperor?: boolean;
    board: SerializedBoard;
    ceoDeck: SerializedDeck;
    postludes?: SerializedPostludes;
    highOrbit?: SerializedHighOrbit;
    mercury?: SerializedMercury;
    // TODO(ignac8): Remove after 2027-01-01, along with the SeededRandom fallback in Game.deserialize.
    /** @deprecated superseded by `rng`; kept to load saves written before `rng` existed. */
    currentSeed?: number;
    claimedMilestones: Array<SerializedClaimedMilestone>;
    clonedGamedId?: string;
    colonies: Array<SerializedColony>;
    corporationDeck: SerializedDeck,
    createdTimeMs: number;
    deferredActions: Array<DeferredAction>;
    donePlayers: Array<PlayerId>;
    draftRound: number;
    exploitationOfVenusInEffect: boolean;
    first: PlayerId;
    /** Players' order variant: the order players passed in the last action phase. */
    lastPassOrder?: Array<PlayerId>;
    /** Players' order variant: the pass order this generation's turn order is built from. */
    turnOrderBase?: Array<PlayerId>;
    fundedAwards: Array<SerializedFundedAward>;
    gagarinBase: Array<SpaceId>;
    gameAge: number;
    gameLog: Array<LogMessage>;
    gameOptions: GameOptions;
    generation: number;
    globalsPerGeneration: Array<Partial<Record<GlobalParameter, number>>>;
    id: GameId;
    initialDraftIteration: number;
    lastSaveId: number;
    milestones: Array<MilestoneName>;
    moonData: SerializedMoonData | undefined;
    venusMapData?: SerializedVenusMapData;
    name: string;
    nomadSpace: SpaceId | undefined;
    pathfindersData: SerializedPathfindersData | undefined;
    oxygenLevel: number;
    passedPlayers: Array<PlayerId>;
    phase: Phase;
    players: Array<SerializedPlayer>;
    preludeDeck: SerializedDeck,
    projectDeck: SerializedDeck,
    researchedPlayers: Array<PlayerId>;
    // TODO(ignac8): Remove after 2027-01-01, along with the SeededRandom fallback in Game.deserialize.
    /** @deprecated superseded by `rng`; kept to load saves written before `rng` existed. */
    seed?: number;
    // TODO(ignac8): Remove '?' after 2027-01-01
    /** The game's random generator. Absent only in saves written before `rng` existed, which carry `seed`/`currentSeed`. */
    rng?: SerializedRandom;
    someoneHasRemovedOtherPlayersPlants: boolean;
    spectatorId: SpectatorId;
    stJosephCathedrals: Array<SpaceId>;
    syndicatePirateRaider: PlayerId | undefined;
    tags: ReadonlyArray<Tag>
    temperature: number;
    tradeEmbargo?: boolean;
    // Nuclear (GIGA) contamination track
    contamination?: number;
    // Legacy of Mars glaciers
    meltCount?: number;
    radiation?: number;
    // Legacy of Mars orbit visits this generation
    orbitVisits?: Partial<Record<OrbitPlanet, PlayerId>>;
    orbitPositions?: Partial<Record<PlayerId, number>>;
    turmoil?: SerializedTurmoil;
    undoCount: number;
    underworldData: UnderworldData;
    venusScaleLevel: number;
    verminInEffect: boolean;
}
