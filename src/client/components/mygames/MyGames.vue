<template>
  <main class="my-games">
    <h1 v-i18n>My games</h1>

    <section v-if="needsInstall" class="my-games-panel">
      <h2 v-i18n>Get a notification when it's your turn</h2>
      <p v-i18n>On an iPhone or iPad this works from an icon on your Home Screen:</p>
      <ol>
        <li v-i18n>Tap the Share button (a square with an arrow pointing up).</li>
        <li v-i18n>Choose Add to Home Screen, then Add.</li>
        <li v-i18n>Open the new Mars icon and turn on notifications there.</li>
      </ol>
      <p class="my-games-note" v-i18n>Needs iOS 16.4 or later (iPhone 8 or newer).</p>
    </section>

    <template v-else>
      <p v-if="error !== ''" class="my-games-error" role="alert" v-i18n>{{ error }}</p>
      <p v-if="model === undefined && error === ''" v-i18n>Loading...</p>

      <template v-if="model !== undefined">
        <section class="my-games-panel">
          <template v-if="!supported">
            <p v-i18n>This device can't show notifications. On an iPhone, check for a software update: it needs iOS 16.4 or later.</p>
          </template>
          <template v-else-if="model.subscribed">
            <p class="my-games-on" v-i18n>Notifications are on</p>
            <div class="my-games-buttons">
              <button type="button" :disabled="busy" @click="sendTest" v-i18n>Send a test</button>
              <button type="button" class="my-games-quiet" :disabled="busy" @click="turnOff" v-i18n>Turn off</button>
            </div>
            <p v-if="testSent" class="my-games-note" v-i18n>Sent. It should arrive in a few seconds.</p>
          </template>
          <template v-else>
            <p v-i18n>Get a notification when it's your turn, even with the game closed.</p>
            <button type="button" class="my-games-main" :disabled="busy" @click="turnOn" v-i18n>Turn on notifications</button>
          </template>
        </section>

        <form class="my-games-add" @submit.prevent="addGame">
          <label for="my-games-link" v-i18n>Add a game: paste your player link</label>
          <div class="my-games-add-row">
            <input id="my-games-link" v-model="link" type="text" autocomplete="off" autocapitalize="off" placeholder="https://…/player?id=p…">
            <button type="submit" :disabled="busy || link.trim() === ''" v-i18n>Add</button>
          </div>
        </form>

        <p v-if="model.games.length === 0" class="my-games-note" v-i18n>No games yet.</p>
        <ul class="my-games-list">
          <li v-for="game in sortedGames" :key="game.playerId" :class="'my-games-game--' + game.status">
            <component :is="game.status === 'missing' ? 'div' : 'a'" class="my-games-open" :href="game.status === 'missing' ? undefined : 'player?id=' + game.playerId">
              <strong>{{ gameTitle(game) }}</strong>
              <span>{{ gameStatus(game) }}</span>
            </component>
            <div class="my-games-buttons">
              <button v-if="game.status === 'your-turn' || game.status === 'waiting'" type="button" class="my-games-quiet" :disabled="busy" @click="perform({type: 'mute', playerId: game.playerId, muted: !game.muted})">{{ $t(game.muted ? 'Unmute' : 'Mute') }}</button>
              <button type="button" class="my-games-quiet" :disabled="busy" @click="perform({type: 'remove', playerId: game.playerId})" v-i18n>Remove</button>
            </div>
          </li>
        </ul>
      </template>
    </template>
  </main>
</template>

<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue';
import {$t} from '@/client/directives/i18n';
import {isStandalone} from '@/client/utils/standalone';
import {paths} from '@/common/app/paths';
import {statusCode} from '@/common/http/statusCode';
import {MyGameModel, MyGamesAction, MyGamesModel, MyGameStatus, PushSubscriptionModel} from '@/common/models/MyGamesModel';
import {PlayerId} from '@/common/Types';

const DEVICE_KEY = 'my-games-device';
const REFRESH_MS = 15_000;
const STATUS_ORDER: ReadonlyArray<MyGameStatus> = ['your-turn', 'waiting', 'over', 'missing'];

const model = ref<MyGamesModel | undefined>(undefined);
const link = ref('');
const error = ref('');
const busy = ref(false);
const testSent = ref(false);

const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
// iPads present themselves as Macs, but Macs have no touch screen.
const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const needsInstall = isIos && !isStandalone();

const sortedGames = computed(() => [...(model.value?.games ?? [])]
  .sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status)));

function deviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY);
  if (id === null) {
    id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

/* Sends `action` and shows the resulting list. Resolves to false when the server refuses it. */
async function send(action: MyGamesAction): Promise<boolean> {
  try {
    const response = await fetch(paths.API_MY_GAMES, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({deviceId: deviceId(), action}),
    });
    if (response.ok) {
      model.value = await response.json();
      error.value = '';
      return true;
    }
    if (action.type === 'add' && response.status === statusCode.notFound) {
      error.value = 'No game was found for that link.';
    } else if (response.status === statusCode.notFound) {
      error.value = 'Notifications are not switched on for this server.';
    } else {
      error.value = 'That didn\'t work. Please try again.';
    }
  } catch (err) {
    console.error(err);
    error.value = 'Unable to reach the server. Please try again.';
  }
  return false;
}

async function perform(action: MyGamesAction): Promise<boolean> {
  busy.value = true;
  try {
    return await send(action);
  } finally {
    busy.value = false;
  }
}

async function addGame() {
  const match = /[?&]id=([a-z][a-z0-9-]*)/i.exec(link.value) ?? /^\s*(p[a-z0-9-]+)\s*$/i.exec(link.value);
  if (match === null || !match[1].startsWith('p')) {
    error.value = 'That isn\'t a player link. It looks like …/player?id=p…';
    return;
  }
  if (await perform({type: 'add', playerId: match[1] as PlayerId})) {
    link.value = '';
  }
}

function toModel(subscription: PushSubscription): PushSubscriptionModel {
  const {endpoint, keys} = subscription.toJSON();
  return {endpoint: endpoint ?? '', keys: {p256dh: keys?.p256dh ?? '', auth: keys?.auth ?? ''}};
}

/* Must run straight from a tap: iPhones ignore the permission question otherwise. */
async function turnOn() {
  busy.value = true;
  try {
    if (await Notification.requestPermission() !== 'granted') {
      error.value = 'Notifications are blocked. Allow them for this site in your device\'s settings, then try again.';
      return;
    }
    const registration = await navigator.serviceWorker.ready;
    await (await registration.pushManager.getSubscription())?.unsubscribe();
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: model.value?.publicKey,
    });
    await send({type: 'subscribe', subscription: toModel(subscription)});
  } catch (err) {
    console.error(err);
    error.value = 'Notifications could not be turned on. Please try again.';
  } finally {
    busy.value = false;
  }
}

async function turnOff() {
  testSent.value = false;
  if (await perform({type: 'unsubscribe'})) {
    const registration = await navigator.serviceWorker.ready;
    await (await registration.pushManager.getSubscription())?.unsubscribe();
  }
}

async function sendTest() {
  testSent.value = await perform({type: 'test'});
}

/* Browsers may replace a subscription, so tell the server about the current one. */
async function renewSubscription() {
  if (!supported || model.value === undefined || Notification.permission !== 'granted') {
    return;
  }
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  if (subscription !== null) {
    await send({type: 'subscribe', subscription: toModel(subscription)});
  }
}

function gameTitle(game: MyGameModel): string {
  if (game.status === 'missing') {
    return $t('This game no longer exists');
  }
  return game.opponents.length === 0 ? `${game.playerName} (${$t('Solo')})` : `${game.playerName} · ${game.opponents.join(', ')}`;
}

function gameStatus(game: MyGameModel): string {
  const generation = `${$t('Generation')} ${game.generation}`;
  switch (game.status) {
  case 'your-turn': return `${generation} · ${$t('Your turn')}`;
  case 'waiting': return `${generation} · ${$t('Waiting for')} ${game.waitingFor.join(', ')}`;
  case 'over': return $t('Game over');
  default: return '';
  }
}

const previousViewport = ref<string | undefined>(undefined);
const headLinks: Array<HTMLLinkElement> = [];
let timer: number | undefined;

function addHeadLink(rel: string, href: string) {
  const element = document.createElement('link');
  element.rel = rel;
  element.href = href;
  document.head.appendChild(element);
  headLinks.push(element);
}

function refresh() {
  if (!document.hidden && !busy.value && model.value !== undefined) {
    send({type: 'list'});
  }
}

onMounted(async () => {
  document.title = 'Mars';
  const viewport = document.querySelector('meta[name="viewport"]');
  previousViewport.value = viewport?.getAttribute('content') ?? undefined;
  viewport?.setAttribute('content', 'width=device-width, initial-scale=1, viewport-fit=cover');
  // Only this page is installable, so the icon always opens the list and not a single game.
  addHeadLink('manifest', '/assets/my-games/manifest.json');
  addHeadLink('apple-touch-icon', '/assets/my-games/icon-180.png');
  if (needsInstall) {
    return;
  }
  document.addEventListener('visibilitychange', refresh);
  timer = window.setInterval(refresh, REFRESH_MS);
  if (await send({type: 'list'})) {
    await renewSubscription().catch((err) => console.error(err));
  }
});

onBeforeUnmount(() => {
  window.clearInterval(timer);
  document.removeEventListener('visibilitychange', refresh);
  headLinks.forEach((element) => element.remove());
  if (previousViewport.value !== undefined) {
    document.querySelector('meta[name="viewport"]')?.setAttribute('content', previousViewport.value);
  }
});
</script>

<style scoped lang="less">
.my-games {
  box-sizing: border-box;
  max-width: 560px;
  margin: 0 auto;
  padding: calc(16px + env(safe-area-inset-top)) 16px 32px;
  color: #f4e9e2;
  font-family: Ubuntu, sans-serif;
  font-size: 17px;
  line-height: 1.4;
  text-align: left;

  h1 {
    margin: 8px 0 16px;
    font-size: 30px;
  }

  h2 {
    margin: 0 0 8px;
    font-size: 20px;
  }

  p {
    margin: 0 0 12px;
  }

  ol {
    margin: 0 0 12px;
    padding-left: 24px;
  }

  button {
    min-height: 44px;
    padding: 0 16px;
    border: 0;
    border-radius: 8px;
    background: #c9512a;
    color: #fff;
    font: inherit;
    cursor: pointer;

    &:disabled {
      opacity: 0.55;
      cursor: default;
    }
  }

  .my-games-quiet {
    background: #4a3833;
  }

  .my-games-main {
    width: 100%;
    font-weight: bold;
  }
}

.my-games-panel,
.my-games-list li {
  margin-bottom: 16px;
  padding: 16px;
  border-radius: 12px;
  background: #2b1d1a;
}

.my-games-on {
  color: #8fd694;
  font-weight: bold;
}

.my-games-note {
  color: #cbb8af;
  font-size: 15px;
}

.my-games-panel > :last-child {
  margin-bottom: 0;
}

.my-games-panel .my-games-buttons + .my-games-note {
  margin-top: 12px;
}

.my-games-error {
  padding: 12px 16px;
  border-radius: 8px;
  background: #6d1f1f;
}

.my-games-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.my-games-add {
  margin-bottom: 16px;

  label {
    display: block;
    margin-bottom: 6px;
  }

  input {
    flex: 1;
    min-width: 0;
    height: 44px;
    box-sizing: border-box;
    padding: 0 12px;
    border: 1px solid #7a625a;
    border-radius: 8px;
    background: #fff;
    color: #222;
    font: inherit;
  }
}

.my-games-add-row {
  display: flex;
  gap: 8px;
}

.my-games-list {
  margin: 0;
  padding: 0;
  list-style: none;

  .my-games-game--your-turn {
    background: #5a2a18;
    box-shadow: inset 0 0 0 2px #f29a5c;
  }
}

.my-games-open {
  display: block;
  margin-bottom: 12px;
  color: inherit;
  text-decoration: none;
  overflow-wrap: anywhere;

  strong,
  span {
    display: block;
  }
}
</style>
