import {Payment, PaymentOptions} from '../../common/inputs/Payment';
import {SPENDABLE_RESOURCES, SpendableResource} from '../../common/inputs/Spendable';
import {Random} from '../../common/utils/Random';
import {Units} from '../../common/Units';
import {IPlayer} from '../IPlayer';

type Options = Partial<PaymentOptions> & {steelValue?: number, grapheneValue?: number};

/** Resources that are usually worth more than what they pay: greeneries and victory points. */
const WORTH_KEEPING: ReadonlyArray<SpendableResource> = ['plants', 'arcAnimals', 'leMartianAnimals'];

/**
 * Builds a payment worth at least `cost` M€ from what `player` can spend, or undefined when the player cannot pay.
 *
 * The value of each resource comes from `player.payingAmount`, so every rule that decides what counts (steel for
 * building tags, Helion's heat, Luna Trade Federation...) stays in one place. A resource the options don't allow is
 * worth 0 and is skipped.
 *
 * @param spendOthersFirst spend what only matters for paying (steel, titanium, card resources, heat) before M€, and
 * plants and animals last. Only on attempt 0: retries go back to varying the order.
 * @param attempt 0 spends M€ first. Higher attempts shuffle the order, and half of them leave M€ for last, so retries
 * try other ways to pay (and so exercise the other payment rules).
 */
export function autoPayment(
  player: IPlayer,
  cost: number,
  options: Options,
  reserveUnits: Units | undefined,
  rng: Random,
  attempt: number,
  spendOthersFirst: boolean = false): Payment | undefined {
  const payment: Payment = {...Payment.EMPTY};
  if (cost <= 0) {
    return payment;
  }
  const max = player.maxSpendable(reserveUnits);

  const others = SPENDABLE_RESOURCES.filter((r) => r !== 'megacredits');
  let order: Array<SpendableResource>;
  if (attempt === 0 && spendOthersFirst) {
    order = [...others.filter((r) => !WORTH_KEEPING.includes(r)), 'megacredits', ...WORTH_KEEPING];
  } else if (attempt === 0) {
    order = ['megacredits', ...others];
  } else {
    const shuffled = [...others];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = rng.nextInt(i + 1);
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    order = rng.next() < 0.5 ? ['megacredits', ...shuffled] : [...shuffled, 'megacredits'];
  }

  let remaining = cost;
  for (const resource of order) {
    if (remaining <= 0) {
      break;
    }
    if (max[resource] <= 0) {
      continue;
    }
    const value = player.payingAmount({...Payment.EMPTY, [resource]: 1}, options);
    if (value <= 0) {
      continue;
    }
    const units = Math.min(max[resource], Math.ceil(remaining / value));
    payment[resource] = units;
    remaining -= units * value;
  }
  return remaining <= 0 ? payment : undefined;
}
