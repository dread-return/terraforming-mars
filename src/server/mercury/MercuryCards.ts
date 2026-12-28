import {CardName} from '../../common/cards/CardName';
import {CardType} from '../../common/cards/CardType';
import {Tag} from '../../common/cards/Tag';
import {StandardProjectCanPayWith} from '../../common/cards/Types';
import {ICard} from '../cards/ICard';
import {IPlayer} from '../IPlayer';
import {TilePlacement} from '@/server/cards/TilePlacement';

/** True when playing `card` (or doing the standard project) places a colony. */
export function placesColony(card: ICard): boolean {
  return TilePlacement.places(card, 'colony');
}

/**
 * Hephaestus Works: steel pays for cards with a Mercury tag, space events, and anything that places a colony.
 */
export function mercuryCanUseSteel(player: IPlayer, card: ICard): boolean {
  if (!player.tableau.has(CardName.HEPHAESTUS_WORKS)) {
    return false;
  }
  if (card.tags.includes(Tag.MERCURY)) {
    return true;
  }
  if (card.type === CardType.EVENT && card.tags.includes(Tag.SPACE)) {
    return true;
  }
  return placesColony(card);
}

/** Hephaestus Works: steel pays for the Build Colony standard project. */
export function mercuryStandardProjectPayWith(player: IPlayer, card: ICard, base: StandardProjectCanPayWith): StandardProjectCanPayWith {
  if (card.name === CardName.BUILD_COLONY_STANDARD_PROJECT && player.tableau.has(CardName.HEPHAESTUS_WORKS)) {
    return {...base, steel: true};
  }
  return base;
}

/** True when `card` places a special tile (Technology Acquisition and Reinvestments skip those). */
export function placesSpecialTile(card: ICard): boolean {
  return TilePlacement.places(card, 'special') || TilePlacement.places(card, 'moon');
}
