/**
 * Lists the cards the card text house style (claude/card-text-style-2026-12-01.md) couldn't fix automatically, for a
 * person to go through:
 *  1. Rows of icons that are out of text order (tiles, global parameters, production, resources) but hold something
 *     the normaliser can't move safely (an OR, an arrow, text, a superscript...), so they were left as drawn.
 *  2. Discount wording: "pay N M€ less" next to "cost(s) N M€ less".
 *
 *   npx tsx src/tools/cardStyleAudit.ts > /tmp/card-style-audit.md
 */
import '@/server/init';
import {ALL_MODULE_MANIFESTS} from '../server/cards/AllManifests';
import {CardManifest} from '../server/cards/ModuleManifest';
import {ICard} from '../server/cards/ICard';
import {normalizeRenderData, resourceRank, rowGroup} from '../server/cards/render/normalizeRenderData';
import {isICardRenderItem, isICardRenderSymbol, isICardRenderEffect, isICardRenderCorpBoxAction, isICardRenderCorpBoxEffect,
  isICardRenderProductionBox, ItemType, isICardRenderRoot, ICardRenderRoot} from '../common/cards/render/Types';
import {CardRenderSymbolType} from '../common/cards/render/CardRenderSymbolType';
import {CardRenderItemType} from '../common/cards/render/CardRenderItemType';
import {MODULE_NAMES} from '../common/cards/GameModule';
import {CardType} from '../common/cards/CardType';

type Finding = {module: string, card: string, rows: Array<string>};

/** A short readable name for what's in a row. */
function describe(x: ItemType): string {
  if (typeof x === 'string') {
    return `"${x.slice(0, 20)}"`;
  }
  if (isICardRenderSymbol(x)) {
    return x.type === CardRenderSymbolType.OR ? 'OR' : x.type === CardRenderSymbolType.ARROW ? '→' : x.type === CardRenderSymbolType.SLASH ? '/' : x.type;
  }
  if (isICardRenderProductionBox(x)) {
    return '[production]';
  }
  if (isICardRenderItem(x)) {
    const name = CardRenderItemType[x.type as unknown as keyof typeof CardRenderItemType] ?? x.type;
    return `${x.amount !== undefined && x.amount !== -1 ? x.amount + ' ' : ''}${String(name).toLowerCase()}${x.text !== undefined ? ` "${x.text}"` : ''}${x.isSuperscript === true ? ' (superscript)' : ''}`;
  }
  return '(tile)';
}

/** Whether the row's movable icons are already in text order (group, then resource rank). */
function inOrder(row: Array<ItemType>): boolean {
  const keys = row.filter((x) => rowGroup(x) !== undefined).map((x) => [rowGroup(x) as number, rowGroup(x) === 3 ? resourceRank(x) : 0]);
  for (let i = 1; i < keys.length; i++) {
    if (keys[i][0] < keys[i - 1][0] || (keys[i][0] === keys[i - 1][0] && keys[i][1] < keys[i - 1][1])) {
      return false;
    }
  }
  return true;
}

function isBlocker(x: ItemType, i: number, row: Array<ItemType>): boolean {
  if (typeof x === 'string' || x === undefined) {
    return false;
  }
  if (isICardRenderSymbol(x)) {
    if (x.type === CardRenderSymbolType.NBSP || x.type === CardRenderSymbolType.ASTERIX) {
      return false;
    }
    // A minus in front of a resource is understood.
    if (x.type === CardRenderSymbolType.MINUS && i + 1 < row.length && rowGroup(row[i + 1]) === 3) {
      return false;
    }
    return true;
  }
  return rowGroup(x) === undefined;
}

function checkRows(rows: Array<Array<ItemType>>, out: Array<string>, isCorporation = false) {
  rows.forEach((fullRow, r) => {
    // A corporation's starting M€ stays first.
    const first = fullRow.findIndex((x) => typeof x !== 'string' && x !== undefined && !(isICardRenderSymbol(x) && x.type === CardRenderSymbolType.NBSP));
    const row = isCorporation && r === 0 && isICardRenderItem(fullRow[first]) && (fullRow[first] as {type: unknown}).type === CardRenderItemType.MEGACREDITS ?
      fullRow.filter((_, i) => i !== first) : fullRow;
    const movable = row.filter((x) => rowGroup(x) !== undefined);
    const blockers = row.filter((x, i) => isBlocker(x, i, row));
    // Rows with an arrow, a colon or a slash ("spend X → get Y", "X per city") are meant to read in that order.
    const ordering: ReadonlyArray<CardRenderSymbolType> = [CardRenderSymbolType.ARROW, CardRenderSymbolType.COLON, CardRenderSymbolType.SLASH, CardRenderSymbolType.EQUALS];
    const ordered = row.some((x) => isICardRenderSymbol(x) && ordering.includes(x.type));
    // Actions and effects are separated by markers that aren't symbols (the start of the effect half).
    const split = row.some((x) => typeof x === 'string' || (isICardRenderItem(x) && x.type === CardRenderItemType.TEXT && /^[:→]$/.test(x.text ?? '')));
    // Alternatives (A OR B) aren't in text order: each side is.
    const onlyOr = blockers.every((x) => isICardRenderSymbol(x) && x.type === CardRenderSymbolType.OR);
    if (movable.length >= 2 && blockers.length > 0 && !ordered && !split && !onlyOr && !inOrder(row)) {
      out.push(row.filter((x) => !(isICardRenderSymbol(x) && x.type === CardRenderSymbolType.NBSP)).map(describe).join(' '));
    }
    // Look inside effects, actions and corporation boxes too.
    for (const x of row) {
      if (isICardRenderEffect(x) || isICardRenderCorpBoxAction(x) || isICardRenderCorpBoxEffect(x) || isICardRenderRoot(x)) {
        checkRows((x as unknown as {rows: Array<Array<ItemType>>}).rows, out);
      }
    }
  });
}

const iconFindings: Array<Finding> = [];
const wording: Array<{module: string, card: string, text: string}> = [];
const seen = new Set<string>();

function visitCard(module: string, card: ICard) {
  if (seen.has(card.name)) {
    return;
  }
  seen.add(card.name);
  let render;
  try {
    render = card.metadata.renderData;
  } catch {
    return; // proxy cards have nothing to draw
  }
  if (render !== undefined) {
    // Each card instance has its own render data, so normalising it here (as the card export does) changes nothing else.
    const normalized = normalizeRenderData(render as ICardRenderRoot, {isCorporation: card.type === CardType.CORPORATION});
    const rows: Array<string> = [];
    checkRows((normalized as unknown as {rows: Array<Array<ItemType>>}).rows, rows, card.type === CardType.CORPORATION);
    if (rows.length > 0) {
      iconFindings.push({module, card: card.name, rows});
    }
  }
  const description = card.metadata?.description;
  const textOf = typeof description === 'string' ? description : (description as {text?: string} | undefined)?.text ?? '';
  const match = textOf.match(/[^.]*\b(pay|costs?)\s+\d+\s+M€\s+less[^.]*/i);
  if (match !== null) {
    wording.push({module, card: card.name, text: match[0].trim()});
  }
}

for (const manifest of ALL_MODULE_MANIFESTS) {
  for (const deck of [manifest.projectCards, manifest.corporationCards, manifest.preludeCards, manifest.ceoCards, manifest.standardProjects]) {
    for (const [, entry] of Object.entries(deck as CardManifest<ICard>)) {
      if (entry !== undefined) {
        visitCard(manifest.module, new entry.Factory());
      }
    }
  }
}

const byModule = (a: {module: string, card: string}, b: {module: string, card: string}) => a.module.localeCompare(b.module) || a.card.localeCompare(b.card);
iconFindings.sort(byModule);
wording.sort(byModule);
console.log(`# Cards to check by hand (${iconFindings.length} with icons out of text order, ${wording.length} with discount wording)\n`);
console.log('## 1. Icons out of text order\n');
console.log('Text order: costs > tiles > global parameters / TR > production > resources and cards. Each line is a row the normaliser left as drawn.\n');
let module = '';
for (const f of iconFindings) {
  if (f.module !== module) {
    module = f.module;
    console.log(`\n### ${MODULE_NAMES[module as keyof typeof MODULE_NAMES] ?? module}\n`);
  }
  console.log(`- **${f.card}**: ${f.rows.join('; ')}`);
}
console.log('\n## 2. Discount wording ("pay N M€ less" vs "cost N M€ less")\n');
const pay = wording.filter((w) => /\bpay\b/i.test(w.text));
const cost = wording.filter((w) => !/\bpay\b/i.test(w.text));
console.log(`"Pay … less": ${pay.length} cards. "Cost(s) … less": ${cost.length} cards.\n`);
for (const w of wording) {
  console.log(`- **${w.card}** (${MODULE_NAMES[w.module as keyof typeof MODULE_NAMES] ?? w.module}): ${w.text}`);
}
