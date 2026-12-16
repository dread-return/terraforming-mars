import {ColonyBenefit} from '../../common/colonies/ColonyBenefit';
import {Resource} from '../../common/Resource';
import {IColony} from '../colonies/IColony';
import {IPlayer} from '../IPlayer';

/**
 * Rough M€ values of colony rewards, from the colony tiles' printed benefits, for choices the bot can't try out on a copy
 * of the game (where to build a colony, which colony a card's free trade goes to) and for valuing owned colonies.
 * Production is valued per generation; the caller multiplies by the generations left.
 */
const RESOURCE: Record<Resource, number> = {
  [Resource.MEGACREDITS]: 1,
  [Resource.STEEL]: 2,
  [Resource.TITANIUM]: 3,
  [Resource.PLANTS]: 1.7,
  [Resource.ENERGY]: 1.5,
  [Resource.HEAT]: 0.8,
};

/** How much of their steel and titanium a player can use (StateValue.metalShare); 1 when not given. */
export type MetalShares = {steel: number, titanium: number};

function unitValue(resource: Resource, shares?: MetalShares): number {
  const base = RESOURCE[resource] ?? 1;
  if (shares !== undefined && resource === Resource.STEEL) {
    return base * shares.steel;
  }
  if (shares !== undefined && resource === Resource.TITANIUM) {
    return base * shares.titanium;
  }
  return base;
}

/** Value of `quantity` of a benefit; production counts `incomeGenerations` generations. */
export function benefitValue(type: ColonyBenefit, quantity: number, resource: Resource | ReadonlyArray<Resource> | undefined,
  incomeGenerations: number, trValue = 8, shares?: MetalShares): number {
  const unit = resource === undefined ? 1 :
    Array.isArray(resource) ? Math.max(...resource.map((r) => unitValue(r as Resource, shares))) : unitValue(resource as Resource, shares);
  switch (type) {
  case ColonyBenefit.GAIN_RESOURCES:
  case ColonyBenefit.GAIN_SAME_STANDARD_RESOURCES:
  case ColonyBenefit.GAIN_STANDARD_RESOURCE:
    return quantity * unit;
  case ColonyBenefit.GAIN_PRODUCTION:
    return quantity * unit * incomeGenerations;
  case ColonyBenefit.DRAW_CARDS:
  case ColonyBenefit.DRAW_EARTH_CARD:
    return quantity * 3.5;
  case ColonyBenefit.DRAW_CARDS_AND_KEEP_ONE:
  case ColonyBenefit.DRAW_CARDS_AND_DISCARD_ONE:
  case ColonyBenefit.DRAW_CARDS_AND_BUY_ONE:
    return 2 + quantity;
  case ColonyBenefit.ADD_RESOURCES_TO_CARD:
  case ColonyBenefit.ADD_RESOURCES_TO_VENUS_CARD:
    return quantity * 2;
  case ColonyBenefit.GAIN_TR:
  case ColonyBenefit.INCREASE_VENUS_SCALE:
  case ColonyBenefit.WGT_RAISE_GLOBAL_PARAMETER:
    return quantity * trValue;
  case ColonyBenefit.PLACE_OCEAN_TILE:
    return quantity * (trValue + 2);
  case ColonyBenefit.GAIN_VP:
    return quantity * 5;
  case ColonyBenefit.GAIN_INFLUENCE:
  case ColonyBenefit.PLACE_DELEGATES:
  case ColonyBenefit.GAIN_SCIENCE_TAG:
  case ColonyBenefit.GAIN_CARD_DISCOUNT:
  case ColonyBenefit.RAISE_PLANETARY_TRACK:
    return quantity * 3;
  case ColonyBenefit.LOSE_RESOURCES:
  case ColonyBenefit.OPPONENT_DISCARD:
  case ColonyBenefit.STEAL_RESOURCES:
    return quantity * 1;
  default:
    return quantity * 2;
  }
}

/** The colony bonus an owner gets every time anyone trades with `colony`. */
export function colonyBonusValue(colony: IColony): number {
  const c = colony.metadata.colony;
  return benefitValue(c.type, c.quantity ?? 1, c.resource, 1);
}

/** What trading with `colony` now gives, at its track position. */
export function tradeValue(colony: IColony, trValue = 8, shares?: MetalShares): number {
  const t = colony.metadata.trade;
  const quantities = t.quantity ?? [1, 1, 1, 1, 1, 1, 1];
  const q = quantities[Math.min(colony.trackPosition, quantities.length - 1)] ?? 1;
  return benefitValue(t.type, q, t.resource, 0, trValue, shares);
}

/**
 * How good a place `colony` is for `player` to build a colony: its build bonus now, plus its colony bonus for the
 * trades still to come, plus a little for raising the trade track.
 */
export function buildValue(colony: IColony, player: IPlayer, generationsLeft: number, tradesPerGeneration: number): number {
  const b = colony.metadata.build;
  const quantities = b.quantity ?? [1, 1, 1];
  const q = quantities[Math.min(colony.colonies.length, quantities.length - 1)] ?? 1;
  const build = benefitValue(b.type, q, b.resource, Math.max(0, generationsLeft - 1));
  const future = colonyBonusValue(colony) * tradesPerGeneration * Math.max(0, generationsLeft - 1);
  // A second colony of your own on the same tile: fine, but the tile's trades get split less.
  const own = colony.colonies.filter((id) => id === player.id).length;
  return build + future * (own > 0 ? 0.8 : 1);
}
