<!--
  "Recommended setups" on the create-game page: a folded list of ready-made groups of expansions and options
  (recommendedSetups.ts). A click ticks that group; everything can still be changed by hand afterwards.
-->
<template>
  <details class="recommended-setups" data-test="recommended-setups" :open="open" @toggle="onToggle">
    <summary class="recommended-setups__summary">
      <span v-i18n>Recommended setups</span>
      <span class="recommended-setups__hint" v-i18n>Not sure what to pick? Start from one of these.</span>
    </summary>
    <div class="recommended-setups__list">
      <button
        v-for="setup in setups"
        :key="setup.id"
        type="button"
        class="recommended-setups__setup"
        :class="{'recommended-setups__setup--active': setup.id === activeId}"
        :data-test="'setup-' + setup.id"
        @click="emit('apply', setup)">
        <div class="recommended-setups__name" v-i18n>{{ setup.name }}</div>
        <div class="recommended-setups__description" v-i18n>{{ setup.description }}</div>
        <div class="recommended-setups__icons">
          <div v-for="expansion in setup.expansions" :key="expansion" class="create-game-expansion-icon" :class="icons[expansion]" :title="moduleNames[expansion]"></div>
        </div>
      </button>
    </div>
  </details>
</template>

<script setup lang="ts">
import {ref} from 'vue';
import {MODULE_NAMES} from '@/common/cards/GameModule';
import {EXPANSION_ICONS} from '@/client/utils/expansionIcons';
import {RECOMMENDED_SETUPS, RecommendedSetup} from '@/client/components/create/recommendedSetups';

defineProps<{
  /** The setup the form matches right now, if any. */
  activeId: string | undefined,
}>();

const emit = defineEmits<{
  (e: 'apply', setup: RecommendedSetup): void;
}>();

const setups = RECOMMENDED_SETUPS;
const icons = EXPANSION_ICONS;
const moduleNames = MODULE_NAMES;
const open = ref(true);

function onToggle(event: Event) {
  open.value = (event.target as HTMLDetailsElement).open;
}
</script>
