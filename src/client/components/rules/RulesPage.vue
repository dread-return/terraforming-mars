<template>
  <div class="rules-page">
    <div class="rules-main">
      <div class="rules-topbar">
        <a href="/help" class="rules-back">&larr; Help</a>
        <span class="rules-crumb">Fan expansion rules</span>
      </div>
      <div v-if="page === undefined" class="rules-body">
        <h1>Fan expansion rules</h1>
        <p>How each fan expansion added to this copy of the game works. Pick one from the list.</p>
        <ul class="rules-index">
          <li v-for="p in pages" :key="p.slug">
            <a :href="url(p.slug)"><span v-if="p.icon !== undefined" :class="`create-game-expansion-icon expansion-icon-${p.icon}`"></span><span v-else class="create-game-expansion-icon rules-no-icon"></span>{{ p.title }}</a>
          </li>
        </ul>
        <p>Rules for the official expansions and the fan expansions that came with the game (Ares, The Moon, Pathfinders and so on) are on the <a :href="wiki" target="_blank">official project's wiki</a>.</p>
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
        <div class="rules-sidebar-title">Fan expansion rules</div>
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
import {RULES_PAGES, RulesPage, headingId, rulesPage, rulesUrl} from '@/common/rules/RulesPages';
import {WIKI} from '@/client/utils/WikiLinks';
import {setDocumentTitle} from '@/client/utils/documentTitle';

type TocEntry = {id: string, text: string, level: number};

export default defineComponent({
  name: 'RulesPage',
  data() {
    return {
      pages: RULES_PAGES,
      page: rulesPage(new URLSearchParams(window.location.search).get('page')) as RulesPage | undefined,
      html: '',
      error: false,
      toc: [] as Array<TocEntry>,
      wiki: `${WIKI}/Rulebooks`,
    };
  },
  mounted() {
    const page = this.page;
    setDocumentTitle(page === undefined ? 'Fan expansion rules' : `${page.title} rules`);
    if (page === undefined) {
      return;
    }
    fetch(`/assets/rules/${page.slug}.md`)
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
