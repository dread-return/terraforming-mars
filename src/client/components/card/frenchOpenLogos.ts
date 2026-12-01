import {CardName} from '@/common/cards/CardName';

/**
 * French Open corporations: their names as playful logos (the source cards are text only).
 * Rendered by EternityCorpLogo; fonts and colours are in src/styles/frenchopen.less (`.et-logo-fo-<slug>`).
 */
export const FRENCH_OPEN_LOGOS: Partial<Record<CardName, {slug: string, lines: ReadonlyArray<string>}>> = {
  [CardName.DESERTRON]: {slug: 'fo-desertron', lines: ['DESERTRON', 'we move cities']},
  [CardName.GREENPOWER]: {slug: 'fo-greenpower', lines: ['Green', 'Power']},
  [CardName.THIEVES_GUILD]: {slug: 'fo-thieves', lines: ['THIEVES\' GUILD', 'every sleeve counts']},
  [CardName.WORKERS_GUILD]: {slug: 'fo-workers', lines: ['WORKERS\'', 'GUILD']},
  [CardName.LUDOPHILES]: {slug: 'fo-ludophiles', lines: ['Ludophiles', 'of Asnières and Beyond']},
  [CardName.GREEN_SUN]: {slug: 'fo-greensun', lines: ['GREEN SUN', 'Soleil Vert']},
  [CardName.WORLD_SERIES_OF_MARS]: {slug: 'fo-wsom', lines: ['WORLD SERIES', '♠ OF MARS ♥']},
};
