import {expect} from 'chai';
import fs from 'fs';
import {RULES_GROUPS, RULES_PAGES, boardRulesUrl, headingId, rulesPage, rulesUrl} from '../../src/common/rules/RulesPages';
import {BoardName} from '../../src/common/boards/BoardName';

describe('RulesPages', () => {
  it('every page has its markdown file, starting with its title', () => {
    for (const page of RULES_PAGES) {
      const source = fs.readFileSync(`assets/rules/${page.slug}.md`, 'utf8');
      expect(source.startsWith(`# ${page.title}\n`), page.slug).is.true;
    }
  });

  it('the landing page lists every page under one of its groups, with a summary', () => {
    const groups = RULES_GROUPS.map((g) => g.group);
    for (const page of RULES_PAGES) {
      expect(groups, page.slug).includes(page.group);
      expect(page.summary.length, page.slug).greaterThan(10);
    }
    for (const group of groups) {
      expect(RULES_PAGES.some((p) => p.group === group), group).is.true;
    }
  });

  it('the landing page\'s own section links only to pages that exist', () => {
    const source = fs.readFileSync('assets/rules/whats-new.md', 'utf8');
    const slugs = [...source.matchAll(/\/rules\?page=([a-z0-9-]+)/g)].map((m) => m[1]);
    expect(slugs).is.not.empty;
    for (const slug of slugs) {
      expect(rulesPage(slug), slug).is.not.undefined;
    }
  });

  it('slugs are unique and safe', () => {
    const slugs = RULES_PAGES.map((p) => p.slug);
    expect(new Set(slugs).size).eq(slugs.length);
    for (const slug of slugs) {
      expect(slug).match(/^[a-z0-9-]+$/);
    }
  });

  it('lookup and url', () => {
    expect(rulesPage('giga-turmoil')?.title).eq('Giga Turmoil');
    expect(rulesPage('nope')).is.undefined;
    expect(rulesPage(null)).is.undefined;
    expect(rulesUrl('giga-turmoil')).eq('/rules?page=giga-turmoil');
  });

  it('headingId', () => {
    expect(headingId('What is it?')).eq('what-is-it');
    expect(headingId('Revealed → current party')).eq('revealed-current-party');
  });

  it('board links point at a page and, for Legacy boards, an existing section', () => {
    expect(boardRulesUrl(BoardName.THARSIS)).is.undefined;
    expect(boardRulesUrl(BoardName.GIGA)).eq('/rules?page=giga-board');
    const source = fs.readFileSync('assets/rules/legacy-of-mars.md', 'utf8');
    const ids = source.split('\n').filter((l) => l.startsWith('## ')).map((l) => headingId(l.substring(3)));
    for (const board of [BoardName.LEGACY_MARS, BoardName.LEGACY_GANYMEDE, BoardName.LEGACY_MEDEA, BoardName.LEGACY_PROXIMA]) {
      const url = boardRulesUrl(board)!;
      expect(url.startsWith('/rules?page=legacy-of-mars#'), board).is.true;
      expect(ids, board).contains(url.split('#')[1]);
    }
  });
});
