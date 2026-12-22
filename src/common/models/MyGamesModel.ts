import {PlayerId} from '@/common/Types';

export type MyGameStatus =
  'your-turn' |
  'waiting' |
  'over' |
  /** The server has no such game any more. */
  'missing';

export type MyGameModel = {
  playerId: PlayerId;
  status: MyGameStatus;
  playerName: string;
  /** Names of the other players in the game. */
  opponents: ReadonlyArray<string>;
  /** Names of the players the game is waiting for. */
  waitingFor: ReadonlyArray<string>;
  generation: number;
  muted: boolean;
}

export type MyGamesModel = {
  /** Identifies this server to the browser's push service. */
  publicKey: string;
  /** True when this device receives notifications. */
  subscribed: boolean;
  games: ReadonlyArray<MyGameModel>;
}

/** The parts of the browser's `PushSubscriptionJSON` needed to send to it. */
export type PushSubscriptionModel = {
  endpoint: string;
  keys: {p256dh: string, auth: string};
}

export type MyGamesAction =
  {type: 'list'} |
  {type: 'add', playerId: PlayerId} |
  {type: 'remove', playerId: PlayerId} |
  {type: 'mute', playerId: PlayerId, muted: boolean} |
  {type: 'subscribe', subscription: PushSubscriptionModel} |
  {type: 'unsubscribe'} |
  {type: 'test'};

export type MyGamesRequest = {
  /** A secret made by the device, which stands in for an account. */
  deviceId: string;
  action: MyGamesAction;
}
