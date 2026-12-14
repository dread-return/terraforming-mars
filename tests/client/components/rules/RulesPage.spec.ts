import {mount, flushPromises} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import RulesPage from '@/client/components/rules/RulesPage.vue';
import {RULES_GROUPS, RULES_PAGES} from '@/common/rules/RulesPages';

describe('RulesPage', () => {
  let originalFetch: typeof global.fetch;
  let fetched: Array<string>;

  beforeEach(() => {
    originalFetch = global.fetch;
    fetched = [];
    global.fetch = (url: string | URL | Request) => {
      fetched.push(String(url));
      return Promise.resolve({ok: true, text: () => Promise.resolve('## Other changes\n\nSome text.')} as Response);
    };
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('the landing page lists every page by group, then the other changes', async () => {
    const wrapper = mount(RulesPage, {...globalConfig});
    await flushPromises();
    expect(wrapper.find('h1').text()).eq('What\'s new in this version');
    const headings = wrapper.findAll('h2').map((h) => h.text());
    expect(headings).deep.eq([...RULES_GROUPS.map((g) => g.title), 'Other changes']);
    const links = wrapper.findAll('.rules-index a').map((a) => a.attributes('href'));
    expect(links).has.members(RULES_PAGES.map((p) => `/rules?page=${p.slug}`));
    expect(wrapper.text()).contains(RULES_PAGES[0].summary);
    expect(fetched).deep.eq(['/assets/rules/whats-new.md']);
  });

  it('the start screen\'s "What\'s new?" button opens the landing page', async () => {
    const StartScreen = (await import('@/client/components/StartScreen.vue')).default;
    const wrapper = mount(StartScreen, {...globalConfig});
    expect(wrapper.find('.start-screen-link--changelog').attributes('href')).eq('rules');
  });
});
