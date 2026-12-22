import {expect} from 'chai';
import {TurnNotifier} from '@/server/notifications/TurnNotifier';
import {isPushEndpoint, PushMessage, PushResult} from '@/server/notifications/PushSender';
import {PlayerInput} from '@/server/PlayerInput';
import {SelectOption} from '@/server/inputs/SelectOption';
import {FakeClock} from '../common/FakeClock';
import {FakeGameLoader} from '../routes/FakeGameLoader';
import {testGame} from '../TestGame';
import {InMemoryDatabase} from '../testing/InMemoryDatabase';
import {restoreTestDatabase, restoreTestGameLoader, setTestDatabase, setTestGameLoader} from '../testing/setup';
import {TestPlayer} from '../TestPlayer';

const SUBSCRIPTION = {endpoint: 'https://web.push.apple.com/abc', keys: {p256dh: 'x', auth: 'y'}};
const DEVICE = 'device';

describe('TurnNotifier', () => {
  let clock: FakeClock;
  let notifier: TurnNotifier;
  let player: TestPlayer;
  let sent: Array<PushMessage>;
  let result: PushResult;

  function newNotifier() {
    return new TurnNotifier((_subscription, message) => {
      sent.push(message);
      return Promise.resolve(result);
    }, clock);
  }

  function wait(input: PlayerInput) {
    player.popWaitingFor();
    player.setWaitingFor(input);
  }

  async function checkAfter(millis: number) {
    clock.millis += millis;
    await notifier.check();
  }

  beforeEach(async () => {
    clock = new FakeClock();
    sent = [];
    result = 'sent';
    setTestDatabase(new InMemoryDatabase());
    const gameLoader = new FakeGameLoader();
    setTestGameLoader(gameLoader);
    const [game, player1] = testGame(2);
    player = player1;
    player.popWaitingFor();
    await gameLoader.add(game);

    notifier = newNotifier();
    await notifier.load();
    await notifier.updateDevice(DEVICE, (device) => {
      device.subscription = SUBSCRIPTION;
      device.games.push({playerId: player.id, muted: false, alerted: false});
    });
  });

  afterEach(() => {
    restoreTestDatabase();
    restoreTestGameLoader();
  });

  it('says nothing while it is not your turn', async () => {
    await checkAfter(0);
    await checkAfter(60_000);
    expect(sent).is.empty;
  });

  it('sends one notification per turn', async () => {
    wait(new SelectOption('first'));
    await checkAfter(0);
    expect(sent).is.empty;
    await checkAfter(15_000);
    await checkAfter(60_000);
    wait(new SelectOption('same turn'));
    await checkAfter(60_000);
    expect(sent).has.length(1);
    expect(sent[0].url).eq('/player?id=' + player.id);

    player.popWaitingFor();
    await checkAfter(3_000);
    wait(new SelectOption('next turn'));
    await checkAfter(3_000);
    await checkAfter(15_000);
    expect(sent).has.length(2);
  });

  it('says nothing when the player has seen the turn', async () => {
    wait(new SelectOption('first'));
    await checkAfter(0);
    notifier.playerSaw(player);
    await checkAfter(60_000);
    expect(sent).is.empty;
  });

  it('notices a turn that returns between two checks', async () => {
    wait(new SelectOption('first'));
    notifier.playerSaw(player);
    player.popWaitingFor();
    notifier.playerSaw(player);
    wait(new SelectOption('second'));
    await checkAfter(3_000);
    await checkAfter(15_000);
    expect(sent).has.length(1);
  });

  it('ignores optional inputs', async () => {
    const input = new SelectOption('optional');
    input.optional = true;
    wait(input);
    await checkAfter(0);
    await checkAfter(60_000);
    expect(sent).is.empty;
  });

  it('ignores muted games', async () => {
    await notifier.updateDevice(DEVICE, (device) => device.games[0].muted = true);
    wait(new SelectOption('first'));
    await checkAfter(0);
    await checkAfter(60_000);
    expect(sent).is.empty;
  });

  it('stops using a subscription that is gone', async () => {
    result = 'gone';
    wait(new SelectOption('first'));
    await checkAfter(0);
    await checkAfter(15_000);
    expect(notifier.getDevice(DEVICE).subscription).is.undefined;
    expect(notifier.getDevice(DEVICE).games).has.length(1);
  });

  it('retries a failure a few times', async () => {
    result = 'failed';
    wait(new SelectOption('first'));
    for (let i = 0; i < 10; i++) {
      await checkAfter(15_000);
    }
    expect(sent).has.length(3);
  });

  it('remembers devices and alerted turns after a restart', async () => {
    wait(new SelectOption('first'));
    await checkAfter(0);
    await checkAfter(15_000);
    const publicKey = notifier.publicKey;

    notifier = newNotifier();
    await notifier.load();
    expect(notifier.publicKey).eq(publicKey);
    await checkAfter(0);
    await checkAfter(60_000);
    expect(sent).has.length(1);
  });

  for (const run of [
    {endpoint: 'https://web.push.apple.com/abc', expected: true},
    {endpoint: 'https://fcm.googleapis.com/fcm/send/abc', expected: true},
    {endpoint: 'https://updates.push.services.mozilla.com/wpush/v2/abc', expected: true},
    {endpoint: 'http://web.push.apple.com/abc', expected: false},
    {endpoint: 'https://evilpush.apple.com.example.com/abc', expected: false},
    {endpoint: 'https://localhost/abc', expected: false},
    {endpoint: 'nonsense', expected: false},
  ] as const) {
    it('isPushEndpoint ' + run.endpoint, () => {
      expect(isPushEndpoint(run.endpoint)).eq(run.expected);
    });
  }
});
