export enum BoardName {
  THARSIS = 'tharsis',
  HELLAS = 'hellas',
  ELYSIUM = 'elysium',

  UTOPIA_PLANITIA = 'utopia planitia',
  VASTITAS_BOREALIS_NOVA = 'vastitas borealis nova',
  TERRA_CIMMERIA_NOVA = 'terra cimmeria nova',
  AMAZONIS_PLANITIA = 'amazonis planitia',

  ARABIA_TERRA = 'arabia terra',
  VASTITAS_BOREALIS = 'vastitas borealis',
  AMAZONIS = 'amazonis p.',
  TERRA_CIMMERIA = 't. cimmeria',
  HOLLANDIA = 'Hollandia',

  // The fan GIGA expansion's board.
  GIGA = 'GIGA',

  // The Legacy of Mars boards (FryxGames). Mission 1.
  LEGACY_MARS = 'Legacy Mars',
  // Mission 2.
  LEGACY_GANYMEDE = 'Legacy Ganymede',
  // Mission 3.
  LEGACY_MEDEA = 'Legacy Medea',
  // Mission 4.
  LEGACY_PROXIMA = 'Legacy Proxima',
}

/** The Legacy of Mars boards. They play differently enough that they are never picked at random. */
export const LEGACY_BOARDS: ReadonlyArray<BoardName> = [BoardName.LEGACY_MARS, BoardName.LEGACY_GANYMEDE, BoardName.LEGACY_MEDEA, BoardName.LEGACY_PROXIMA];
