import {CardModel} from './CardModel';
import {Color} from '../Color';
import {VictoryPointsBreakdown} from '../game/VictoryPointsBreakdown';
import {PlayerInputModel} from './PlayerInputModel';
import {TimerModel} from './TimerModel';
import {GameModel} from './GameModel';
import {PlayerId, ParticipantId} from '../Types';
import {CardName} from '../cards/CardName';
import {Resource} from '../Resource';
import {PartyName} from '../turmoil/PartyName';
import {Agenda} from '../turmoil/Types';
import {Tag} from '../cards/Tag';
import {UnderworldPlayerData} from '../underworld/UnderworldPlayerData';
import {GlobalParameter} from '../GlobalParameter';
import {DeltaProjectPlayerModel} from './DeltaProjectPlayerModel';
import {IndividualTracksPlayerModel} from './IndividualTracksPlayerModel';

export interface ViewModel {
  game: GameModel;
  players: Array<PublicPlayerModel>;
  id: ParticipantId;
  color: Color;
  thisPlayer: PublicPlayerModel | undefined;
  runId: string;
}

type AlliedPartyModel = {
  partyName: PartyName;
  agenda: Agenda;
};

// 'off': Resources (or production) are unprotected.
// 'on': Resources (or production) are protected.
// 'half': Half resources are protected when targeted. Applies to Botanical Experience.
export type Protection = 'off' | 'on' | 'half';

/** The public information about a player */
export type PublicPlayerModel = {
  actionsTakenThisRound: number;
  actionsThisGeneration: ReadonlyArray<CardName>;
  actionsTakenThisGame: number;
  alliedParty?: AlliedPartyModel;
  availableBlueCardActionCount: number;
  cardCost: number;
  cardDiscount: number;
  cardsInHandNbr: number;
  citiesCount: number;
  coloniesCount: number;
  color: Color;
  deltaProject?: DeltaProjectPlayerModel;
  individualTracks?: IndividualTracksPlayerModel;
  /** Mercury vs Mars: how many Act cards this player holds. */
  actCardsInHandNbr?: number;
  energy: number;
  energyProduction: number;
  fleetSize: number;
  handicap: number | undefined;
  heat: number;
  heatProduction: number;
  id: PlayerId | undefined;
  influence: number;
  isActive: boolean;
  lastCardPlayed?: CardName;
  megacredits: number;
  megacreditProduction: number;
  name: string;
  needsToDraft: boolean | undefined;
  needsToResearch: boolean | undefined;
  noTagsCount: number;
  plants: number;
  plantProduction: number;
  protectedResources: Record<Resource, Protection>;
  protectedProduction: Record<Resource, Protection>;
  tableau: ReadonlyArray<CardModel>;
  selfReplicatingRobotsCards: Array<CardModel>;
  steel: number;
  steelProduction: number;
  steelValue: number;
  /** M€ value of one energy when spent as M€ (Giga Turmoil, Empower). Defaults to 1. */
  energyValue?: number;
  /** Heat may be spent as M€ (Helion, or the Extended global parameters option once the temperature is maxed). */
  heatAsMegacredits?: boolean;
  tags: Record<Tag, number>
  terraformRating: number;
  timer: TimerModel;
  titanium: number;
  titaniumProduction: number;
  titaniumValue: number;
  tradesThisGeneration: number;
  underworldData: UnderworldPlayerData,
  victoryPointsBreakdown: VictoryPointsBreakdown;
  victoryPointsByGeneration: ReadonlyArray<number>;
  globalParameterSteps: Partial<Record<GlobalParameter, number>>;
}

/** A player's view of the game, including their secret information. */
export interface PlayerViewModel extends ViewModel {
  autopass: boolean;
  cardsInHand: ReadonlyArray<CardModel>;
  dealtCorporationCards: ReadonlyArray<CardModel>;
  dealtPreludeCards: ReadonlyArray<CardModel>;
  dealtProjectCards: ReadonlyArray<CardModel>;
  dealtCeoCards: ReadonlyArray<CardModel>;
  draftedCards: ReadonlyArray<CardModel>;
  id: PlayerId;
  ceoCardsInHand: ReadonlyArray<CardModel>;
  pickedCorporationCard: ReadonlyArray<CardModel>; // Why Array?
  preludeCardsInHand: ReadonlyArray<CardModel>;
  /** Mercury vs Mars: this player's Act cards. */
  actCardsInHand?: ReadonlyArray<CardModel>;
  /** The id of `waitingFor`, sent back with the response to it. */
  requestId: string | undefined;
  thisPlayer: PublicPlayerModel;
  waitingFor: PlayerInputModel | undefined;
}
