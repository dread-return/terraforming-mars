import {BoardName} from '../../common/boards/BoardName';
import {NewGameConfig} from '../../common/game/NewGameConfig';
import {sanitizeEscapeVelocityOptions} from '../../common/game/escapeVelocity';
import {GameOptions} from './GameOptions';
import {DEFAULT_EXPANSIONS} from '../../common/cards/GameModule';

/**
 * Converts the create-game request into the game's options.
 *
 * Shared by the create-game route and the bot simulator (src/tools/botSim.ts), so the simulator exercises exactly the
 * option mapping real games get.
 */
export function gameOptionsFromConfig(gameReq: NewGameConfig, boardName: BoardName): GameOptions {
  const gigaTurmoil = gameReq.expansions.turmoil === true && gameReq.gigaTurmoil === true;
  const gameOptions: GameOptions = {
    // Venus Phase 2's Venus track replaces the Alt. Venus board.
    altVenusBoard: gameReq.altVenusBoard && !(gameReq.expansions.venusphase2 === true && gameReq.expansions.venus === true),
    altContaminationTrack: gameReq.altContaminationTrack ?? false,
    aresHazards: true, // Not a runtime option.
    aresExtremeVariant: gameReq.aresExtremeVariant,
    automa: false, // No create-game UI yet.
    bannedCards: gameReq.bannedCards,
    boardName: boardName,
    clonedGamedId: gameReq.clonedGamedId,
    expansions: {
      ...DEFAULT_EXPANSIONS,
      ...gameReq.expansions,
      // Venus Phase 2 needs Venus Next.
      venusphase2: gameReq.expansions.venusphase2 === true && gameReq.expansions.venus === true,
    },
    ceosDraftVariant: gameReq.ceosDraftVariant,
    customCeos: gameReq.customCeos,
    customColoniesList: gameReq.customColoniesList,
    customCorporationsList: gameReq.customCorporationsList,
    customMA: gameReq.customMA,
    customPreludes: gameReq.customPreludes,
    draftVariant: gameReq.draftVariant,
    escapeVelocity: gameReq.escapeVelocity === undefined ? undefined : sanitizeEscapeVelocityOptions(gameReq.escapeVelocity),
    fastModeOption: gameReq.fastModeOption,
    includedCards: gameReq.includedCards,
    includeFanMA: gameReq.includeFanMA,
    initialDraftVariant: gameReq.initialDraft,
    modularMA: gameReq.modularMA,
    moonStandardProjectVariant: gameReq.moonStandardProjectVariant,
    moonStandardProjectVariant1: gameReq.moonStandardProjectVariant1,
    coloniesTradeFleetProject: gameReq.coloniesTradeFleetProject === true && gameReq.expansions.colonies,
    // With Giga Turmoil the chairman always chooses the bonus and policy.
    politicalAgendasExtension: gigaTurmoil ? 'Chairman' : gameReq.politicalAgendasExtension,
    gigaTurmoil: gigaTurmoil,
    // Crises (fan mini-expansion): 12 crisis cards mixed into the global events. Needs Turmoil.
    crises: gameReq.expansions.turmoil === true && gameReq.crises === true,
    domesWilderness: gameReq.domesWilderness === true,
    // The old combined option (Extended global parameters) turns on both halves.
    extraOceans: gameReq.extraOceans === true || gameReq.extendedGlobalParameters === true,
    heatAtMaxTemperature: gameReq.heatAtMaxTemperature === true || gameReq.extendedGlobalParameters === true,
    passOrder: gameReq.passOrder === true,
    epicGlaciers: gameReq.epicGlaciers === true,
    // Postludes are gained from the individual tracks, so they turn the tracks on.
    individualTracks: gameReq.individualTracks === true || gameReq.expansions.postludes === true,
    // 5 milestones and 5 awards (6 with Venus Next), like the official game.
    officialMilestoneAwardCount: true,
    preludeDraftVariant: gameReq.preludeDraftVariant,
    randomMA: gameReq.randomMA,
    removeNegativeGlobalEventsOption: gameReq.removeNegativeGlobalEventsOption,
    // This fork always makes finishing Venus and The Moon part of the game end when they're in play.
    requiresMoonTrackCompletion: gameReq.expansions.moon === true,
    requiresVenusTrackCompletion: gameReq.expansions.venus === true,
    showVP: gameReq.showVP,
    showTimers: gameReq.showTimers,
    shuffleMapOption: gameReq.shuffleMapOption,
    solarPhaseOption: gameReq.solarPhaseOption,
    soloTR: gameReq.soloTR,
    startingCeos: gameReq.startingCeos,
    startingCorporations: gameReq.startingCorporations,
    startingPreludes: gameReq.startingPreludes,
    twoCorpsVariant: gameReq.twoCorpsVariant || gameReq.mergerPlus2P === true,
    mergerPlus2P: gameReq.mergerPlus2P ?? false,
    undoOption: gameReq.undoOption,
  };
  return gameOptions;
}
