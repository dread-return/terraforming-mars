<!--
  The quick reference: a "?" fixed at the bottom right of the game page, right of the "Not affiliated..." notice.
  A click opens a panel with a few plain reminders for every expansion and option in this game, each beside its
  symbol (quickReference.ts), like the section dock's panels. Another click, its ×, or Esc closes it.
-->
<template>
  <div class="quick-reference" data-test="quick-reference">
    <button
      type="button"
      class="quick-reference__button"
      :class="{'quick-reference__button--open': open}"
      :title="$t('Quick reference: a reminder of every expansion in this game')"
      data-test="quick-reference-button"
      @click="open = !open">?</button>
    <Teleport to="body">
      <div v-if="open" class="quick-reference__panel" role="dialog" :aria-label="$t('Quick reference')" data-test="quick-reference-panel">
        <div class="quick-reference__header">
          <span class="quick-reference__title" v-i18n>Quick reference</span>
          <span class="quick-reference__subtitle" v-i18n>What's in this game</span>
          <button type="button" class="quick-reference__close" :title="$t('Close')" data-test="quick-reference-close" @click="open = false">×</button>
        </div>
        <div class="quick-reference__body">
          <div v-for="entry in entries" :key="entry.id" class="quick-reference__entry" :data-test="'quick-reference-' + entry.id">
            <div class="quick-reference__symbol">
              <div v-if="entry.icon !== undefined" class="create-game-expansion-icon" :class="entry.icon"></div>
            </div>
            <div class="quick-reference__text">
              <div class="quick-reference__name">
                <span v-i18n>{{ entry.title }}</span>
                <a v-if="entry.rules !== undefined" :href="entry.rules" target="_blank" class="quick-reference__rules" v-i18n>full rules</a>
              </div>
              <ul>
                <li v-for="(reminder, i) in entry.reminders" :key="i" v-i18n>{{ reminder }}</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue';
import {GameOptionsModel} from '@/common/models/GameOptionsModel';
import {quickReferenceFor} from '@/client/components/help/quickReference';

const props = defineProps<{
  gameOptions: GameOptionsModel,
}>();

const open = ref(false);
const entries = computed(() => quickReferenceFor(props.gameOptions));

function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    open.value = false;
  }
}

onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>
