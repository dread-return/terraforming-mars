<!--
  What rules right now, small enough to sit beside Turmoil's header when the section is folded away: the ruling party,
  its policy symbol (hover for its text) and the crises in play (hover for what each bans). Continuous effects stay in
  sight however much of the page is folded (Leo, 2026-12-16). A click opens Turmoil over the page from the dock.
-->
<template>
  <div class="turmoil-summary" data-test="turmoil-summary">
    <template v-if="turmoil.ruling !== undefined">
      <div :class="'party-name party-name--' + partyCss(turmoil.ruling)" class="turmoil-summary__party" v-i18n>{{ turmoil.ruling }}</div>
      <div v-if="policy !== undefined" class="turmoil-summary__policy" data-test="turmoil-summary-policy">
        <TurmoilAgenda :id="policy" />
      </div>
    </template>
    <button
      v-for="crisis in crises"
      :key="crisis.name"
      type="button"
      class="turmoil-summary__crisis"
      :title="crisis.name + ': ' + bans(crisis.name)"
      :data-test="'turmoil-summary-crisis-' + crisis.name"
      @click="openTurmoil()">
      <img :src="image(crisis.name)" :alt="crisis.name">
      <span class="turmoil-summary__crisis-name">{{ crisis.name }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {PARTY_AGENDA_KEYS, TurmoilModel} from '@/common/models/TurmoilModel';
import {PartyName} from '@/common/turmoil/PartyName';
import {PolicyId} from '@/common/turmoil/Types';
import {CrisisName, crisisImage, describeCrisisBans} from '@/common/turmoil/Crises';
import TurmoilAgenda from '@/client/components/turmoil/TurmoilAgenda.vue';
import {poppedSection, togglePopped} from '@/client/components/sections/boardSections';

const props = defineProps<{
  turmoil: TurmoilModel,
}>();

const policy = computed((): PolicyId | undefined => {
  const ruling = props.turmoil.ruling;
  if (ruling === undefined) {
    return undefined;
  }
  return props.turmoil.politicalAgendas?.[PARTY_AGENDA_KEYS[ruling]]?.policyId;
});

const crises = computed(() => props.turmoil.crises ?? []);

function partyCss(party: PartyName): string {
  return party.toLowerCase().split(' ').join('_');
}

function image(name: CrisisName): string {
  return '/' + crisisImage(name);
}

function bans(name: CrisisName): string {
  return describeCrisisBans(name);
}

function openTurmoil() {
  if (poppedSection() !== 'turmoil') {
    togglePopped('turmoil');
  }
}
</script>
