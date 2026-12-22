import * as responses from '@/server/server/responses';
import {Handler} from './Handler';
import {Context} from './IHandler';
import {RouteError} from './RouteError';
import {readBody} from './readBody';
import {Request} from '@/server/Request';
import {Response} from '@/server/Response';
import {IPlayer} from '@/server/IPlayer';
import {Phase} from '@/common/Phase';
import {isPlayerId, PlayerId} from '@/common/Types';
import {MyGameModel, MyGamesAction, MyGamesModel, MyGamesRequest, PushSubscriptionModel} from '@/common/models/MyGamesModel';
import {DeviceGame, MAX_GAMES_PER_DEVICE, needsInput, TurnNotifier} from '@/server/notifications/TurnNotifier';
import {isPushEndpoint} from '@/server/notifications/PushSender';

const MAX_REQUEST_BYTES = 5_000;

/** The games and notifications of one device, for the My games page. */
export class ApiMyGames extends Handler {
  public static readonly INSTANCE = new ApiMyGames();
  private constructor() {
    super();
  }

  /** Tells the home page whether to show the My games link. */
  public override get(_req: Request, res: Response, ctx: Context): Promise<void> {
    responses.writeJson(res, ctx, {enabled: TurnNotifier.getInstance() !== undefined});
    return Promise.resolve();
  }

  public override async post(req: Request, res: Response, ctx: Context): Promise<void> {
    const notifier = TurnNotifier.getInstance();
    if (notifier === undefined) {
      throw RouteError.notFound('notifications are off');
    }
    const {deviceId, action} = parseRequest(await readBody(req, MAX_REQUEST_BYTES));
    await this.perform(notifier, deviceId, action, ctx);

    const device = notifier.getDevice(deviceId);
    const games: Array<MyGameModel> = [];
    for (const entry of device.games) {
      games.push(await this.gameModel(entry, ctx));
    }
    const model: MyGamesModel = {
      publicKey: notifier.publicKey,
      subscribed: device.subscription !== undefined,
      games,
    };
    responses.writeJson(res, ctx, model);
  }

  private async perform(notifier: TurnNotifier, deviceId: string, action: MyGamesAction, ctx: Context): Promise<void> {
    switch (action.type) {
    case 'list':
      return;
    case 'add': {
      const player = await this.findPlayer(playerIdOf(action), ctx);
      if (player === undefined) {
        throw RouteError.notFound('no game for that link');
      }
      if (!this.isUser(player.user, ctx)) {
        throw RouteError.forbidden();
      }
      return notifier.updateDevice(deviceId, (device) => {
        if (device.games.some((entry) => entry.playerId === player.id)) {
          return;
        }
        if (device.games.length >= MAX_GAMES_PER_DEVICE) {
          throw RouteError.badRequest('too many games');
        }
        // Whoever adds a game sees its status right away.
        device.games.push({playerId: player.id, muted: false, alerted: needsInput(player)});
      });
    }
    case 'remove': {
      const playerId = playerIdOf(action);
      return notifier.updateDevice(deviceId, (device) => {
        device.games = device.games.filter((entry) => entry.playerId !== playerId);
      });
    }
    case 'mute': {
      const playerId = playerIdOf(action);
      return notifier.updateDevice(deviceId, (device) => {
        const entry = device.games.find((e) => e.playerId === playerId);
        if (entry !== undefined) {
          entry.muted = action.muted === true;
        }
      });
    }
    case 'subscribe': {
      const subscription = parseSubscription(action.subscription);
      return notifier.updateDevice(deviceId, (device) => device.subscription = subscription);
    }
    case 'unsubscribe':
      return notifier.updateDevice(deviceId, (device) => device.subscription = undefined);
    case 'test':
      if (await notifier.sendTest(deviceId) !== 'sent') {
        throw RouteError.badRequest('the notification could not be sent');
      }
      return;
    default:
      throw RouteError.badRequest('unknown action');
    }
  }

  private async findPlayer(playerId: PlayerId, ctx: Context): Promise<IPlayer | undefined> {
    const game = await ctx.gameLoader.getGame(playerId);
    return game?.players.find((player) => player.id === playerId);
  }

  private async gameModel(entry: DeviceGame, ctx: Context): Promise<MyGameModel> {
    const {playerId, muted} = entry;
    const player = await this.findPlayer(playerId, ctx);
    if (player === undefined) {
      return {playerId, muted, status: 'missing', playerName: '', opponents: [], waitingFor: [], generation: 0};
    }
    const game = player.game;
    const status = game.phase === Phase.END ? 'over' : (needsInput(player) ? 'your-turn' : 'waiting');
    return {
      playerId,
      muted,
      status,
      playerName: player.name,
      opponents: game.players.filter((p) => p.id !== playerId).map((p) => p.name),
      waitingFor: game.players.filter(needsInput).map((p) => p.name),
      generation: game.generation,
    };
  }
}

function parseRequest(body: string): MyGamesRequest {
  let request: Partial<MyGamesRequest> | undefined;
  try {
    request = JSON.parse(body);
  } catch {
    throw RouteError.badRequest('not JSON');
  }
  const deviceId = request?.deviceId;
  if (typeof deviceId !== 'string' || !/^[a-f0-9]{32}$/.test(deviceId)) {
    throw RouteError.badRequest('invalid device id');
  }
  if (request?.action === undefined || request.action === null) {
    throw RouteError.badRequest('missing action');
  }
  return {deviceId, action: request.action};
}

function playerIdOf(action: {playerId: PlayerId}): PlayerId {
  if (!isPlayerId(action.playerId)) {
    throw RouteError.badRequest('invalid player id');
  }
  return action.playerId;
}

function parseSubscription(value: Partial<PushSubscriptionModel> | undefined): PushSubscriptionModel {
  const endpoint = value?.endpoint;
  const p256dh = value?.keys?.p256dh;
  const auth = value?.keys?.auth;
  if (typeof endpoint !== 'string' || typeof p256dh !== 'string' || typeof auth !== 'string' || !isPushEndpoint(endpoint)) {
    throw RouteError.badRequest('invalid subscription');
  }
  return {endpoint, keys: {p256dh, auth}};
}
