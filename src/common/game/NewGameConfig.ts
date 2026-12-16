import {BoardName} from '../boards/BoardName';
import {CardName} from '../cards/CardName';
import {ColonyName} from '../colonies/ColonyName';
import {Color} from '../Color';
import {RandomMAOptionType} from '../ma/RandomMAOptionType';
import {AgendaStyle} from '../turmoil/Types';
import {GameId} from '../Types';
import {Expansions} from '../cards/GameModule';
import {CustomMA} from '../ma/CustomMA';
import {ShowVP} from './ShowVP';

/** How a bot seat plays. Both weigh their options; easy looks at fewer of them and misjudges them more. */
export const BOT_DIFFICULTIES = ['easy', 'medium'] as const;
export type BotDifficulty = typeof BOT_DIFFICULTIES[number];

export interface NewPlayerModel {
  name: string;
  color: Color;
  beginner: boolean;
  handicap: number;
  first: boolean;
  /** A computer plays this seat. Optional so older saved configs still load. */
  /** Set when the seat is played by the server. */
  botDifficulty?: BotDifficulty;
}

export type EscapeVelocityOptions = {
  /** Time in minutes a player has to complete a game. */
  thresholdMinutes: number;
  /** Number of seconds a player gets back with every action. */
  bonusSectionsPerAction: number;
  /** Period in minutes after `escapeVelocityThreshold` after which player loses `escapeVelocityPenalty` VP. */
  penaltyPeriodMinutes: number;
  /** VP a player loses for every `escapeVelocityPeriod` minutes after `escapeVelocityThreshold`. */
  penaltyVPPerPeriod: number;
};

/**
 * Like GameOptions, but the data structure sent from the new game page.
 */
export type NewGameConfig = {
  players: Array<NewPlayerModel>;
  expansions: Expansions,
  boards: Array<BoardName>;
  seed: number;
  randomFirstPlayer: boolean;

  // boardName: BoardName;
  clonedGamedId: GameId | undefined;

  // Configuration
  undoOption: boolean;
  showTimers: boolean;
  fastModeOption: boolean;
  showVP: ShowVP;

  // Extensions
  // aresHazards: boolean;
  aresExtremeVariant: boolean;
  politicalAgendasExtension: AgendaStyle;
  gigaTurmoil: boolean;
  crises?: boolean;
  /** Extra oceans (Epic variant): oceans past the maximum, with no TR. */
  extraOceans?: boolean;
  /** Heat as M€ at max temperature (Epic variant). */
  heatAtMaxTemperature?: boolean;
  /** @deprecated The old combined option: turns on both extraOceans and heatAtMaxTemperature. */
  extendedGlobalParameters?: boolean;
  /** Players' order (Epic variant): turn order follows the order players passed last generation. */
  passOrder?: boolean;
  /** Glaciers (Epic variant), on any map. */
  epicGlaciers?: boolean;
  domesWilderness: boolean;
  individualTracks: boolean;
  solarPhaseOption: boolean;
  removeNegativeGlobalEventsOption: boolean;
  modularMA: boolean;

  // Variants
  draftVariant: boolean;
  initialDraft: boolean; // initialDraftVariant: boolean;
  preludeDraftVariant: boolean;
  ceosDraftVariant: boolean;
  startingCorporations: number;
  shuffleMapOption: boolean;
  randomMA: RandomMAOptionType;
  includeFanMA: boolean,
  soloTR: boolean; // Solo victory by getting TR 63 by game end
  customCorporationsList: ReadonlyArray<CardName>;
  bannedCards: ReadonlyArray<CardName>;
  includedCards: ReadonlyArray<CardName>;
  customColoniesList: ReadonlyArray<ColonyName>;
  customPreludes: ReadonlyArray<CardName>;
  requiresMoonTrackCompletion: boolean; // Moon must be completed to end the game
  requiresVenusTrackCompletion: boolean; // Venus must be completed to end the game
  moonStandardProjectVariant: boolean;
  moonStandardProjectVariant1: boolean;
  coloniesTradeFleetProject: boolean;
  altVenusBoard: boolean;
  // Nuclear (GIGA). Optional so older saved configs still load.
  altContaminationTrack?: boolean;
  escapeVelocity: EscapeVelocityOptions | undefined;
  twoCorpsVariant: boolean;
  /** Merger+2P. Optional so older saved configs still load. */
  mergerPlus2P?: boolean;
  customCeos: ReadonlyArray<CardName>;
  startingCeos: number;
  startingPreludes: number;
  customMA?: CustomMA;
}
