/*
 * Prints test coverage grouped by area of the code: each card module, each server and common folder.
 *
 * Reads the `coverage-summary.json` files written by `npm run test:coverage`. Areas are sorted with the most
 * untested lines first, so the top of the table is where new tests would help most.
 *
 * Files no test ever loads are left out of the table and counted at the end. Most of them hold only types
 * (`IPlayer.ts`, `Behavior.ts`), which have no code to run; `--unloaded` lists them.
 *
 * Usage: npx tsx src/tools/coverageByArea.ts [--markdown] [--unloaded] [summary.json ...]
 */
import * as fs from 'fs';
import * as path from 'path';

type Counts = {total: number, covered: number};
type FileSummary = {lines: Counts, branches: Counts, functions: Counts};
type Area = {name: string, files: number, lines: Counts, branches: Counts, functions: Counts};

const DEFAULT_SUMMARIES: ReadonlyArray<string> = [
  'coverage/server/coverage-summary.json',
  'coverage/client/coverage-summary.json',
];

/* Name of the area a source file belongs to, such as `cards/mercury` or `server/bots`. */
function areaOf(file: string): string {
  const parts = path.relative(process.cwd(), file).split(path.sep);
  // parts[0] is 'src'.
  const side = parts[1];
  if (side === 'server' && parts[2] === 'cards' && parts.length > 4) {
    return `cards/${parts[3]}`;
  }
  if (side === 'client' && parts[2] === 'components' && parts.length > 4) {
    return `client/components/${parts[3]}`;
  }
  if (parts.length > 3) {
    return `${side}/${parts[2]}`;
  }
  return `${side} (top level)`;
}

function add(into: Counts, from: Counts): void {
  into.total += from.total;
  into.covered += from.covered;
}

function pct(c: Counts): string {
  return c.total === 0 ? '-' : `${(100 * c.covered / c.total).toFixed(1)}%`;
}

function main(): void {
  const args = process.argv.slice(2);
  const markdown = args.includes('--markdown');
  const files = args.filter((a) => !a.startsWith('--'));
  const summaries = (files.length > 0 ? files : DEFAULT_SUMMARIES).filter((f) => fs.existsSync(f));
  if (summaries.length === 0) {
    console.error('No coverage summary found. Run `npm run test:coverage` first.');
    process.exit(1);
  }

  const areas = new Map<string, Area>();
  const unloaded: Array<string> = [];
  for (const summary of summaries) {
    const data: Record<string, FileSummary> = JSON.parse(fs.readFileSync(summary, 'utf8'));
    for (const [file, s] of Object.entries(data)) {
      if (file === 'total') {
        continue;
      }
      // c8 gives a file no test loaded one placeholder function and no covered lines.
      if (s.lines.covered === 0 && s.functions.total <= 1) {
        unloaded.push(path.relative(process.cwd(), file));
        continue;
      }
      const name = areaOf(file);
      let area = areas.get(name);
      if (area === undefined) {
        area = {name, files: 0, lines: {total: 0, covered: 0}, branches: {total: 0, covered: 0}, functions: {total: 0, covered: 0}};
        areas.set(name, area);
      }
      area.files++;
      add(area.lines, s.lines);
      add(area.branches, s.branches);
      add(area.functions, s.functions);
    }
  }

  const sorted = [...areas.values()]
    .filter((a) => a.lines.total > 0)
    .sort((a, b) => (b.lines.total - b.lines.covered) - (a.lines.total - a.lines.covered));

  const header: ReadonlyArray<string> = ['Area', 'Files', 'Untested lines', 'Lines', 'Branches', 'Functions'];
  const rows = sorted.map((a) => [
    a.name,
    String(a.files),
    String(a.lines.total - a.lines.covered),
    pct(a.lines),
    pct(a.branches),
    pct(a.functions),
  ]);

  if (markdown) {
    console.log(`| ${header.join(' | ')} |`);
    console.log(`|${header.map((_, i) => i === 0 ? '---' : '---:').join('|')}|`);
    for (const row of rows) {
      console.log(`| ${row.join(' | ')} |`);
    }
  } else {
    const widths = header.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
    const line = (r: ReadonlyArray<string>) => r.map((c, i) => i === 0 ? c.padEnd(widths[i]) : c.padStart(widths[i])).join('  ');
    console.log(line(header));
    for (const row of rows) {
      console.log(line(row));
    }
  }

  console.log();
  console.log(`${unloaded.length} files are not loaded by any test (mostly type-only files); --unloaded lists them.`);
  if (args.includes('--unloaded')) {
    for (const file of unloaded.sort()) {
      console.log(markdown ? `- \`${file}\`` : `  ${file}`);
    }
  }
}

main();
