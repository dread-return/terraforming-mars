import {CardRenderItemType} from '../../../common/cards/render/CardRenderItemType';
import {CardRenderDynamicVictoryPoints} from '../../../common/cards/render/CardRenderDynamicVictoryPoints';
import {CardRenderItem} from './CardRenderItem';
import {Size} from '../../../common/cards/render/Size';
import {CardResource} from '../../../common/CardResource';
import {Tag} from '../../../common/cards/Tag';

export function resource(resource: CardResource, points: number, target: number): CardRenderDynamicVictoryPoints {
  return {
    item: new CardRenderItem(CardRenderItemType.RESOURCE, 1, {resource: resource}),
    points: points,
    target: target,
  };
}
/** Points per card that has the resource on it, however many it has. */
export function cardsWithResource(resource: CardResource, points: number, target: number): CardRenderDynamicVictoryPoints {
  return {
    item: new CardRenderItem(CardRenderItemType.CARDS, 1, {resource: resource}),
    points: points,
    target: target,
  };
}
export function tag(tag: Tag, points: number, target: number): CardRenderDynamicVictoryPoints {
  return {
    item: new CardRenderItem(CardRenderItemType.TAG, 1, {tag: tag}),
    points: points,
    target: target,
  };
}
export function oceans(points: number, target: number): CardRenderDynamicVictoryPoints {
  return {
    item: new CardRenderItem(CardRenderItemType.OCEANS, -1, {size: Size.SMALL}),
    points: points,
    target: target,
    asterisk: true,
  };
}
export function cities(points: number, target: number, any: boolean = false, asterisk: boolean = false): CardRenderDynamicVictoryPoints {
  const item = new CardRenderItem(CardRenderItemType.CITY);
  item.size = Size.SMALL;
  item.anyPlayer = any;
  return {
    item,
    points: points,
    target: target,
    asterisk: asterisk,
  };
}
export function offWorldCities(points: number, target: number, any: boolean = false): CardRenderDynamicVictoryPoints {
  const item = new CardRenderItem(CardRenderItemType.OFF_WORLD_CITY);
  item.size = Size.SMALL;
  item.anyPlayer = any;
  return {
    item,
    points: points,
    target: target,
  };
}
export function searchForLife(): CardRenderDynamicVictoryPoints {
  return {
    item: new CardRenderItem(CardRenderItemType.RESOURCE, 1, {resource: CardResource.SCIENCE}),
    points: 3,
    target: 3,
    targetOneOrMore: true,
  };
}
export function vermin() {
  return {
    points: 0,
    target: 0,
    vermin: true,
  };
}
export function colonies(points: number, target: number, any: boolean = false): CardRenderDynamicVictoryPoints {
  const item = new CardRenderItem(CardRenderItemType.COLONIES);
  item.size = Size.SMALL;
  item.anyPlayer = any;
  return {
    item: item,
    points: points,
    target: target,
  };
}
export function moonMiningTile(points: number, any: boolean = false): CardRenderDynamicVictoryPoints {
  const item = new CardRenderItem(CardRenderItemType.MOON_MINE);
  item.size = Size.SMALL;
  item.anyPlayer = any;
  return {
    item: item,
    points: points,
    target: points,
  };
}
export function moonHabitatTile(points: number): CardRenderDynamicVictoryPoints {
  const item = new CardRenderItem(CardRenderItemType.MOON_HABITAT);
  item.size = Size.SMALL;
  return {
    item: item,
    points: points,
    target: 1,
  };
}
export function moonRoadTile(points: number, any: boolean = false): CardRenderDynamicVictoryPoints {
  const item = new CardRenderItem(CardRenderItemType.MOON_ROAD);
  item.size = Size.SMALL;
  item.anyPlayer = any;
  return {
    item: item,
    points: points,
    target: 1,
  };
}
export function cathedral(): CardRenderDynamicVictoryPoints {
  return {
    item: new CardRenderItem(CardRenderItemType.CATHEDRAL),
    points: 1,
    target: 1,
  };
}
export function questionmark(points: number = 0, per: number = 0): CardRenderDynamicVictoryPoints {
  return {
    points: points,
    target: per,
  };
}
export function any(points: number): CardRenderDynamicVictoryPoints {
  return {
    points: points,
    target: points,
    anyPlayer: true,
  };
}
export function undergroundShelters(): CardRenderDynamicVictoryPoints {
  return {
    item: new CardRenderItem(CardRenderItemType.UNDERGROUND_SHELTERS),
    target: 1,
    points: 1,
  };
}

/** Eternity: points per `target` of several tags added together, e.g. 1 VP per 3 science and microbe tags. */
export function tagsSum(tags: Array<Tag>, points: number, target: number): CardRenderDynamicVictoryPoints {
  const [first, ...rest] = tags.map((t) => new CardRenderItem(CardRenderItemType.TAG, 1, {tag: t}));
  return {
    item: first,
    extraItems: rest,
    points: points,
    target: target,
  };
}
/** Eternity: points per `target` steps of your production of one standard resource. */
export function productionOf(type: CardRenderItemType, points: number, target: number): CardRenderDynamicVictoryPoints {
  return {
    item: new CardRenderItem(type, 1),
    production: true,
    points: points,
    target: target,
  };
}

/** Epic: 1 VP per complete set of these tags, drawn side by side. */
export function tagSet(tags: Array<Tag>, points: number = 1): CardRenderDynamicVictoryPoints {
  const [first, ...rest] = tags.map((t) => new CardRenderItem(CardRenderItemType.TAG, 1, {tag: t, size: Size.SMALL}));
  return {
    item: first,
    extraItems: rest,
    joiner: '',
    points: points,
    target: 1,
  };
}
/** Epic: points per greenery (negative for a loss), e.g. greeneries that no longer score. */
export function greeneries(points: number, asterisk: boolean = false): CardRenderDynamicVictoryPoints {
  return {
    item: new CardRenderItem(CardRenderItemType.GREENERY, -1, {size: Size.SMALL}),
    points: points,
    target: 1,
    asterisk: asterisk,
  };
}
/** Epic: a VP icon with a red cross over it, e.g. negative VP that don't count. */
export function cancelledVP(text: string): CardRenderDynamicVictoryPoints {
  return {
    item: new CardRenderItem(CardRenderItemType.VP, undefined, {text, cancelled: true}),
    label: '',
    points: 0,
    target: 0,
  };
}
/** Epic: two scoring terms on one badge. */
export function both(first: CardRenderDynamicVictoryPoints, second: CardRenderDynamicVictoryPoints): CardRenderDynamicVictoryPoints {
  return {...first, also: second};
}
