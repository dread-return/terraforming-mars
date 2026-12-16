// eslint-disable-next-line no-restricted-syntax
export enum BoardName {
  THARSIS = 'Tharsis',
  HELLAS = 'Hellas',
  ELYSIUM = 'Elysium',

  UTOPIA_PLANITIA = 'Utopia Planitia',
  VASTITAS_BOREALIS = 'Vastitas Borealis',
  TERRA_CIMMERIA = 'Terra Cimmeria',
  AMAZONIS_PLANITIA = 'Amazonis Planitia',

  ARABIA_TERRA = 'Arabia Terra',
  VASTITAS_BOREALIS_FAN = 'Vastitas Borealis Fan',
  AMAZONIS_PLANITIA_FAN = 'Amazonis Planitia Fan',
  TERRA_CIMMERIA_FAN = 'Terra Cimmeria Fan',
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

// When renaming a board, add the old name here so saved games and settings still load.
// Never give a board a name that was ever used before; it can't be told apart from the old one.
const BOARD_RENAMES = new Map<string, BoardName>([
  ['vastitas borealis novus', BoardName.VASTITAS_BOREALIS],
  ['terra cimmeria novus', BoardName.TERRA_CIMMERIA],
  ['vastitas borealis nova', BoardName.VASTITAS_BOREALIS],
  ['terra cimmeria nova', BoardName.TERRA_CIMMERIA],
  ['vastitas borealis', BoardName.VASTITAS_BOREALIS_FAN],
  ['amazonis p.', BoardName.AMAZONIS_PLANITIA_FAN],
  ['t. cimmeria', BoardName.TERRA_CIMMERIA_FAN],
  ['tharsis', BoardName.THARSIS],
  ['hellas', BoardName.HELLAS],
  ['elysium', BoardName.ELYSIUM],
  ['utopia planitia', BoardName.UTOPIA_PLANITIA],
  ['amazonis planitia', BoardName.AMAZONIS_PLANITIA],
  ['arabia terra', BoardName.ARABIA_TERRA],
]);

/** The current `BoardName` for `name`, which may be a board's former name. */
export function normalizeBoardName(name: string): BoardName {
  return BOARD_RENAMES.get(name) ?? name as BoardName;
}

// BoardName values are stored in saved games, so display names live here instead.
const TO_STRING_MAP = {
  [BoardName.THARSIS]: 'Tharsis',
  [BoardName.HELLAS]: 'Hellas',
  [BoardName.ELYSIUM]: 'Elysium',
  [BoardName.UTOPIA_PLANITIA]: 'Utopia Planitia',
  [BoardName.VASTITAS_BOREALIS]: 'Vastitas Borealis',
  [BoardName.TERRA_CIMMERIA]: 'Terra Cimmeria',
  [BoardName.AMAZONIS_PLANITIA]: 'Amazonis Planitia',
  [BoardName.ARABIA_TERRA]: 'Arabia Terra',
  [BoardName.VASTITAS_BOREALIS_FAN]: 'Vastitas Borealis (🪭)',
  [BoardName.AMAZONIS_PLANITIA_FAN]: 'Amazonis Planitia (🪭)',
  [BoardName.TERRA_CIMMERIA_FAN]: 'Terra Cimmeria (🪭)',
  [BoardName.HOLLANDIA]: 'Hollandia',
  [BoardName.GIGA]: 'GIGA',
  [BoardName.LEGACY_MARS]: 'Legacy Mars',
  [BoardName.LEGACY_GANYMEDE]: 'Legacy Ganymede',
  [BoardName.LEGACY_MEDEA]: 'Legacy Medea',
  [BoardName.LEGACY_PROXIMA]: 'Legacy Proxima',
} satisfies Record<BoardName, string>;

/** The untranslated name shown for `boardName`. */
export function boardNameToString(boardName: BoardName): string {
  return TO_STRING_MAP[boardName];
}
