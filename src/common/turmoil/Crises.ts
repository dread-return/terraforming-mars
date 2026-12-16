import {Tag} from '../cards/Tag';
import {CardResource} from '../CardResource';
import {Resource} from '../Resource';

/**
 * Crises (fan mini-expansion by Christian Zoli, also in the Epic rulebook MEGA.pdf, printed pages 34–35).
 *
 * Twelve crisis cards hidden in the global event deck. While a crisis is in play it bans some actions, and players can
 * fight it: pay 5 M€ + the generation + the player cubes already on it, place a cube and gain 1 TR. Some assets can be
 * traded in for M€ that only pay for that cube.
 */
// eslint-disable-next-line no-restricted-syntax
export enum CrisisName {
  AI_DANGERS = 'AI Dangers',
  ATMOSPHERE_THINNING = 'Atmosphere Thinning',
  BLIGHT = 'Blight',
  CYBERVIRUS_ON_EARTH = 'Cybervirus on Earth',
  DUST_STORMS = 'Dust Storms',
  ECOSYSTEM_BREAKDOWN = 'Ecosystem Breakdown',
  GLOBAL_COOLING = 'Global Cooling',
  MARSQUAKES = 'Marsquakes',
  METEOR_STORM = 'Meteor Storm',
  MOONQUAKES = 'Moonquakes',
  SOLAR_WIND_SURGE = 'Solar Wind Surge',
  VENUS_LIGHTNING_STORM = 'Venus Lightning Storm',
}

/** Kinds of tile a crisis can ban. `colony` is a colony on a colony tile; `moon` and `venus` are any tile on those maps. */
export type CrisisTile = 'city' | 'greenery' | 'ocean' | 'moon' | 'venus' | 'colony';

/** Global parameters a crisis can stop. */
export type CrisisParameter = 'oxygen' | 'temperature';

/** Something a player can give up for M€ that only pays for a cube on this crisis. */
export type CrisisTradeIn =
  | {kind: 'resource', resource: Resource, value: number}
  | {kind: 'cardResource', resource: CardResource, value: number}
  | {kind: 'tag', tag: Tag, value: number}
  | {kind: 'production', resource: Resource, value: number}
  | {kind: 'handCard', value: number};

export type CrisisBans = {
  /** No card with one of these tags can be played. */
  tags?: ReadonlyArray<Tag>,
  /** No card that requires one of these tags can be played (AI Dangers' science requirement icon). */
  requirementTags?: ReadonlyArray<Tag>,
  /** No tile of these kinds can be placed. */
  tiles?: ReadonlyArray<CrisisTile>,
  /** These global parameters cannot advance. */
  parameters?: ReadonlyArray<CrisisParameter>,
  /** New project cards cannot be drawn outside the research phase. */
  cardDraw?: boolean,
};

export type CrisisDefinition = {
  name: CrisisName,
  tradeIns: ReadonlyArray<CrisisTradeIn>,
  bans: CrisisBans,
  /** The crisis only joins games with this expansion (its bans would do nothing without it). */
  requires?: 'moon' | 'venus',
  /** Flavour text printed at the bottom of the card. */
  flavor: string,
};

export const CRISES: ReadonlyArray<CrisisDefinition> = [
  {
    name: CrisisName.AI_DANGERS,
    tradeIns: [
      {kind: 'cardResource', resource: CardResource.SCIENCE, value: 6},
      {kind: 'tag', tag: Tag.SCIENCE, value: 5},
    ],
    bans: {tags: [Tag.SCIENCE], requirementTags: [Tag.SCIENCE]},
    flavor: 'Alarming and inexplicable computer malfunctions that could be caused by an AI awakening.',
  },
  {
    name: CrisisName.ATMOSPHERE_THINNING,
    tradeIns: [
      {kind: 'resource', resource: Resource.ENERGY, value: 3},
      {kind: 'tag', tag: Tag.POWER, value: 3},
      {kind: 'production', resource: Resource.ENERGY, value: 9},
    ],
    bans: {parameters: ['oxygen']},
    flavor: 'A sudden reduction of the atmosphere requires energy to be diverted to atmospheric processors.',
  },
  {
    name: CrisisName.BLIGHT,
    tradeIns: [
      {kind: 'resource', resource: Resource.PLANTS, value: 4},
      {kind: 'tag', tag: Tag.PLANT, value: 4},
      {kind: 'production', resource: Resource.PLANTS, value: 13},
    ],
    bans: {tags: [Tag.PLANT], tiles: ['greenery']},
    flavor: 'A rapid widespreading chlorosis affecting all types of vegetation on Mars.',
  },
  {
    name: CrisisName.CYBERVIRUS_ON_EARTH,
    tradeIns: [
      {kind: 'cardResource', resource: CardResource.DATA, value: 3},
      {kind: 'handCard', value: 3},
    ],
    bans: {cardDraw: true, tags: [Tag.EARTH]},
    flavor: 'Computers on Earth have been hit by a dangerous virus, all communication with home planet stopped.',
  },
  {
    name: CrisisName.DUST_STORMS,
    tradeIns: [
      {kind: 'tag', tag: Tag.MARS, value: 4},
      {kind: 'tag', tag: Tag.CITY, value: 4},
    ],
    bans: {tags: [Tag.MARS, Tag.CITY], tiles: ['city']},
    flavor: 'Huge dust storms blocking access to most of the planet, which can be solved only by its inhabitants.',
  },
  {
    name: CrisisName.ECOSYSTEM_BREAKDOWN,
    tradeIns: [
      {kind: 'cardResource', resource: CardResource.MICROBE, value: 4},
      {kind: 'tag', tag: Tag.MICROBE, value: 4},
      {kind: 'cardResource', resource: CardResource.ANIMAL, value: 5},
      {kind: 'tag', tag: Tag.ANIMAL, value: 5},
    ],
    bans: {tags: [Tag.MICROBE, Tag.ANIMAL]},
    flavor: 'The extinction of some key species is putting all animal life on Mars at risk.',
  },
  {
    name: CrisisName.GLOBAL_COOLING,
    tradeIns: [
      {kind: 'resource', resource: Resource.HEAT, value: 2},
      {kind: 'production', resource: Resource.HEAT, value: 8},
    ],
    bans: {parameters: ['temperature'], tiles: ['ocean']},
    flavor: 'A change in Mars orbit around the Sun causing waves of extreme cold all around the planet.',
  },
  {
    name: CrisisName.MARSQUAKES,
    tradeIns: [
      {kind: 'resource', resource: Resource.STEEL, value: 3},
      {kind: 'production', resource: Resource.STEEL, value: 11},
    ],
    bans: {tags: [Tag.BUILDING]},
    flavor: 'Seismic activity in the Cerberus Fossae increased exponentially making building almost impossible.',
  },
  {
    name: CrisisName.METEOR_STORM,
    tradeIns: [
      {kind: 'resource', resource: Resource.TITANIUM, value: 4},
      {kind: 'tag', tag: Tag.SPACE, value: 4},
      {kind: 'production', resource: Resource.TITANIUM, value: 15},
    ],
    bans: {tags: [Tag.SPACE, Tag.INFRASTRUCTURE]},
    flavor: 'A continuous and intense stream of cosmic debris originating from outside the Solar System.',
  },
  {
    name: CrisisName.MOONQUAKES,
    tradeIns: [
      {kind: 'cardResource', resource: CardResource.ORE, value: 3},
      {kind: 'tag', tag: Tag.MOON, value: 4},
    ],
    bans: {tags: [Tag.MOON], tiles: ['moon']},
    requires: 'moon',
    flavor: 'As a result of its ongoing contraction, the Moon is undergoing heavy and dangerous quakes.',
  },
  {
    name: CrisisName.SOLAR_WIND_SURGE,
    tradeIns: [
      {kind: 'cardResource', resource: CardResource.RADIATION, value: 4},
      {kind: 'tag', tag: Tag.RADIOACTIVE, value: 4},
      {kind: 'tag', tag: Tag.JOVIAN, value: 5},
    ],
    bans: {tags: [Tag.JOVIAN], tiles: ['colony']},
    flavor: 'A sudden and massive increase in the solar wind making life harder for more exposed colonies.',
  },
  {
    name: CrisisName.VENUS_LIGHTNING_STORM,
    tradeIns: [
      {kind: 'cardResource', resource: CardResource.FLOATER, value: 5},
      {kind: 'tag', tag: Tag.VENUS, value: 4},
    ],
    bans: {tags: [Tag.VENUS], tiles: ['venus']},
    requires: 'venus',
    flavor: 'An imbalance in the atmosphere composition is causing massive lightning storms on Venus.',
  },
];

export function crisisDefinition(name: CrisisName): CrisisDefinition {
  const found = CRISES.find((c) => c.name === name);
  if (found === undefined) {
    throw new Error('Unknown crisis ' + name);
  }
  return found;
}

/** Number of crises dealt into the global event deck. */
export const CRISES_PER_GAME = 3;
/** Global events per pile; one crisis is shuffled into each pile. */
export const CRISIS_PILE_SIZE = 4;
/** Base cost of a cube: 5 M€ + generation + player cubes already on the crisis. */
export const CRISIS_BASE_COST = 5;

/** What the client needs to show an active crisis. */
export type CrisisModel = {
  name: CrisisName,
  /** Player colours, one per cube. */
  playerCubes: Array<string>,
  silverCubes: number,
  /** Cubes needed to resolve it (the number of players). */
  needed: number,
  /** What the next cube costs. */
  cost: number,
};

/** The asset image used for a crisis card. */
export function crisisImage(name: CrisisName): string {
  return 'assets/crises/' + name.toLowerCase().replace(/[^a-z]+/g, '-') + '.png';
}

export const CRISIS_TILE_LABELS: Record<CrisisTile, string> = {
  city: 'city tiles',
  greenery: 'greenery tiles',
  ocean: 'ocean tiles',
  moon: 'Moon tiles',
  venus: 'Venus tiles',
  colony: 'colonies',
};

/** A short text of what a crisis bans. */
export function describeCrisisBans(name: CrisisName): string {
  const bans = crisisDefinition(name).bans;
  const parts: Array<string> = [];
  if (bans.tags !== undefined && bans.tags.length > 0) {
    parts.push('no cards with ' + bans.tags.join(' or ') + ' tags');
  }
  if (bans.requirementTags !== undefined && bans.requirementTags.length > 0) {
    parts.push('no cards that require ' + bans.requirementTags.join(' or ') + ' tags');
  }
  if (bans.tiles !== undefined && bans.tiles.length > 0) {
    parts.push('no ' + bans.tiles.map((t) => CRISIS_TILE_LABELS[t]).join(' or '));
  }
  if (bans.parameters !== undefined && bans.parameters.length > 0) {
    parts.push(bans.parameters.join(' and ') + ' cannot rise');
  }
  if (bans.cardDraw === true) {
    parts.push('no drawing cards outside the research phase');
  }
  return parts.join('; ');
}

/** A short text of what a crisis takes as trade-ins. */
export function describeCrisisTradeIns(name: CrisisName): string {
  return crisisDefinition(name).tradeIns.map((t) => {
    switch (t.kind) {
    case 'resource': return `${t.resource} ${t.value}`;
    case 'cardResource': return `${t.resource.toLowerCase()} on cards ${t.value}`;
    case 'tag': return `${t.tag} tag ${t.value}`;
    case 'production': return `${t.resource} production ${t.value}`;
    case 'handCard': return `card from hand ${t.value}`;
    }
  }).join(', ');
}
