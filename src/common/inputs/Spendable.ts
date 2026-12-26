import {CardName} from '../cards/CardName';

/**
 * Standard resources that can be spent as M€
 */
export const SPENDABLE_STANDARD_RESOURCES = [
  // Standard currency for paying for stuff
  'megacredits',
  // Helion corporation can spend heat as M€.
  'heat',
  // Eternity: Powered Steel lets its owner spend energy as M€.
  'energy',
  // Used for cards with building tags
  'steel',
  // Used for cards with space tags, and as the Luna Trade Federation
  'titanium',
  // Martian Lumber Corp lets players pay for building tags with plants.
  'plants',
] as const;

/**
 * Card resources that can be converted to M€
 */
export const SPENDABLE_CARD_RESOURCES = [
  // Psychrophiles corporation can spend its floaters for cards with plant tags.
  'microbes',
  // Dirigibles corporation can spend its floaters for cards with Venus tags.
  'floaters',
  // Luna Archives corporation can spend its science resources for cards with Moon tags.
  'lunaArchivesScience',
  // Spire corporation can spend its science resources on standard projects.
  'spireScience',
  // Soylent Seedling Systems corporation can use its seeds to pay for cards with plant tags, or the standard greenery project.
  'seeds',
  // Aurorai corporation can use its data to pay for standard projects.
  'auroraiData',
  // Graphene is a Carbon Nanosystems resource that pays for city and space projects.
  'graphene',
  // Asteroids is a Kuiper Cooperative resource that pays for aquifer and asteroid standard projects.
  'kuiperAsteroids',
  // Mercury vs Mars: asteroids on Hephaestus Nets pay 6 M€ each for cards with a Mars or Venus tag.
  'hephaestusAsteroids',
  // High Orbit: ore on Propellant Depot pays 2 M€ each for cards with Venus, Moon or Jovian tags.
  'propellantOre',
  // High Orbit: ore on Orbital Shipyard pays 3 M€ each for the Build Colony standard project.
  'shipyardOre',
  // Epic Corporations: resources on a corporation card that pays for some things (Pegasus Group science, Stellar
  // Robotics and Technonauts robots, Xanthum alloy, Oceanus floaters, Saga and OmniDrone animals, Microfac microbes).
  // Which card, what it pays for and how much each is worth come from EpicHooks.epicPayment.
  'epicResources',
  // Epic Corporations: used as M€ for any payment (see ResourcesAsMoney). Le Martian takes animals from any card.
  'leMartianAnimals',
  'arcAnimals',
  'elmInfluence',
  'tronAdministration',
] as const;

export const SPENDABLE_RESOURCES = [...SPENDABLE_STANDARD_RESOURCES, ...SPENDABLE_CARD_RESOURCES] as const;

export type SpendableStandardResource = typeof SPENDABLE_STANDARD_RESOURCES[number];
/** Types of resources on cards that can be spent to pay for things. */
export type SpendableCardResource = typeof SPENDABLE_CARD_RESOURCES[number];

/** Types of resources spent to pay for things. */
export type SpendableResource = SpendableStandardResource | SpendableCardResource;

/** Resources a player may use as M€ for any payment: how many they have, and what each is worth. */
export type MoneyResources = Partial<Record<SpendableResource, {count: number, value: number}>>;

export const CARD_FOR_SPENDABLE_RESOURCE = {
  microbes: CardName.PSYCHROPHILES,
  floaters: CardName.DIRIGIBLES,
  lunaArchivesScience: CardName.LUNA_ARCHIVES,
  spireScience: CardName.SPIRE,
  seeds: CardName.SOYLENT_SEEDLING_SYSTEMS,
  auroraiData: CardName.AURORAI,
  graphene: CardName.CARBON_NANOSYSTEMS,
  kuiperAsteroids: CardName.KUIPER_COOPERATIVE,
  hephaestusAsteroids: CardName.HEPHAESTUS_NETS,
  propellantOre: CardName.PROPELLANT_DEPOT,
  shipyardOre: CardName.ORBITAL_SHIPYARD,
  // Not used: the card depends on the player's corporation (see Player.getSpendable).
  epicResources: CardName.PEGASUS_GROUP,
  // The corporation that allows it: the animals come from any card (see ResourcesAsMoney).
  leMartianAnimals: CardName.LE_MARTIAN,
  arcAnimals: CardName.ARC,
  elmInfluence: CardName.ELM,
  tronAdministration: CardName.TRON,
} satisfies Record<SpendableCardResource, CardName>;
