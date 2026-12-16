<!--
  A foldable part of the game page (milestones and awards, Turmoil, the tracks, colonies…): a header bar with the
  section's icon and name; a click on it folds the section away or opens it again. Remembered between visits
  (boardSections.ts). The section dock can still open a folded section over the page.
-->
<template>
  <section
    class="board-section"
    :class="['board-section--' + sectionKey, {'board-section--collapsed': collapsed}]"
    :id="info.pageId"
    :data-test="'board-section-' + sectionKey">
    <a class="hotkey-target"></a>
    <div class="board-section__bar">
      <button
        type="button"
        class="board-section__header"
        :aria-expanded="!collapsed"
        :title="$t(collapsed ? 'Click to show this section' : 'Click to fold this section away')"
        data-test="board-section-header"
        @click="toggleCollapsed(sectionKey)">
        <span class="board-section__chevron"></span>
        <i class="section-icon" :class="'section-icon--' + info.icon"></i>
        <span class="board-section__title" v-i18n>{{ info.label }}</span>
        <span v-if="collapsed" class="board-section__hint" v-i18n>(hidden)</span>
      </button>
      <!-- What must stay in sight while the section is folded (Turmoil: the policy and the crises in play). -->
      <div v-if="collapsed && slots.folded !== undefined" class="board-section__folded" data-test="board-section-folded">
        <slot name="folded"></slot>
      </div>
    </div>
    <div v-show="!collapsed" class="board-section__body" data-test="board-section-body">
      <slot></slot>
    </div>
  </section>
</template>

<script setup lang="ts">
import {computed, useSlots} from 'vue';
import {isCollapsed, SECTIONS, SectionKey, toggleCollapsed} from '@/client/components/sections/boardSections';

const props = defineProps<{
  sectionKey: SectionKey,
}>();

const slots = useSlots();
const info = computed(() => SECTIONS[props.sectionKey]);
const collapsed = computed(() => isCollapsed(props.sectionKey));
</script>
