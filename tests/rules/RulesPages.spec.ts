import {expect} from 'chai';
import fs from 'fs';
import {RULES_PAGES, headingId, rulesPage, rulesUrl} from '../../src/common/rules/RulesPages';

describe('RulesPages', () => {
  it('every page has its markdown file, starting with its title', () => {
    for (const page of RULES_PAGES) {
      const source = fs.readFileSync(`assets/rules/${page.slug}.md`, 'utf8');
      expect(source.startsWith(`# ${page.title}\n`), page.slug).is.true;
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
});
