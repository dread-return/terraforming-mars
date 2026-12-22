import {expect} from 'chai';
import {ApiMyGames} from '@/server/routes/ApiMyGames';
import {ApiPlayer} from '@/server/routes/ApiPlayer';
import {TurnNotifier} from '@/server/notifications/TurnNotifier';
import {PushMessage} from '@/server/notifications/PushSender';
import {SelectOption} from '@/server/inputs/SelectOption';
import {MyGamesModel} from '@/common/models/MyGamesModel';
import {statusCode} from '@/common/http/statusCode';
import {testGame} from '../TestGame';
import {TestPlayer} from '../TestPlayer';
import {MockRequest, MockResponse} from './HttpMocks';
import {RouteTestScaffolding} from './RouteTestScaffolding';

const DEVICE_ID = '0123456789abcdef0123456789abcdef';

describe('ApiMyGames', () => {
  let scaffolding: RouteTestScaffolding;
  let notifier: TurnNotifier;
  let player: TestPlayer;
  let sent: Array<PushMessage>;

  async function post(body: unknown): Promise<MockResponse> {
    const res = new MockResponse();
    const req = new MockRequest();
    scaffolding.req = req;
    scaffolding.url = '/api/my-games';
    const posted = scaffolding.post(ApiMyGames.INSTANCE, res);
    req.emitString(typeof body === 'string' ? body : JSON.stringify(body));
    req.emitter.emit('end');
    await posted;
    return res;
  }

  async function act(action: unknown): Promise<MyGamesModel> {
    const res = await post({deviceId: DEVICE_ID, action});
    expect(res.statusCode).eq(statusCode.ok);
    return JSON.parse(res.content);
  }

  beforeEach(async () => {
    scaffolding = new RouteTestScaffolding();
    sent = [];
    notifier = new TurnNotifier((_subscription, message) => {
      sent.push(message);
      return Promise.resolve('sent');
    });
    await notifier.load();
    TurnNotifier.setInstance(notifier);
    const [game, player1] = testGame(2);
    player = player1;
    player.popWaitingFor();
    await scaffolding.ctx.gameLoader.add(game);
  });

  afterEach(() => {
    TurnNotifier.setInstance(undefined);
  });

  it('is off by default', async () => {
    TurnNotifier.setInstance(undefined);
    const res = new MockResponse();
    await scaffolding.get(ApiMyGames.INSTANCE, res);
    expect(JSON.parse(res.content)).deep.eq({enabled: false});
    expect((await post({deviceId: DEVICE_ID, action: {type: 'list'}})).statusCode).eq(statusCode.notFound);
  });

  it('adds, mutes and removes a game', async () => {
    player.setWaitingFor(new SelectOption('turn'));
    await act({type: 'add', playerId: player.id});
    let model = await act({type: 'add', playerId: player.id});
    expect(model.games).has.length(1);
    expect(model.games[0].status).eq('your-turn');
    expect(model.games[0].waitingFor).to.include(player.name);

    model = await act({type: 'mute', playerId: player.id, muted: true});
    expect(model.games[0].muted).is.true;

    model = await act({type: 'remove', playerId: player.id});
    expect(model.games).is.empty;
  });

  it('subscribes and sends a test', async () => {
    const subscription = {endpoint: 'https://web.push.apple.com/abc', keys: {p256dh: 'x', auth: 'y'}};
    expect((await act({type: 'subscribe', subscription})).subscribed).is.true;
    await act({type: 'test'});
    expect(sent).has.length(1);
    expect((await act({type: 'unsubscribe'})).subscribed).is.false;
  });

  for (const run of [
    {body: 'nonsense', expected: statusCode.badRequest},
    {body: 'null', expected: statusCode.badRequest},
    {body: {deviceId: 'keys', action: {type: 'list'}}, expected: statusCode.badRequest},
    {body: {deviceId: DEVICE_ID, action: {type: 'add', playerId: 'g123'}}, expected: statusCode.badRequest},
    {body: {deviceId: DEVICE_ID, action: {type: 'add', playerId: 'p-unknown'}}, expected: statusCode.notFound},
    {body: {deviceId: DEVICE_ID, action: {type: 'subscribe', subscription: {endpoint: 'https://localhost', keys: {p256dh: 'x', auth: 'y'}}}}, expected: statusCode.badRequest},
    {body: {deviceId: DEVICE_ID, action: {type: 'test'}}, expected: statusCode.badRequest},
  ]) {
    it('refuses ' + JSON.stringify(run.body), async () => {
      expect((await post(run.body)).statusCode).eq(run.expected);
    });
  }

  for (const run of [
    {query: '', expected: true},
    {query: '&hidden=true', expected: false},
  ]) {
    it('opening the game counts as seeing the turn ' + JSON.stringify(run), async () => {
      await act({type: 'add', playerId: player.id});
      player.setWaitingFor(new SelectOption('turn'));
      scaffolding.url = '/api/player?id=' + player.id + run.query;
      await scaffolding.get(ApiPlayer.INSTANCE, new MockResponse());
      expect(notifier.getDevice(DEVICE_ID).games[0].alerted).eq(run.expected);
    });
  }
});
