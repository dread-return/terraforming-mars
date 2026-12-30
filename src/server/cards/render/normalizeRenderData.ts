/*
 * House style for card faces, applied to every card when the client's cards.json is built
 * (export_card_rendering.ts), so each card follows the same layout rules without each card file
 * having to get them right by hand. Rules (Leo, 2026-12-01):
 *
 *  1. Production boxes list resources in player-board order: M€ > steel > titanium > plants >
 *     energy > heat. Decreases and increases stay separate: decreases first, on their own line
 *     (with a minus), then increases on the next line (with a plus).
 *  2. Repeated icons: the same icon is drawn at most 3 times; from 4 on it is a number and one
 *     icon (CardRenderItem does the digit; here neighbouring identical icons are merged first).
 *  3. "Per X" goes inside the production box: "[M€] / Jovian tag" becomes "[M€ / Jovian tag]". When the
 *     box has several icons, each gets its own line with its own "/ X".
 *  4. Rows of simple icons read in the same order as the card text: tiles and global
 *     parameters first, then production, then resources and cards (resources again in
 *     player-board order). A corporation's starting M€ stays first.
 *  5. A row right below a line of words stays there, as drawn: "Opponents may not remove your" is about the icons
 *     under it (Lunar Security Stations).
 *
 * Anything this can't safely read (production boxes with OR, text, arrows; rows with symbols
 * other than spacing) is left exactly as the card file drew it.
 */
import {CardRenderItemType} from '../../../common/cards/render/CardRenderItemType';
import {CardRenderSymbolType} from '../../../common/cards/render/CardRenderSymbolType';
import {Size} from '../../../common/cards/render/Size';
import {
  ICardRenderItem, ICardRenderRoot, ItemType,
  isICardRenderItem, isICardRenderProductionBox, isICardRenderSymbol, isICardRenderTile,
} from '../../../common/cards/render/Types';
import {CardRenderSymbol} from './CardRenderSymbol';
import {showDigitFor} from './CardRenderItem';

export const RESOURCE_ORDER: ReadonlyArray<CardRenderItemType> = [
  CardRenderItemType.MEGACREDITS,
  CardRenderItemType.STEEL,
  CardRenderItemType.TITANIUM,
  CardRenderItemType.PLANTS,
  CardRenderItemType.ENERGY,
  CardRenderItemType.HEAT,
];

const TILE_ITEMS: ReadonlyArray<CardRenderItemType> = [
  CardRenderItemType.CITY,
  CardRenderItemType.OFF_WORLD_CITY,
  CardRenderItemType.CITY_ON_OCEAN_AREA,
  CardRenderItemType.GREENERY,
  CardRenderItemType.OCEANS,
  CardRenderItemType.EMPTY_TILE,
  CardRenderItemType.EMPTY_TILE_GOLDEN,
  CardRenderItemType.EMPTY_TILE_SPECIAL,
  CardRenderItemType.CITY_OR_SPECIAL_TILE,
  CardRenderItemType.MOON_HABITAT,
  CardRenderItemType.MOON_ROAD,
  CardRenderItemType.MOON_MINE,
];

const GLOBAL_ITEMS: ReadonlyArray<CardRenderItemType> = [
  CardRenderItemType.TEMPERATURE,
  CardRenderItemType.OXYGEN,
  CardRenderItemType.VENUS,
  CardRenderItemType.TR,
  CardRenderItemType.MOON_HABITAT_RATE,
  CardRenderItemType.MOON_MINING_RATE,
  CardRenderItemType.MOON_LOGISTIC_RATE,
];

/** Icons that may be merged with an identical neighbour into one icon with a bigger amount. */
const MERGEABLE: ReadonlyArray<CardRenderItemType> = [
  ...RESOURCE_ORDER.filter((t) => t !== CardRenderItemType.MEGACREDITS),
  CardRenderItemType.CARDS,
  CardRenderItemType.TAG,
  CardRenderItemType.RESOURCE,
  CardRenderItemType.WILD,
];

function isSymbol(x: ItemType, type?: CardRenderSymbolType): boolean {
  return isICardRenderSymbol(x) && (type === undefined || x.type === type);
}

function isResource(x: ItemType): x is ICardRenderItem {
  return isICardRenderItem(x) && RESOURCE_ORDER.includes(x.type);
}

type Term = {sign: 1 | -1, type: CardRenderItemType, items: Array<ItemType>};

/** The card's real production change (behavior.production), used to tell which drawn icons are decreases. */
export type ProductionHint = Partial<Record<'megacredits' | 'steel' | 'titanium' | 'plants' | 'energy' | 'heat', number>>;

/** Reads a production box as signed terms ("-1 energy", "+1 M€ / 2 Jovian tags"). Undefined when it can't. */
function readProductionBox(rows: Array<Array<ItemType>>, hint?: ProductionHint): {terms: Array<Term>, perRow: Array<number>} | undefined {
  const terms: Array<Term> = [];
  const perRow: Array<number> = [];
  for (const row of rows) {
    // A new line starts with increases unless it has its own minus (cards draw "- energy" then "3 M€" below it).
    let sign: 1 | -1 = 1;
    let count = 0;
    for (let i = 0; i < row.length; i++) {
      const x = row[i];
      if (isSymbol(x, CardRenderSymbolType.MINUS)) {
        sign = -1;
      } else if (isSymbol(x, CardRenderSymbolType.PLUS)) {
        sign = 1;
      } else if (isSymbol(x, CardRenderSymbolType.NBSP)) {
        // spacing only
      } else if (isResource(x)) {
        if (x.isSuperscript) {
          return undefined;
        }
        let own: 1 | -1 = x.amountInside && (x.amount ?? 0) < 0 ? -1 : sign;
        const real = hint?.[x.type as keyof ProductionHint];
        if (!x.anyPlayer && typeof real === 'number' && real !== 0) {
          own = real < 0 ? -1 : 1;
        }
        const items: Array<ItemType> = [x];
        // "per X" suffix: / followed by tags or other icons, up to the next resource or sign.
        if (i + 1 < row.length && isSymbol(row[i + 1], CardRenderSymbolType.SLASH)) {
          let j = i + 1;
          while (j < row.length && !isResource(row[j]) && !isSymbol(row[j], CardRenderSymbolType.MINUS) && !isSymbol(row[j], CardRenderSymbolType.PLUS)) {
            if (typeof row[j] === 'string') {
              return undefined;
            }
            items.push(row[j]);
            j++;
          }
          i = j - 1;
        }
        terms.push({sign: own, type: x.type, items});
        count++;
      } else {
        return undefined;
      }
    }
    perRow.push(count);
  }
  return {terms, perRow};
}

function sortTerms(terms: Array<Term>): Array<Term> {
  // Stable sort by board order.
  return terms
    .map((t, i) => ({t, i}))
    .sort((a, b) => (RESOURCE_ORDER.indexOf(a.t.type) - RESOURCE_ORDER.indexOf(b.t.type)) || (a.i - b.i))
    .map((x) => x.t);
}

function asPositive(term: Term): Array<ItemType> {
  const [first, ...rest] = term.items;
  if (isICardRenderItem(first) && first.amountInside && (first.amount ?? 0) < 0) {
    first.amount = -(first.amount ?? 0);
  }
  return [first, ...rest];
}

/** Most icons on one line of a production box before it wraps. */
const MAX_ICONS_PER_LINE = 3;

/** How many icons a term draws: M€ and numbers count as one. */
function iconWidth(t: Term): number {
  const x = t.items[0];
  if (!isICardRenderItem(x) || x.amountInside || x.showDigit) {
    return 1;
  }
  return Math.max(1, Math.abs(x.amount ?? 1));
}

/**
 * Lays out one side (decreases or increases) of a production box: the sign, then the icons, wrapping so a
 * "per X" icon gets a line of its own and a line holds at most MAX_ICONS_PER_LINE icons.
 */
function sideRows(terms: Array<Term>, sign: ItemType, negative: boolean): Array<Array<ItemType>> {
  const rows: Array<Array<ItemType>> = [];
  let row: Array<ItemType> = [sign];
  let width = 0;
  const flush = () => {
    if (row.some((x) => !isICardRenderSymbol(x))) {
      rows.push(row);
    }
    row = [];
    width = 0;
  };
  for (const t of terms) {
    const perX = t.items.length > 1;
    const w = iconWidth(t);
    if (width > 0 && (perX || width + w > MAX_ICONS_PER_LINE)) {
      flush();
    }
    row.push(...(negative ? asPositive(t) : t.items));
    width += w;
    if (perX) {
      flush();
    }
  }
  flush();
  return rows;
}

export function normalizeProductionBox(rows: Array<Array<ItemType>>, hint?: ProductionHint): Array<Array<ItemType>> {
  const read = readProductionBox(rows, hint);
  if (read === undefined || read.terms.length === 0) {
    return rows;
  }
  const negatives = sortTerms(read.terms.filter((t) => t.sign === -1));
  const positives = sortTerms(read.terms.filter((t) => t.sign === 1));

  if (negatives.length > 0 && positives.length > 0) {
    return [
      ...sideRows(negatives, CardRenderSymbol.minus(Size.MEDIUM), true),
      ...sideRows(positives, CardRenderSymbol.plus(Size.MEDIUM), false),
    ];
  }

  // One side only: keep the card's own line breaks and signs, just put the icons in order.
  const sorted = negatives.length > 0 ? negatives : positives;
  if (sorted.every((t, i) => t === read.terms[i])) {
    return rows;
  }
  const out: Array<Array<ItemType>> = [];
  let k = 0;
  rows.forEach((row, r) => {
    const lead = row.filter((x, i) => i < row.findIndex((y) => isResource(y)) && isICardRenderSymbol(x));
    const newRow: Array<ItemType> = [...lead];
    for (let n = 0; n < read.perRow[r]; n++) {
      newRow.push(...sorted[k++].items);
    }
    out.push(newRow);
  });
  return out;
}

function sameIcon(a: ItemType, b: ItemType): boolean {
  if (!isICardRenderItem(a) || !isICardRenderItem(b)) {
    return false;
  }
  return a.type === b.type &&
    MERGEABLE.includes(a.type) &&
    a.tag === b.tag &&
    a.resource === b.resource &&
    a.secondaryTag === b.secondaryTag &&
    a.anyPlayer === b.anyPlayer &&
    a.isSuperscript === b.isSuperscript &&
    a.size === b.size &&
    a.cancelled === b.cancelled &&
    a.innerText === undefined && b.innerText === undefined &&
    !a.amountInside && !b.amountInside &&
    !a.clone && !b.clone &&
    (a.amount ?? 1) > 0 && (b.amount ?? 1) > 0;
}

/** Merges neighbouring identical icons (energy, energy, energy, energy → 4 energy). */
export function mergeRepeatedIcons(row: Array<ItemType>): Array<ItemType> {
  const out: Array<ItemType> = [];
  for (const x of row) {
    const prev = out[out.length - 1];
    if (prev !== undefined && sameIcon(prev, x)) {
      const p = prev as ICardRenderItem;
      p.amount = (p.amount ?? 1) + ((x as ICardRenderItem).amount ?? 1);
      if (p.showDigit === undefined) {
        p.showDigit = showDigitFor(p.amount);
      }
    } else {
      out.push(x);
    }
  }
  return out;
}

/** Order group of a simple icon in a row: 0 tile, 1 global parameter, 2 production, 3 resource, or undefined. */
/** Exported for src/tools/cardStyleAudit.ts. */
export function rowGroup(x: ItemType): number | undefined {
  if (isICardRenderTile(x)) {
    return 0;
  }
  if (isICardRenderProductionBox(x)) {
    return 2;
  }
  if (!isICardRenderItem(x) || x.isSuperscript || x.innerText !== undefined) {
    return undefined;
  }
  if (TILE_ITEMS.includes(x.type)) {
    return 0;
  }
  if (GLOBAL_ITEMS.includes(x.type)) {
    return 1;
  }
  if (RESOURCE_ORDER.includes(x.type) || x.type === CardRenderItemType.CARDS || x.type === CardRenderItemType.RESOURCE) {
    return 3;
  }
  return undefined;
}

/** Standard resources in board order, then cards, then card resources (animals, microbes, ...). */
/** Exported for src/tools/cardStyleAudit.ts. */
export function resourceRank(x: ItemType): number {
  if (isICardRenderItem(x)) {
    const i = RESOURCE_ORDER.indexOf(x.type);
    if (i >= 0) {
      return i;
    }
    return x.type === CardRenderItemType.CARDS ? RESOURCE_ORDER.length : RESOURCE_ORDER.length + 1;
  }
  return 0;
}

type Unit = {els: Array<ItemType>, g: number, r: number, i: number};

/**
 * Reads a row of simple icons as units: an icon (with a following "*"), or a cost ("- 2 titanium").
 * Undefined when the row has anything else (OR, slash, arrow, text, effects).
 */
function readUnits(row: Array<ItemType>, pinFirst: boolean): {units: Array<Unit>, slots: Array<number>} | undefined {
  const units: Array<Unit> = [];
  const slots: Array<number> = [];
  let pinned = false;
  for (let i = 0; i < row.length; i++) {
    const x = row[i];
    // Spacing, and an action's or effect's description (a string at the end of its result row), stay put.
    if (isSymbol(x, CardRenderSymbolType.NBSP) || typeof x === 'string' || x === undefined) {
      continue;
    }
    slots.push(i);
    if (isSymbol(x, CardRenderSymbolType.MINUS) && i + 1 < row.length && isResource(row[i + 1])) {
      const next = row[i + 1] as ICardRenderItem;
      // Your own cost or loss ("Spend 2 titanium") comes first, like in the card text; taking from
      // another player ("Remove up to 3 plants from any player") comes last.
      const els: Array<ItemType> = [x, next];
      i++;
      while (i + 1 < row.length && isSymbol(row[i + 1], CardRenderSymbolType.ASTERIX)) {
        els.push(row[++i]);
      }
      units.push({els, g: next.anyPlayer ? 4 : -1, r: resourceRank(next), i: units.length});
      continue;
    }
    let g = rowGroup(x);
    if (g === undefined) {
      return undefined;
    }
    if (pinFirst && !pinned && isICardRenderItem(x) && x.type === CardRenderItemType.MEGACREDITS) {
      g = -2; // a corporation's starting M€
      pinned = true;
    }
    const els: Array<ItemType> = [x];
    while (i + 1 < row.length && isSymbol(row[i + 1], CardRenderSymbolType.ASTERIX)) {
      els.push(row[++i]);
    }
    units.push({els, g, r: g === 3 ? resourceRank(x) : 0, i: units.length});
  }
  return {units, slots};
}

function writeUnits(row: Array<ItemType>, slots: Array<number>, original: Array<Unit>, sorted: Array<Unit>): Array<ItemType> {
  // Spacing stays where it was; the units fill the other places in their new order.
  const out: Array<ItemType> = [];
  let k = 0;
  for (let i = 0; i < row.length; i++) {
    if (k < slots.length && slots[k] === i) {
      out.push(...sorted[k].els);
      i += original[k].els.length - 1;
      k++;
    } else {
      out.push(row[i]);
    }
  }
  return out;
}

const byGroup = (a: Unit, b: Unit) => (a.g - b.g) || (a.r - b.r) || (a.i - b.i);

/**
 * Puts a row of simple icons in text order (costs, tiles, global parameters, production, resources).
 * Rows with any other kind of icon or symbol are left alone. The spacing between icons stays where it was.
 */
export function orderRow(row: Array<ItemType>, pinFirst: boolean): Array<ItemType> {
  const read = readUnits(row, pinFirst);
  if (read === undefined || read.units.length < 2) {
    return row;
  }
  const sorted = [...read.units].sort(byGroup);
  if (sorted.every((s, k) => s === read.units[k])) {
    return row;
  }
  return writeUnits(row, read.slots, read.units, sorted);
}

/** True when the row above `rows[r]` is only words, which are about the icons in `rows[r]`. */
function isBelowWords(rows: Array<Array<ItemType>>, r: number): boolean {
  const above = rows[r - 1]?.filter((x) => !isSymbol(x, CardRenderSymbolType.NBSP)) ?? [];
  return above.length > 0 && above.every((x) => isICardRenderItem(x) && x.type === CardRenderItemType.TEXT);
}

/**
 * Puts neighbouring rows of simple icons in text order too (a production row above a city row becomes
 * city row, then production row). Only rows that orderRow can read take part; any other row stays put
 * and splits the card into separate runs.
 */
function inversions(xs: Array<number>): number {
  let n = 0;
  for (let i = 0; i < xs.length; i++) {
    for (let j = i + 1; j < xs.length; j++) {
      if (xs[i] > xs[j]) {
        n++;
      }
    }
  }
  return n;
}

export function orderRows(rows: Array<Array<ItemType>>, pinRow: number): Array<Array<ItemType>> {
  const out = [...rows];
  let start = 0;
  while (start < out.length) {
    let end = start;
    const runs: Array<{row: Array<ItemType>, min: number, max: number, groups: Array<number>, i: number}> = [];
    while (end < out.length) {
      const read = out[end].length > 0 && !isBelowWords(out, end) ? readUnits(out[end], end === pinRow) : undefined;
      if (read === undefined || read.units.length === 0) {
        break;
      }
      const gs = read.units.map((u) => u.g);
      runs.push({row: out[end], min: Math.min(...gs), max: Math.max(...gs), groups: gs, i: runs.length});
      end++;
    }
    if (runs.length > 1) {
      const sorted = [...runs].sort((a, b) => (a.min - b.min) || (a.max - b.max) || (a.i - b.i));
      if (inversions(sorted.map((x) => x.groups).flat()) < inversions(runs.map((x) => x.groups).flat())) {
        sorted.forEach((s, k) => out[start + k] = s.row);
      }
    }
    start = end + 1;
  }
  return out;
}

function hasRows(x: ItemType): x is ItemType & {rows: Array<Array<ItemType>>} {
  return typeof x !== 'string' && x !== undefined && Array.isArray((x as {rows?: unknown}).rows);
}

/** Icons that can follow a production box's slash as its "per X" (not standard resources or boxes, which mean OR). */
function isPerItem(x: ItemType): boolean {
  if (isICardRenderTile(x)) {
    return true;
  }
  if (!isICardRenderItem(x) || isResource(x)) {
    return false;
  }
  return true;
}

/** Moves a "/ X" that follows a production box into the box. */
export function absorbPerSuffix(row: Array<ItemType>): Array<ItemType> {
  const out = [...row];
  for (let i = 0; i < out.length; i++) {
    const box = out[i];
    if (!isICardRenderProductionBox(box)) {
      continue;
    }
    if (i + 2 >= out.length || !isSymbol(out[i + 1], CardRenderSymbolType.SLASH) || !isPerItem(out[i + 2])) {
      continue;
    }
    let j = i + 1;
    const suffix: Array<ItemType> = [];
    while (j < out.length && (isSymbol(out[j], CardRenderSymbolType.SLASH) || isPerItem(out[j]))) {
      if (isSymbol(out[j], CardRenderSymbolType.SLASH) && !(j + 1 < out.length && isPerItem(out[j + 1]))) {
        break;
      }
      suffix.push(out[j]);
      j++;
    }
    const read = readProductionBox(box.rows);
    if (read === undefined || read.terms.length === 0 ||
      read.terms.some((t) => t.items.length > 1) ||
      new Set(read.terms.map((t) => t.sign)).size > 1) {
      continue;
    }
    if (read.terms.length === 1) {
      box.rows[box.rows.length - 1].push(...suffix);
    } else {
      const lead = box.rows[0].filter((x) => isSymbol(x, CardRenderSymbolType.MINUS) || isSymbol(x, CardRenderSymbolType.PLUS));
      box.rows = sortTerms(read.terms).map((t, k) => [...(k === 0 ? lead : []), ...t.items, ...suffix]);
    }
    out.splice(i + 1, suffix.length);
  }
  return out;
}

function visit(rows: Array<Array<ItemType>>, hint?: ProductionHint): Array<Array<ItemType>> {
  return rows.map((row) => {
    const merged = absorbPerSuffix(mergeRepeatedIcons(row));
    for (const x of merged) {
      if (isICardRenderProductionBox(x)) {
        x.rows = normalizeProductionBox(visit(x.rows), hint);
      } else if (hasRows(x)) {
        // Production boxes inside actions and effects aren't the card's play effect: no hint there.
        // Their rows (cause, arrow, result) get the same icon order as the card's own rows.
        x.rows = visit(x.rows).map((r) => orderRow(r, false));
      }
    }
    return merged;
  });
}

export function normalizeRenderData(root: ICardRenderRoot, options: {isCorporation?: boolean, production?: ProductionHint} = {}): ICardRenderRoot {
  if (root === undefined || !Array.isArray(root.rows)) {
    return root;
  }
  const rows = visit(root.rows, options.production);
  const firstRow = rows.findIndex((row) => row.length > 0);
  const pinRow = options.isCorporation === true ? firstRow : -1;
  root.rows = orderRows(rows.map((row, r) => isBelowWords(rows, r) ? row : orderRow(row, r === pinRow)), pinRow);
  return root;
}
