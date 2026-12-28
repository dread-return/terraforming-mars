import {CardName} from '../../../common/cards/CardName';
import {CardType} from '../../../common/cards/CardType';
import {Tag} from '../../../common/cards/Tag';
import {HEAT_FOR_TEMPERATURE} from '../../../common/constants';
import {IPlayer} from '../../IPlayer';
import {ICard} from '../ICard';
import {IProjectCard} from '../IProjectCard';
import {TilePlacement} from '@/server/cards/TilePlacement';

/**
 * French Open (fan set): the engine hooks its cards need. Everything here does nothing unless one of
 * its cards is in play.
 */
export class FrenchOpen {
  /** Baths of Olympus: raising the temperature with heat costs 6 heat instead of 8. */
  public static heatForTemperature(player: IPlayer): number {
    return player.playedCards.has(CardName.BATHS_OF_OLYMPUS) ? 6 : HEAT_FOR_TEMPERATURE;
  }

  /** Workers' Guild: while its action is playing a card, steel pays for that card as if it had a building tag. */
  public static canUseSteel(player: IPlayer, _card: IProjectCard): boolean {
    const guild = player.playedCards.get(CardName.WORKERS_GUILD);
    return (guild?.data as {pending?: boolean} | undefined)?.pending === true;
  }

  /**
   * Thieves' Guild: how many times `card`'s effect applies for `owner`. 2 for the card held on their
   * Thieves' Guild, otherwise 1.
   */
  public static effectMultiplier(owner: IPlayer, card: ICard): number {
    const guild = owner.playedCards.get(CardName.THIEVES_GUILD);
    if (guild === undefined) {
      return 1;
    }
    return (guild.data as {held?: CardName} | undefined)?.held === card.name ? 2 : 1;
  }

  /**
   * Planning Restriction: the extra cost of keeping `count` cards in the research phase.
   * 5 M€ when keeping more than one card; -5 (a gain of 5 M€) when keeping none.
   */
  public static researchAdjustment(player: IPlayer, count: number): number {
    if (!player.playedCards.has(CardName.PLANNING_RESTRICTION)) {
      return 0;
    }
    if (count === 0) {
      return -5;
    }
    return count > 1 ? 5 : 0;
  }

  /** Green Sun: once per step of any global parameter any player raises. */
  public static onGlobalParameterIncrease(raiser: IPlayer, steps: number): void {
    for (const owner of raiser.game.playersInGenerationOrder) {
      const greenSun = owner.playedCards.get(CardName.GREEN_SUN) as unknown as {onStep?: (owner: IPlayer, raiser: IPlayer) => void} | undefined;
      for (let i = 0; i < steps; i++) {
        greenSun?.onStep?.(owner, raiser);
      }
    }
  }

  /** Desertron: true when `card` places a tile on Mars other than an ocean. */
  public static placesNonOceanTile(card: IProjectCard): boolean {
    if ((['greenery', 'city', 'special'] as const).some((kind) => TilePlacement.places(card, kind))) {
      return true;
    }
    // Cards that place a city in their own code still carry a city tag.
    return card.type !== CardType.EVENT && card.tags.includes(Tag.CITY) && !card.tags.includes(Tag.MOON);
  }
}
