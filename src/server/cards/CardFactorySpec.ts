import {Expansion, GameModule} from '../../common/cards/GameModule';
import {OneOrArray} from '../../common/utils/types';
import {asArray} from '../../common/utils/utils';
import {GameOptions} from '../game/GameOptions';

/**
 * Defines conditions for creating a card in a game, including conditions
 * when it will be included in a game.
 */
export type CardFactorySpec<T> = {
  // Creates a new instance of this card.
  Factory: new () => T;
  // Returns the required modules for this card.
  compatibility?: OneOrArray<Expansion>;
  // False when the card should not be instantiated. It's reserved for fake and proxy cards.
  instantiate?: boolean;
  /**
   * True for a card taken out of the game (in this fork) that saved games may still hold. It can still be
   * recreated by name when a game loads, but it's never dealt, chosen in a custom list or shown in the card list.
   */
  retired?: boolean;
  // Used for Turmoil's global events. When true, classified as a "negative" global event.
  negative?: boolean;
  // True for cards that need one of the six GIGA fan parties: they are only in games with Giga Turmoil.
  gigaTurmoil?: boolean;
  // True for cards that need the Domes and Wilderness option (Epic Corporations: Cupola, Primal).
  domesWilderness?: boolean;
}

export function isCompatibleWith(cf: CardFactorySpec<any>, gameOptions: GameOptions): boolean {
  if (cf.gigaTurmoil === true && gameOptions.gigaTurmoil !== true) {
    return false;
  }
  if (cf.domesWilderness === true && gameOptions.domesWilderness !== true) {
    return false;
  }
  if (cf.compatibility === undefined) {
    return true;
  }
  const expansions: Array<GameModule> = asArray(cf.compatibility);
  return expansions.every((expansion) => {
    switch (expansion) {
    case 'venus':
      return gameOptions.venusNextExtension;
    case 'colonies':
      return gameOptions.coloniesExtension;
    case 'turmoil':
      return gameOptions.turmoilExtension;
    case 'prelude':
      return gameOptions.preludeExtension;
    case 'prelude2':
      return gameOptions.prelude2Expansion;
    case 'moon':
      return gameOptions.moonExpansion;
    case 'pathfinders':
      return gameOptions.pathfindersExpansion;
    case 'ares':
      return gameOptions.aresExtension;
    case 'ceo':
      return gameOptions.ceoExtension;
    case 'starwars':
      return gameOptions.starWarsExpansion;
    case 'underworld':
      return gameOptions.underworldExpansion;
    case 'betterments':
      return gameOptions.bettermentsExpansion;
    case 'robantilles':
      return gameOptions.robAntillesExpansion;
    case 'solaris':
      return gameOptions.solarisExpansion;
    case 'idesofmars':
      return gameOptions.idesofmarsExpansion;
    case 'nuclear':
      return gameOptions.nuclearExpansion;
    case 'venusphase2':
      return gameOptions.venusPhase2Expansion;
    case 'eternity':
      return gameOptions.eternityExpansion;
    case 'industries':
      return gameOptions.industriesExpansion;
    case 'postludes':
      return gameOptions.postludesExpansion;
    case 'highorbit':
      return gameOptions.highOrbitExpansion;
    case 'mercury':
      return gameOptions.mercuryExpansion;
    case 'epic':
      return gameOptions.epicCorporations;
    case 'frenchopen':
      return gameOptions.frenchOpenExpansion;
    }
    throw new Error(`Unhandled expansion type ${expansion}`);
  });
}
