import {Orbit} from '../boards/Orbit';
import {CardModel} from '../../common/models/CardModel';
import {Color} from '../../common/Color';
import {IGame} from '../IGame';
import {GameOptions} from '../game/GameOptions';
import {SimpleGameModel} from '../../common/models/SimpleGameModel';
import {GameOptionsModel} from '../../common/models/GameOptionsModel';
import {Board} from '../boards/Board';
import {Space} from '../boards/Space';
import {IPlayer} from '../IPlayer';
import {PlayerInput} from '../PlayerInput';
import {PlayerInputModel} from '../../common/models/PlayerInputModel';
import {PlayerViewModel, Protection, PublicPlayerModel} from '../../common/models/PlayerModel';
import {SpaceHighlight, SpaceModel} from '../../common/models/SpaceModel';
import {TileType} from '../../common/TileType';
import {Phase} from '../../common/Phase';
import {Resource} from '../../common/Resource';
import {ClaimedMilestoneModel, MilestoneScore} from '../../common/models/ClaimedMilestoneModel';
import {FundedAwardModel, AwardScore} from '../../common/models/FundedAwardModel';
import {getTurmoilModel} from '../models/TurmoilModel';
import {SpectatorModel} from '../../common/models/SpectatorModel';
import {GameModel, OtherDeckSizesModel} from '../../common/models/GameModel';
import {createPathfindersModel} from './PathfindersModel';
import {MoonModel} from '../../common/models/MoonModel';
import {CardName} from '../../common/cards/CardName';
import {AwardScorer} from '../awards/AwardScorer';
import {SpaceId} from '../../common/Types';
import {cardsToModel, coloniesToModel} from './ModelUtils';
import {runId} from '../utils/server-ids';
import {toName} from '../../common/utils/utils';
import {getMilestoneAwardLimits} from '../../common/ma/MilestoneAwardLimits';
import {DomesWilderness} from '../domesWilderness/DomesWilderness';
import {IndividualTracks} from '../individualTracks/IndividualTracks';
import {Mercury} from '../mercury/Mercury';

export class Server {
  public static getSimpleGameModel(game: IGame): SimpleGameModel {
    return {
      activePlayer: game.activePlayer.color,
      id: game.id,
      name: game.name,
      phase: game.phase,
      players: game.playersInGenerationOrder.map((player) => ({
        color: player.color,
        id: player.id,
        name: player.name,
      })),
      spectatorId: game.spectatorId,
      gameOptions: this.getGameOptionsAsModel(game.gameOptions),
      lastSoloGeneration: game.lastSoloGeneration(),
      expectedPurgeTimeMs: game.expectedPurgeTimeMs(),
    };
  }

  private static getOtherDeckSizes(game: IGame): OtherDeckSizesModel {
    const options = game.gameOptions;
    const sizes = (deck: {drawPile: ReadonlyArray<unknown>, discardPile: ReadonlyArray<unknown>}) => ({
      drawPile: deck.drawPile.length,
      discardPile: deck.discardPile.length,
    });
    const dealer = game.turmoil?.globalEventDealer;
    return {
      corporations: sizes(game.corporationDeck),
      preludes: options.preludeExtension ? sizes(game.preludeDeck) : undefined,
      ceos: options.ceoExtension ? sizes(game.ceoDeck) : undefined,
      globalEvents: dealer === undefined ? undefined : {drawPile: dealer.deck.length, discardPile: dealer.discards.length},
    };
  }

  public static getGameModel(game: IGame): GameModel {
    return {
      aresData: game.aresData,
      awards: this.getAwards(game),
      colonies: coloniesToModel(game, game.colonies, false, true),
      deckSize: game.projectDeck.drawPile.length,
      discardPileSize: game.projectDeck.discardPile.length,
      otherDeckSizes: this.getOtherDeckSizes(game),
      discardedColonies: game.discardedColonies.map(toName),
      expectedPurgeTimeMs: game.expectedPurgeTimeMs(),
      gameAge: game.gameAge,
      gameOptions: this.getGameOptionsAsModel(game.gameOptions),
      generation: game.getGeneration(),
      globalsPerGeneration: game.gameIsOver() ? game.globalsPerGeneration : [],
      isSoloModeWin: game.isSoloModeWin(),
      isTerraformed: game.marsIsTerraformed(),
      lastSoloGeneration: game.lastSoloGeneration(),
      milestones: this.getMilestones(game),
      moon: this.getMoonModel(game),
      venusMap: game.venusMapData !== undefined ? {spaces: this.getSpaces(game.venusMapData.board)} : undefined,
      name: game.name,
      oceans: game.board.getOceanSpaces().length,
      oxygenLevel: game.getOxygenLevel(),
      passedPlayers: game.getPassedPlayers(),
      pathfinders: createPathfindersModel(game),
      contamination: game.gameOptions.nuclearExpansion ? game.contamination : undefined,
      orbit: Orbit.model(game),
      radiation: game.max.radiation === undefined ? undefined : game.radiation,
      mercury: Mercury.model(game),
      phase: game.phase,
      spaces: this.getSpaces(game.board, game.gagarinBase, game.stJosephCathedrals, game.nomadSpace, this.jellyfishSpaces(game), this.holidaySpaces(game), this.starbucksSpaces(game), this.railSpaces(game), this.arcSpaces(game)),
      spectatorId: game.spectatorId,
      step: game.lastSaveId,
      temperature: game.getTemperature(),
      tags: game.tags,
      turmoil: getTurmoilModel(game),
      undoCount: game.undoCount,
      venusScaleLevel: game.getVenusScaleLevel(),
    };
  }

  public static getPlayerModel(player: IPlayer): PlayerViewModel {
    const game = player.game;

    const players: Array<PublicPlayerModel> = game.playersInGenerationOrder.map((p) => this.getPlayer(p, p.color === player.color));

    const thisPlayerIndex = players.findIndex((p) => p.color === player.color);
    const thisPlayer: PublicPlayerModel = players[thisPlayerIndex];

    const rv: PlayerViewModel = {
      cardsInHand: cardsToModel(player, player.cardsInHand, {showCalculatedCost: true}),
      ceoCardsInHand: cardsToModel(player, Array.from(player.ceoCardsInHand)),
      dealtCorporationCards: cardsToModel(player, player.dealtCorporationCards),
      dealtPreludeCards: cardsToModel(player, player.dealtPreludeCards),
      dealtCeoCards: cardsToModel(player, player.dealtCeoCards),
      dealtProjectCards: cardsToModel(player, player.dealtProjectCards),
      draftedCards: cardsToModel(player, player.draftedCards, {showCalculatedCost: true}),
      game: this.getGameModel(player.game),
      id: player.id,
      color: player.color,
      runId: runId,
      pickedCorporationCard: player.pickedCorporationCard ? cardsToModel(player, [player.pickedCorporationCard]) : [],
      preludeCardsInHand: cardsToModel(player, player.preludeCardsInHand),
      actCardsInHand: player.actCardsInHand.length > 0 ? cardsToModel(player, player.actCardsInHand) : undefined,
      requestId: player.requestId,
      thisPlayer: thisPlayer,
      waitingFor: this.getWaitingFor(player, player.getWaitingFor()),
      players: players,
      autopass: player.autopass,
    };
    return rv;
  }

  public static getSpectatorModel(game: IGame): SpectatorModel {
    return {
      color: 'neutral',
      id: game.spectatorId,
      game: this.getGameModel(game),
      players: game.playersInGenerationOrder.map((p) => this.getPlayer(p, false)),
      thisPlayer: undefined,
      runId: runId,
    };
  }

  public static getSelfReplicatingRobotsTargetCards(player: IPlayer): Array<CardModel> {
    return player.getSelfReplicatingRobotsTargetCards().map((targetCard) => {
      const model: CardModel = {
        resources: targetCard.resourceCount,
        name: targetCard.name,
        calculatedCost: player.getCardCost(targetCard),
        isSelfReplicatingRobotsCard: true,
      };
      return model;
    });
  }

  public static getMilestones(game: IGame): Array<ClaimedMilestoneModel> {
    const allMilestones = game.milestones;
    const claimedMilestones = game.claimedMilestones;
    const milestoneModels: Array<ClaimedMilestoneModel> = [];

    for (const milestone of allMilestones) {
      const claimed = claimedMilestones.find(
        (m) => m.milestone.name === milestone.name,
      );
      let scores: Array<MilestoneScore> = [];
      // Epic Corporations: Achievement Unlocked can still claim, so scores stay visible while it's in the game.
      const achievement = game.players.some((p) => p.tableau.has(CardName.ACHIEVEMENT_UNLOCKED));
      if ((claimed === undefined || achievement) && (!game.allMilestonesClaimed() || achievement || game.players.some(IndividualTracks.hasExtraClaim))) {
        scores = game.players.map((player) => ({
          color: player.color,
          score: milestone.getScore(player),
          claimable: milestone.canClaim(player),
        }));
      }

      const shared = claimedMilestones
        .filter((m) => m.milestone.name === milestone.name && m !== claimed)
        .map((m) => ({name: m.player.name, color: m.player.color}));
      milestoneModels.push({
        playerName: claimed?.player.name,
        color: claimed?.player.color,
        ...(shared.length > 0 ? {sharedWith: shared} : {}),
        name: milestone.name,
        scores,
      });
    }

    return milestoneModels;
  }

  public static getAwards(game: IGame): Array<FundedAwardModel> {
    const fundedAwards = game.fundedAwards;
    const awardModels: Array<FundedAwardModel> = [];

    for (const award of game.awards) {
      const funded = fundedAwards.find((a) => a.award.name === award.name);
      const scorer = new AwardScorer(game, award);
      let scores: Array<AwardScore> = [];
      if (fundedAwards.length < getMilestoneAwardLimits(game.gameOptions.boardName).maxAwards || funded !== undefined || game.players.some(IndividualTracks.hasExtraClaim)) {
        scores = game.players.map((player) => ({
          color: player.color,
          score: scorer.get(player),
        }));
      }

      awardModels.push({
        playerName: funded?.player.name,
        color: funded?.player.color,
        name: award.name,
        scores: scores,
      });
    }

    return awardModels;
  }

  public static getWaitingFor(
    player: IPlayer,
    waitingFor: PlayerInput | undefined,
  ): PlayerInputModel | undefined {
    if (waitingFor === undefined) {
      return undefined;
    }
    // Only the top-level input's warning reaches the client. Warnings on inputs
    // nested in OrOptions, AndOptions, or SelectInitialCards are not sent.
    const model = waitingFor.toModel(player);
    model.warning = waitingFor.warning;
    return model;
    // showReset: player.game.inputsThisRound > 0 && player.game.resettable === true && player.game.phase === Phase.ACTION,
  }

  /** When the model is for this player, show the VP. Players like seeing their own VP even if the feature is off. */
  public static getPlayer(player: IPlayer, modelIsForThisPlayer: boolean): PublicPlayerModel {
    const game = player.game;
    const useHandicap = game.players.some((p) => p.handicap !== 0);
    const model: PublicPlayerModel = {
      actionsTakenThisRound: player.actionsTakenThisRound,
      actionsTakenThisGame: player.actionsTakenThisGame,
      actionsThisGeneration: Array.from(player.actionsThisGeneration),
      alliedParty: player.alliedParty,
      availableBlueCardActionCount: player.getPlayableActionCards().length,
      cardCost: player.cardCost,
      cardDiscount: player.colonies.cardDiscount,
      cardsInHandNbr: player.cardsInHand.length,
      citiesCount: DomesWilderness.countCities(game.board.getCities(player)),
      coloniesCount: player.getColoniesCount(),
      color: player.color,
      energy: player.energy,
      energyProduction: player.production.energy,
      fleetSize: player.colonies.getFleetSize(),
      handicap: useHandicap ? player.handicap : undefined,
      heat: player.heat,
      heatProduction: player.production.heat,
      id: game.phase === Phase.END ? player.id : undefined,
      influence: game.turmoil?.getInfluence(player) ?? 0,
      isActive: player.id === game.activePlayer.id,
      lastCardPlayed: player.lastCardPlayed,
      megacredits: player.megaCredits,
      megacreditProduction: player.production.megacredits,
      name: player.name,
      needsToDraft: player.needsToDraft,
      needsToResearch: !game.hasResearched(player),
      noTagsCount: player.tags.numberOfCardsWithNoTags(),
      plants: player.plants,
      plantProduction: player.production.plants,
      protectedResources: Server.getResourceProtections(player),
      protectedProduction: Server.getProductionProtections(player),
      tableau: cardsToModel(player, player.tableau.asArray(), {showResources: true}),
      selfReplicatingRobotsCards: Server.getSelfReplicatingRobotsTargetCards(player),
      steel: player.steel,
      steelProduction: player.production.steel,
      steelValue: player.getSteelValue(),
      energyValue: player.energyValue,
      heatAsMegacredits: player.canUseHeatAsMegaCredits,
      tags: player.tags.countAllTags(),
      terraformRating: player.terraformRating,
      timer: player.timer.toModel(),
      titanium: player.titanium,
      titaniumProduction: player.production.titanium,
      titaniumValue: player.getTitaniumValue(),
      tradesThisGeneration: player.colonies.usedTradeFleets,
      underworldData: player.underworldData,
      victoryPointsBreakdown: {
        terraformRating: 0,
        milestones: 0,
        awards: 0,
        greenery: 0,
        city: 0,
        escapeVelocity: 0,
        moonHabitats: 0,
        moonMines: 0,
        moonRoads: 0,
        venusTiles: 0,
        planetaryTracks: 0,
        victoryPoints: 0,
        total: 0,
        detailsCards: [],
        detailsMilestones: [],
        detailsAwards: [],
        detailsPlanetaryTracks: [],
        negativeVP: 0,
      },
      victoryPointsByGeneration: [],
      globalParameterSteps: {},
    };

    if (game.phase === Phase.END || game.isSoloMode() ||
        game.gameOptions.showOtherPlayersVP === true || modelIsForThisPlayer) {
      model.victoryPointsBreakdown = player.getVictoryPoints();
      model.victoryPointsByGeneration = player.victoryPointsByGeneration;
      model.globalParameterSteps = player.globalParameterSteps;
    }

    model.deltaProject = player.deltaProjectData;
    model.individualTracks = player.individualTracksData;
    if (game.mercury !== undefined) {
      model.actCardsInHandNbr = player.actCardsInHand.length;
    }

    return model;
  }

  private static getResourceProtections(player: IPlayer) {
    const protection: Record<Resource, Protection> = {
      megacredits: 'off',
      steel: 'off',
      titanium: 'off',
      plants: 'off',
      energy: 'off',
      heat: 'off',
    };

    if (player.alloysAreProtected()) {
      protection.steel = 'on';
      protection.titanium = 'on';
    }

    if (player.plantsAreProtected()) {
      protection.plants = 'on';
    } else if (player.tableau.has(CardName.BOTANICAL_EXPERIENCE)) {
      protection.plants = 'half';
    }

    return protection;
  }

  private static getProductionProtections(player: IPlayer) {
    const defaultProteection = player.tableau.has(CardName.PRIVATE_SECURITY) ? 'on' : 'off';
    const protection: Record<Resource, Protection> = {
      megacredits: defaultProteection,
      steel: defaultProteection,
      titanium: defaultProteection,
      plants: defaultProteection,
      energy: defaultProteection,
      heat: defaultProteection,
    };

    if (player.alloysAreProtected()) {
      protection.steel = 'on';
      protection.titanium = 'on';
    }

    return protection;
  }

  // Oceans can't be owned so they shouldn't have a color associated with them
  // Land claim can have a color on a space without a tile
  private static getColor(space: Space): Color | undefined {
    if (
      (space.tile === undefined || space.tile.tileType !== TileType.OCEAN) &&
    space.player !== undefined
    ) {
      return space.player.color;
    }
    if (space.tile?.protectedHazard === true) {
      return 'bronze';
    }
    return undefined;
  }

  /** Eternity: the oceans marked by Jellyfish Farms. */
  private static jellyfishSpaces(game: IGame): Array<SpaceId> {
    const result: Array<SpaceId> = [];
    for (const player of game.players) {
      const space = (player.tableau.get(CardName.JELLYFISH_FARMS)?.data as {space?: SpaceId} | undefined)?.space;
      if (space !== undefined) {
        result.push(space);
      }
    }
    return result;
  }

  /** Epic Corporations: the spaces holding Beyond Holidays' 5 M€ tokens. */
  private static holidaySpaces(game: IGame): Array<SpaceId> {
    const result: Array<SpaceId> = [];
    for (const player of game.players) {
      const tokens = (player.tableau.get(CardName.BEYOND_HOLIDAYS)?.data as {tokens?: Array<SpaceId>} | undefined)?.tokens;
      result.push(...(tokens ?? []));
    }
    return result;
  }

  /** Epic Corporations: Starbucks's coffee greeneries and stores. */
  private static starbucksSpaces(game: IGame): {coffee: Array<SpaceId>, stores: Partial<Record<SpaceId, number>>} {
    for (const player of game.players) {
      const data = player.tableau.get(CardName.STARBUCKS)?.data as {coffee?: Array<SpaceId>, stores?: Partial<Record<SpaceId, number>>} | undefined;
      if (data !== undefined) {
        return {coffee: data.coffee ?? [], stores: data.stores ?? {}};
      }
    }
    return {coffee: [], stores: {}};
  }

  /** Epic Corporations: Red Rail Network's rail markers (its own and the ones it gave away). */
  private static railSpaces(game: IGame): Array<SpaceId> {
    const result: Array<SpaceId> = [];
    for (const player of game.players) {
      const data = player.tableau.get(CardName.RED_RAIL_NETWORK)?.data as {rails?: Array<SpaceId>, given?: Array<SpaceId>} | undefined;
      result.push(...(data?.rails ?? []), ...(data?.given ?? []));
    }
    return result;
  }

  /** Epic Corporations: greeneries and oceans with an ARC animal. */
  private static arcSpaces(game: IGame): Array<SpaceId> {
    for (const player of game.players) {
      const data = player.tableau.get(CardName.ARC)?.data as {tiles?: Array<SpaceId>} | undefined;
      if (data !== undefined) {
        return data.tiles ?? [];
      }
    }
    return [];
  }

  private static getSpaces(
    board: Board,
    gagarin: ReadonlyArray<SpaceId> = [],
    cathedrals: ReadonlyArray<SpaceId> = [],
    nomads: SpaceId | undefined = undefined,
    jellyfish: ReadonlyArray<SpaceId> = [],
    holidays: ReadonlyArray<SpaceId> = [],
    starbucks: {coffee: ReadonlyArray<SpaceId>, stores: Partial<Record<SpaceId, number>>} = {coffee: [], stores: {}},
    rails: ReadonlyArray<SpaceId> = [],
    arc: ReadonlyArray<SpaceId> = []): Array<SpaceModel> {
    const noctisCitySpaceId = board.noctisCitySpaceId;

    return board.spaces.map((space) => {
      let highlight: SpaceHighlight = undefined;
      if (space.volcanic) {
        highlight = 'volcanic';
      } else if (noctisCitySpaceId === space.id) {
        highlight = 'noctis';
      }

      const model: SpaceModel = {
        id: space.id,
        spaceType: space.spaceType,
        bonus: space.bonus,
      };
      const a9 = board.A9[space.id];
      if (a9 !== undefined) {
        model.a9 = a9;
      }
      const tileType = space.tile?.tileType;
      if (tileType !== undefined) {
        model.tileType = tileType;
      }
      if (space.tile?.upgrade !== undefined) {
        model.upgrade = space.tile.upgrade;
      }
      if (space.tile?.postlude !== undefined) {
        model.postlude = space.tile.postlude;
      }
      if (space.cube !== undefined) {
        model.cube = space.cube;
      }
      const color = this.getColor(space);
      if (color !== undefined) {
        model.color = color;
      }
      if (highlight !== undefined) {
        model.highlight = highlight;
      }
      if (space.tile?.rotated === true) {
        model.rotated = true;
      }
      if (space.tile?.frozen === true) {
        model.frozen = true;
      }
      const gagarinIndex = gagarin.indexOf(space.id);
      if (gagarinIndex > -1) {
        model.gagarin = gagarinIndex;
      }
      if (cathedrals.includes(space.id)) {
        model.cathedral = true;
      }
      if (space.id === nomads) {
        model.nomads = true;
      }
      if (jellyfish.includes(space.id)) {
        model.jellyfish = true;
      }
      const holiday = holidays.filter((id) => id === space.id).length;
      if (holiday > 0) {
        model.holiday = holiday;
      }
      if (starbucks.coffee.includes(space.id) && space.tile !== undefined) {
        model.coffee = true;
      }
      const stores = starbucks.stores[space.id] ?? 0;
      if (stores > 0) {
        model.starbucks = stores;
      }
      if (rails.includes(space.id) && space.tile === undefined && space.player !== undefined) {
        model.rail = space.player.color;
      }
      if (arc.includes(space.id) && space.tile !== undefined) {
        model.arcAnimal = true;
      }
      if (space.undergroundResources !== undefined) {
        model.undergroundResource = space.undergroundResources;
      }
      if (space.excavator !== undefined) {
        model.excavator = space.excavator.color;
      }
      if (space.coOwner !== undefined) {
        model.coOwner = space.coOwner.color;
      }

      return model;
    });
  }

  public static getGameOptionsAsModel(options: GameOptions): GameOptionsModel {
    return {
      altVenusBoard: options.altVenusBoard,
      altContaminationTrack: options.altContaminationTrack,
      aresExtremeVariant: options.aresExtremeVariant,
      boardName: options.boardName,
      bannedCards: options.bannedCards,
      draftVariant: options.draftVariant,
      escapeVelocity: options.escapeVelocity,
      expansions: {
        corpera: options.corporateEra,
        promo: options.promoCardsOption,
        venus: options.venusNextExtension,
        colonies: options.coloniesExtension,
        prelude: options.preludeExtension,
        prelude2: options.prelude2Expansion,
        turmoil: options.turmoilExtension,
        community: options.communityCardsOption,
        ares: options.aresExtension,
        moon: options.moonExpansion,
        pathfinders: options.pathfindersExpansion,
        ceo: options.ceoExtension,
        starwars: options.starWarsExpansion,
        underworld: options.underworldExpansion,
        deltaProject: options.deltaProjectExpansion,
        betterments: options.bettermentsExpansion,
        robantilles: options.robAntillesExpansion,
        solaris: options.solarisExpansion,
        idesofmars: options.idesofmarsExpansion,
        nuclear: options.nuclearExpansion,
        venusphase2: options.venusPhase2Expansion,
        eternity: options.eternityExpansion,
        industries: options.industriesExpansion,
        postludes: options.postludesExpansion,
        highorbit: options.highOrbitExpansion,
        mercury: options.mercuryExpansion,
        epic: options.epicCorporations,
        frenchopen: options.frenchOpenExpansion,
      },
      fastModeOption: options.fastModeOption,
      includedCards: options.includedCards,
      includeFanMA: options.includeFanMA,
      initialDraftVariant: options.initialDraftVariant,
      preludeDraftVariant: options.preludeDraftVariant,
      ceosDraftVariant: options.ceosDraftVariant,
      politicalAgendasExtension: options.politicalAgendasExtension,
      gigaTurmoil: options.gigaTurmoil,
      crises: options.crises,
      extraOceans: options.extraOceans,
      heatAtMaxTemperature: options.heatAtMaxTemperature,
      passOrder: options.passOrder,
      epicGlaciers: options.epicGlaciers,
      domesWilderness: options.domesWilderness,
      individualTracks: options.individualTracks,
      removeNegativeGlobalEvents: options.removeNegativeGlobalEventsOption,
      showOtherPlayersVP: options.showOtherPlayersVP,
      showTimers: options.showTimers,
      shuffleMapOption: options.shuffleMapOption,
      solarPhaseOption: options.solarPhaseOption,
      soloTR: options.soloTR,
      randomMA: options.randomMA,
      requiresMoonTrackCompletion: options.requiresMoonTrackCompletion,
      requiresVenusTrackCompletion: options.requiresVenusTrackCompletion,
      twoCorpsVariant: options.twoCorpsVariant,
      mergerPlus2P: options.mergerPlus2P,
      undoOption: options.undoOption,

      // These are only supplied for the JSON, and
      // some of them can be a bit large.
      aresHazards: options.aresHazards,
      clonedGamedId: options.clonedGamedId,
      customCeos: options.customCeos,
      customColoniesList: options.customColoniesList,
      customCorporationsList: options.customCorporationsList,
      customPreludes: options.customPreludes,
      modularMA: options.modularMA,
      moonStandardProjectVariant: options.moonStandardProjectVariant,
      moonStandardProjectVariant1: options.moonStandardProjectVariant1,
      coloniesTradeFleetProject: options.coloniesTradeFleetProject,
      startingCeos: options.startingCeos,
      startingCorporations: options.startingCorporations,
      startingPreludes: options.startingPreludes,
    };
  }

  private static getMoonModel(game: IGame): MoonModel | undefined {
    const moonData = game.moonData;
    if (moonData) {
      return {
        logisticRate: moonData.logisticRate,
        miningRate: moonData.miningRate,
        habitatRate: moonData.habitatRate,
        spaces: this.getSpaces(moonData.moon),
      };
    }
    return undefined;
  }
}
