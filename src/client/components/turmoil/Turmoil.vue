<template>
  <div class="turmoil">
    <div class="events-board">
      <GlobalEvent v-if="turmoil.distant" :globalEventName="turmoil.distant" type="distant" :showDistance="true" />
      <GlobalEvent v-if="turmoil.coming" :globalEventName="turmoil.coming" type="coming" :showDistance="true" />
      <GlobalEvent v-if="turmoil.current" :globalEventName="turmoil.current" type="current" :showDistance="true" />
    </div>

    <!-- Giga Turmoil, before the party draft: all 12 parties are still in the running. -->
    <div v-if="awaitingPartyDraft" class="turmoil-predraft" data-test="turmoil-predraft">
      <div class="turmoil-predraft-title" v-i18n>Parties</div>
      <div class="turmoil-predraft-note" v-i18n>6 of these 12 parties will be drafted once everyone has chosen their starting cards.</div>
      <div class="turmoil-predraft-parties">
        <div v-for="party in turmoil.parties" :key="party.name" class="turmoil-predraft-party">
          <div :class="'party-name party-name--'+partyNameToCss(party.name)" v-i18n>{{ party.name }}</div>
          <div class="party-bonus">
            <TurmoilAgenda type="party-bonus" :id="getBonus(party.name)" />
          </div>
        </div>
      </div>
    </div>

    <div v-else class="turmoil-board" :class="{'turmoil-board--compact': compact}">
      <div class="turmoil-header">
        <a class="turmoil-view-toggle" href="#" @click.prevent="toggleCompact()" data-test="turmoil-view-toggle">
          <span v-if="compact" v-i18n>Full view</span>
          <span v-else v-i18n>Compact view</span>
        </a>
        <div class="turmoil-lobby">
          <div class="lobby-spot" v-for="n in 5" :key="n">
            <div v-if="turmoil.lobby.length >= n" :class="'player-token '+turmoil.lobby[n-1]"></div>
          </div>
        </div>
        <div class="dominant-party-name">
          <div :class="'party-name party-name--'+partyNameToCss(turmoil.ruling)" v-i18n>{{ turmoil.ruling }}</div>
        </div>
        <div class="dominant-party-bonus">
          <TurmoilAgenda v-if="turmoil.ruling" :id="getPolicy(turmoil.ruling)" />
        </div>
        <div class="policy-user-cubes">
          <template v-for="n in turmoil.policyActionUsers" :key="n.color">
            <div v-if="n.turmoilPolicyActionUsed" :class="'policy-use-marker board-cube--'+n.color"></div>
            <div v-if="n.politicalAgendasActionUsedCount > 0" :class="'policy-use-marker board-cube--'+n.color">{{ n.politicalAgendasActionUsedCount }}</div>
          </template>
        </div>
        <div class="chairman-spot"><div v-if="turmoil.chairman" :class="'player-token '+turmoil.chairman"></div></div>
        <div class="turmoil-reserve">
          <div class="lobby-spot" v-for="n in turmoil.reserve.length" :key="n">
            <div v-if="turmoil.reserve.length >= n" :class="'player-token '+turmoil.reserve[n-1].color">{{ turmoil.reserve[n-1].number }}</div>
          </div>
        </div>
        <div class="policies">
          <div class="policies-title">
            <a class="policies-clickable" href="#" @click.prevent="toggleMe()" v-i18n>Policies</a>
          </div>
          <div v-show="isVisible()" class="policies-global">
            <div v-for="party in turmoil.parties" :key="party.name" class="policy-block">
              <div :class="'party-name party-name--'+partyNameToCss(party.name)" v-i18n>{{ party.name }}</div>

              <div class="party-bonus">
                <TurmoilAgenda :id="getPolicy(party.name)" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Compact view: one small panel per party with its bonus, leader and delegates, instead of the party boards. -->
      <div v-if="compact" class="turmoil-compact-parties" data-test="turmoil-compact-parties">
        <div
          v-for="party in turmoil.parties"
          :key="party.name"
          class="turmoil-compact-party"
          :class="{'turmoil-compact-party--dominant': party.name === turmoil.dominant}"
          :title="party.name === turmoil.dominant ? $t('Dominant party') : undefined"
        >
          <div :class="'party-name party-name--'+partyNameToCss(party.name)" v-i18n>{{ party.name }}</div>
          <div class="party-bonus turmoil-compact-bonus">
            <TurmoilAgenda type="party-bonus" :id="getBonus(party.name)" />
          </div>
          <div class="turmoil-compact-delegates">
            <div class="turmoil-compact-leader" :title="$t('Party leader')">
              <div v-if="party.partyLeader" :class="['player-token', party.partyLeader]"></div>
            </div>
            <div v-for="(delegate, i) in party.delegates" :key="i" :class="'player-token '+delegate.color">{{ delegate.number }}</div>
          </div>
        </div>
      </div>

      <template v-else>
        <div class="grid-leaders">
          <div v-for="party in turmoil.parties" :key="party.name" :class="['leader-spot', 'leader-spot--'+partyNameToCss(party.name), {'player-token-new-leader': (party.name === turmoil.dominant)}]">
            <div class="delegate-spot">
              <div v-if="party.partyLeader" :class="['player-token', party.partyLeader]"></div>
            </div>
          </div>
        </div>

        <div class="grid-parties">
          <div v-for="party in turmoil.parties" :key="party.name" :class="'board-party board-party--'+partyNameToCss(party.name)">
            <div class="grid-delegates">
              <div class="delegate-spot" v-for="n in 6" :key="n">
                <div v-if="party.delegates.length >= n" :class="'player-token '+party.delegates[n-1].color">{{ party.delegates[n-1].number }}</div>
              </div>
            </div>
            <div :class="'party-name party-name--'+partyNameToCss(party.name)" v-i18n>{{ party.name }}</div>
            <div class="party-bonus">
              <TurmoilAgenda type="party-bonus" :id="getBonus(party.name)" />
            </div>
          </div>
        </div>

        <div class="turmoil-party-transition-arrow-grid">
          <div class="turmoil-party-transition-arrow"></div>
          <div class="turmoil-party-transition-arrow"></div>
          <div class="turmoil-party-transition-arrow"></div>
          <div class="turmoil-party-transition-arrow"></div>
          <div class="turmoil-party-transition-arrow"></div>
        </div>
      </template>
    </div>

    <!-- Crises (Turmoil add-on): the crises in play, below the party board. -->
    <CrisesInPlay v-if="turmoil.crises !== undefined && turmoil.crises.length > 0" :crises="turmoil.crises" />
  </div>
</template>

<script lang="ts">

import {defineComponent} from 'vue';
import {vueRoot} from '@/client/components/vueRoot';
import {PartyName} from '@/common/turmoil/PartyName';
import {PARTY_AGENDA_KEYS, TurmoilModel} from '@/common/models/TurmoilModel';
import TurmoilAgenda from '@/client/components/turmoil/TurmoilAgenda.vue';
import GlobalEvent from '@/client/components/turmoil/GlobalEvent.vue';
import CrisesInPlay from '@/client/components/turmoil/CrisesInPlay.vue';
import {Agenda, BonusId, PolicyId} from '@/common/turmoil/Types';
import {getPreferences, PreferencesManager} from '@/client/utils/PreferencesManager';

export default defineComponent({
  name: 'Turmoil',
  props: {
    turmoil: {
      type: Object as () => TurmoilModel,
      required: true,
    },
  },
  computed: {
    /** The party board has room for 6 parties; a Giga Turmoil game has 12 until the party draft. */
    awaitingPartyDraft(): boolean {
      return this.turmoil.parties.length > 6;
    },
    /** The player's choice, kept in their browser like the other preferences. */
    compact(): boolean {
      return getPreferences().compact_turmoil;
    },
  },
  methods: {
    partyNameToCss(party: PartyName | undefined): string {
      if (party === undefined) {
        console.warn('no party provided');
        return '';
      }
      return party.toLowerCase().split(' ').join('_');
    },
    getAgenda(party: PartyName): Agenda {
      const politicalAgendas = this.turmoil.politicalAgendas;
      if (politicalAgendas === undefined) {
        throw new Error('Political agendas not defined');
      }
      const agenda = politicalAgendas[PARTY_AGENDA_KEYS[party]];
      if (agenda === undefined) {
        throw new Error(`No agenda for party ${party}`);
      }
      return agenda;
    },
    getBonus(party: PartyName): BonusId {
      return this.getAgenda(party).bonusId;
    },
    getPolicy(partyName: PartyName): PolicyId {
      return this.getAgenda(partyName).policyId;
    },
    toggleCompact() {
      PreferencesManager.INSTANCE.set('compact_turmoil', !this.compact);
    },
    toggleMe() {
      const currentState: boolean = this.isVisible();
      vueRoot(this).setVisibilityState('turmoil_parties', ! currentState);
    },
    isVisible() {
      return vueRoot(this).getVisibilityState('turmoil_parties');
    },
  },
  components: {
    CrisesInPlay,
    GlobalEvent,
    TurmoilAgenda,
  },
});

</script>

