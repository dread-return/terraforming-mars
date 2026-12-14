<template>
  <div class="rules-page">
    <div class="rules-main">
      <div class="rules-topbar">
        <a href="/help" class="rules-back">&larr; Help</a>
        <a v-if="page !== undefined" href="/rules" class="rules-crumb">What's new in this version</a>
      </div>
      <div v-if="page === undefined" class="rules-body" ref="body">
        <h1>What's new in this version</h1>
        <p>This copy of Terraforming Mars is a fork of the <a href="https://github.com/terraforming-mars/terraforming-mars" target="_blank">official online version</a>, with many fan-made expansions, card packs, boards and options added on top. Each one has its own page explaining how it works here. Tick them in the create-game form; the &#9432; next to each one opens its page.</p>
        <template v-for="g in groups" :key="g.group">
          <h2 :id="g.group">{{ g.title }}</h2>
          <ul class="rules-index">
            <li v-for="p in pagesIn(g.group)" :key="p.slug">
              <a :href="url(p.slug)"><span v-if="p.icon !== undefined" :class="`create-game-expansion-icon expansion-icon-${p.icon}`"></span><span v-else class="create-game-expansion-icon rules-no-icon"></span>{{ p.title }}</a>
              <div class="rules-index-summary">{{ p.summary }}</div>
            </li>
          </ul>
        </template>
        <div v-html="html"></div>
        <p>For the rest of the game (the official expansions and the fan expansions that came with the official version, such as Ares, The Moon and Pathfinders), see the <a :href="wiki" target="_blank">official rulebooks</a> and the <a :href="changelog" target="_blank">official changelog</a>.</p>
      </div>
      <div v-else-if="error" class="rules-body">
        <h1>{{ page.title }}</h1>
        <p>This page could not be loaded.</p>
      </div>
      <div v-else class="rules-body" ref="body" v-html="html"></div>
    </div>
    <div class="rules-sidebar">
      <div v-if="toc.length > 0" class="rules-sidebar-box">
        <div class="rules-sidebar-title">On this page</div>
        <ul class="rules-toc">
          <li v-for="h in toc" :key="h.id" :class="`rules-toc-${h.level}`"><a :href="`#${h.id}`">{{ h.text }}</a></li>
        </ul>
      </div>
      <div class="rules-sidebar-box">
        <div class="rules-sidebar-title"><a href="/rules">What's new in this version</a></div>
        <ul class="rules-pages">
          <li v-for="p in pages" :key="p.slug" :class="{'rules-current': page !== undefined && p.slug === page.slug}">
            <a :href="url(p.slug)"><span v-if="p.icon !== undefined" :class="`create-game-expansion-icon expansion-icon-${p.icon}`"></span><span v-else class="create-game-expansion-icon rules-no-icon"></span>{{ p.title }}</a>
          </li>
        </ul>
        <div class="rules-sidebar-foot"><a :href="wiki" target="_blank">Official expansions (wiki) &#8599;</a></div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import {defineComponent} from 'vue';
import {renderMarkdown} from '@/client/markdown/markdown';
import {RULES_GROUPS, RULES_PAGES, RulesGroup, RulesPage, headingId, rulesPage, rulesUrl} from '@/common/rules/RulesPages';
import {WIKI, WIKI_URLS} from '@/client/utils/WikiLinks';
import {setDocumentTitle} from '@/client/utils/documentTitle';

type TocEntry = {id: string, text: string, level: number};

export default defineComponent({
  name: 'RulesPage',
  data() {
    return {
      pages: RULES_PAGES,
      groups: RULES_GROUPS,
      changelog: WIKI_URLS.changelog,
      page: rulesPage(new URLSearchParams(window.location.search).get('page')) as RulesPage | undefined,
      html: '',
      error: false,
      toc: [] as Array<TocEntry>,
      wiki: `${WIKI}/Rulebooks`,
    };
  },
  mounted() {
    const page = this.page;
    setDocumentTitle(page === undefined ? 'What\'s new in this version' : `${page.title} rules`);
    // The landing page adds the changes that have no page of their own (whats-new.md) below the page list.
    fetch(`/assets/rules/${page === undefined ? 'whats-new' : page.slug}.md`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`${response.status} ${response.statusText}`);
        }
        return response.text();
      })
      .then((source) => {
        this.html = renderMarkdown(source, {translate: false});
        this.$nextTick(() => this.decorate());
      })
      .catch((err) => {
        console.error(err);
        this.error = true;
      });
  },
  methods: {
    pagesIn(group: RulesGroup): ReadonlyArray<RulesPage> {
      return this.pages.filter((p) => p.group === group);
    },
    url(slug: string): string {
      return rulesUrl(slug);
    },
    /** Gives headings anchors, builds the table of contents, and keeps links within the rules pages in this tab. */
    decorate(): void {
      const body = this.$refs.body as HTMLElement | undefined;
      if (body === undefined) {
        return;
      }
      const toc: Array<TocEntry> = [];
      const used = new Set<string>();
      body.querySelectorAll('h2, h3').forEach((h) => {
        let id = headingId(h.textContent ?? '');
        for (let n = 1; used.has(id); n++) {
          id = `${headingId(h.textContent ?? '')}-${n}`;
        }
        used.add(id);
        h.id = id;
        toc.push({id, text: h.textContent ?? '', level: h.tagName === 'H2' ? 2 : 3});
      });
      body.querySelectorAll('a').forEach((a) => {
        const href = a.getAttribute('href') ?? '';
        if (href.startsWith('#') || href.startsWith('/')) {
          a.removeAttribute('target');
        }
      });
      this.toc = toc;
      if (window.location.hash !== '') {
        document.getElementById(window.location.hash.substring(1))?.scrollIntoView();
      }
    },
  },
});
</script>
