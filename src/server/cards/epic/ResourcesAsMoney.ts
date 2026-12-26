import {CardName} from '@/common/cards/CardName';
import {CardResource} from '@/common/CardResource';
import {Units} from '@/common/Units';
import {MoneyResources, SpendableResource} from '@/common/inputs/Spendable';
import {sum} from '@/common/utils/utils';
import {IPlayer} from '@/server/IPlayer';
import {PlayerInput} from '@/server/PlayerInput';
import {ICard} from '@/server/cards/ICard';
import {Priority} from '@/server/deferredActions/Priority';
import {SelectAmount} from '@/server/inputs/SelectAmount';
import {SelectCard} from '@/server/inputs/SelectCard';
import {message} from '@/server/logs/MessageBuilder';

const PLANT_VALUES: ReadonlyArray<[CardName, number]> = [[CardName.LE_MARTIAN, 2], [CardName.ARBORALISTS, 1]];
const LE_MARTIAN_ANIMAL_VALUE = 3;
const ELM_INFLUENCE_VALUE = 2;
const TRON_ADMINISTRATION_VALUE = 2;

/** Plants that playing these cards costs, so they can't also pay for the card. */
const PLANTS_LOST: ReadonlyMap<CardName, number> = new Map([
  [CardName.MOSS, 1],
  [CardName.NITROPHILIC_MOSS, 2],
  [CardName.POTATOES, 2],
  [CardName.SHIPMENT_TO_EARTH, 3],
]);

/**
 * Resources that Epic corporations may use as M€ for any payment, the way Helion uses heat.
 *
 * Le Martian (plants and animals), Arboralists (plants), ARC (its animals), ELM (influence) and TRON
 * (administration). Energy (Cold Fusion) is in `Player.canUseEnergyAsMegaCredits`.
 */
export class ResourcesAsMoney {
  /** Each resource `player` may use as M€: how many they have, and what each is worth. */
  public static of(player: IPlayer): MoneyResources {
    const result: MoneyResources = {};
    const add = (unit: SpendableResource, count: number, value: number) => {
      if (count > 0 && value > 0) {
        result[unit] = {count, value};
      }
    };
    add('plants', player.plants, ResourcesAsMoney.plantValue(player));
    if (player.tableau.has(CardName.LE_MARTIAN)) {
      add('leMartianAnimals', sum(ResourcesAsMoney.leMartianCards(player).map((card) => card.resourceCount)), LE_MARTIAN_ANIMAL_VALUE);
    }
    const arc = player.tableau.get(CardName.ARC);
    if (arc !== undefined && !ResourcesAsMoney.leMartianTakesArc(player)) {
      add('arcAnimals', arc.resourceCount, ResourcesAsMoney.arcValue(player));
    }
    add('elmInfluence', player.tableau.get(CardName.ELM)?.resourceCount ?? 0, ELM_INFLUENCE_VALUE);
    add('tronAdministration', player.tableau.get(CardName.TRON)?.resourceCount ?? 0, TRON_ADMINISTRATION_VALUE);
    return result;
  }

  /** What one plant is worth as M€ for any payment, or 0 when plants can't be used that way. */
  public static plantValue(player: IPlayer): number {
    return Math.max(0, ...PLANT_VALUES.filter(([name]) => player.tableau.has(name)).map(([, value]) => value));
  }

  /** What one resource on `card` is worth as M€ for any payment, or 0 when it can't be used that way. */
  public static cardResourceValue(player: IPlayer, card: ICard): number {
    switch (card.name) {
    case CardName.ELM: return ELM_INFLUENCE_VALUE;
    case CardName.TRON: return TRON_ADMINISTRATION_VALUE;
    case CardName.ARC:
      if (!ResourcesAsMoney.leMartianTakesArc(player)) {
        return ResourcesAsMoney.arcValue(player);
      }
    }
    return player.tableau.has(CardName.LE_MARTIAN) && ResourcesAsMoney.leMartianCards(player).includes(card) ? LE_MARTIAN_ANIMAL_VALUE : 0;
  }

  /** The total M€ value of everything `player` may use as M€. */
  public static total(player: IPlayer): number {
    return sum(Object.values(ResourcesAsMoney.of(player)).map(({count, value}) => count * value));
  }

  /**
   * Removes `count` animals from `player`'s cards for Le Martian.
   *
   * The player picks the cards when there is a choice, before anything else they paid for resolves.
   */
  public static spendLeMartianAnimals(player: IPlayer, count: number): void {
    player.defer(ResourcesAsMoney.takeAnimals(player, ResourcesAsMoney.leMartianCards(player), count), Priority.COST);
  }

  /**
   * Resources that can't pay for `cardName`: `units`, and the plants that playing it makes `player` lose.
   *
   * `units` is `MoonExpansion.adjustedReserveCosts`, which leaves those plants out because the card removes them itself.
   */
  public static reserveUnitsFor(player: IPlayer, cardName: CardName, units: Units): Units {
    const plants = ResourcesAsMoney.plantsLost(player, cardName);
    return plants > units.plants ? {...units, plants} : units;
  }

  /** Plants that playing `cardName` takes from `player`, less those that Viral Enhancers or Manutech give back. */
  private static plantsLost(player: IPlayer, cardName: CardName): number {
    const lost = PLANTS_LOST.get(cardName) ?? 0;
    if (lost === 0 || cardName === CardName.SHIPMENT_TO_EARTH) {
      return lost;
    }
    // The same exceptions as those cards' own checks.
    if (cardName !== CardName.POTATOES && player.tableau.has(CardName.MANUTECH)) {
      return 0;
    }
    return player.tableau.has(CardName.VIRAL_ENHANCERS) ? lost - 1 : lost;
  }

  private static takeAnimals(player: IPlayer, cards: ReadonlyArray<ICard>, count: number): PlayerInput | undefined {
    const sources = cards.filter((card) => card.resourceCount > 0);
    const total = sum(sources.map((card) => card.resourceCount));
    if (count <= 0) {
      return undefined;
    }
    if (sources.length <= 1 || count >= total) {
      for (const card of sources) {
        player.removeResourceFrom(card, Math.min(count, card.resourceCount), {log: true});
      }
      return undefined;
    }
    return new SelectCard(message('Le Martian: select a card to take animals from (${0} to pay)', (b) => b.number(count)), 'Select', sources)
      .andThen(([card]) => {
        const least = Math.max(1, count - (total - card.resourceCount));
        const most = Math.min(count, card.resourceCount);
        const take = (n: number) => {
          player.removeResourceFrom(card, n, {log: true});
          return ResourcesAsMoney.takeAnimals(player, sources, count - n);
        };
        return least === most ? take(most) : new SelectAmount('How many animals?', 'Select', least, most, true).andThen(take);
      });
  }

  /**
   * The cards whose animals Le Martian pays with.
   *
   * ARC's are left out while they are worth more on their own, and so are animals that can't be removed (Pets).
   * Bioengineering Enclosure's protection only stops other players.
   */
  private static leMartianCards(player: IPlayer): Array<ICard> {
    return player.getCardsWithResources(CardResource.ANIMAL)
      .filter((card) => card.protectedResources !== true || card.name === CardName.BIOENGINEERING_ENCLOSURE)
      .filter((card) => card.name !== CardName.ARC || ResourcesAsMoney.leMartianTakesArc(player));
  }

  private static leMartianTakesArc(player: IPlayer): boolean {
    return player.tableau.has(CardName.LE_MARTIAN) && ResourcesAsMoney.arcValue(player) <= LE_MARTIAN_ANIMAL_VALUE;
  }

  /** ARC: its animals are worth 1 M€ per greenery with an animal. */
  private static arcValue(player: IPlayer): number {
    const arc = player.tableau.get(CardName.ARC) as unknown as {populated(p: IPlayer): {greeneries: number}} | undefined;
    return arc?.populated(player).greeneries ?? 0;
  }
}
