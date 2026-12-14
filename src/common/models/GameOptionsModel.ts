import {BoardName} from '../boards/BoardName';
import {RandomMAOptionType} from '../ma/RandomMAOptionType';
import {AgendaStyle} from '../turmoil/Types';
import {CardName} from '../cards/CardName';
import {Expansion} from '../cards/GameModule';
import {EscapeVelocityOptions} from '../game/NewGameConfig';
import {ColonyName} from '../colonies/ColonyName';
import {GameId} from '../Types';

export type GameOptionsModel = {
  aresExtremeVariant: boolean,
  altVenusBoard: boolean,
  altContaminationTrack: boolean,
  boardName: BoardName,
  bannedCards: ReadonlyArray<CardName>;
  expansions: Record<Expansion, boolean>,
  draftVariant: boolean,
  escapeVelocity?: EscapeVelocityOptions,
  fastModeOption: boolean,
  includedCards: ReadonlyArray<CardName>;
  includeFanMA: boolean,
  initialDraftVariant: boolean,
  preludeDraftVariant: boolean,
  ceosDraftVariant: boolean,
  politicalAgendasExtension: AgendaStyle,
  gigaTurmoil: boolean,
  crises: boolean,
  extraOceans: boolean,
  heatAtMaxTemperature: boolean,
  passOrder: boolean,
  epicGlaciers: boolean,
  domesWilderness: boolean,
  individualTracks: boolean,
  removeNegativeGlobalEvents: boolean,
  showOtherPlayersVP: boolean,
  showTimers: boolean,
  shuffleMapOption: boolean,
  solarPhaseOption: boolean,
  soloTR: boolean,
  randomMA: RandomMAOptionType,
  requiresMoonTrackCompletion: boolean,
  requiresVenusTrackCompletion: boolean,
  twoCorpsVariant: boolean,
  mergerPlus2P: boolean,
  undoOption: boolean,

  // These are only supplied for the JSON, and
  // some of them can be a bit large.
  aresHazards: boolean,
  clonedGamedId?: GameId,
  customCeos: ReadonlyArray<CardName>;
  customColoniesList: ReadonlyArray<ColonyName>;
  customCorporationsList: ReadonlyArray<CardName>;
  customPreludes: ReadonlyArray<CardName>;
  modularMA: boolean,
  moonStandardProjectVariant: boolean,
  moonStandardProjectVariant1: boolean,
  coloniesTradeFleetProject: boolean,
  startingCeos: number,
  startingCorporations: number,
  startingPreludes: number,
}
