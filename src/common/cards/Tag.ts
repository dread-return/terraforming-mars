// eslint-disable-next-line no-restricted-syntax
export enum Tag {
    BUILDING = 'building',
    SPACE = 'space',
    SCIENCE = 'science',
    POWER = 'power',
    EARTH = 'earth',
    JOVIAN = 'jovian',
    VENUS = 'venus',
    PLANT = 'plant',
    MICROBE = 'microbe',
    ANIMAL = 'animal',
    CITY = 'city',
    MOON = 'moon',
    MARS = 'mars',
    CRIME = 'crime',
    GALACTIC = 'galactic',
    RADIOACTIVE = 'radioactive',
    MERCURY = 'mercury',
    // High Orbit
    INFRASTRUCTURE = 'infrastructure',
    WILD = 'wild',
    EVENT = 'event',
    CLONE = 'clone',
}

export const ALL_TAGS = [
  Tag.BUILDING,
  Tag.SPACE,
  Tag.SCIENCE,
  Tag.POWER,
  Tag.EARTH,
  Tag.JOVIAN,
  Tag.VENUS,
  Tag.MOON,
  Tag.MARS,
  Tag.PLANT,
  Tag.MICROBE,
  Tag.ANIMAL,
  Tag.CRIME,
  Tag.GALACTIC,
  Tag.RADIOACTIVE,
  Tag.MERCURY,
  Tag.INFRASTRUCTURE,
  Tag.CITY,
  Tag.WILD,
  Tag.EVENT,
  Tag.CLONE,
] as const;

/**
 * Tags a player can name to find cards with that tag.
 *
 * Galactic cards are too strong to search for. Only Galacticer does.
 */
export const SEARCHABLE_TAGS: ReadonlyArray<Tag> = ALL_TAGS.filter((tag) => tag !== Tag.WILD && tag !== Tag.CLONE && tag !== Tag.GALACTIC);
