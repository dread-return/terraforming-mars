import {generateVAPIDKeys} from 'web-push';
import {Clock} from '@/common/Timer';
import {Phase} from '@/common/Phase';
import {PlayerId} from '@/common/Types';
import {PushSubscriptionModel} from '@/common/models/MyGamesModel';
import {playBots} from '@/server/bots/BotScheduler';
import {Database} from '@/server/database/Database';
import {GameLoader} from '@/server/database/GameLoader';
import {stringToBoolean} from '@/server/database/utils';
import {IPlayer} from '@/server/IPlayer';
import {PushKeys, PushMessage, PushResult, PushSender, sendPush} from './PushSender';

export type DeviceGame = {
  playerId: PlayerId;
  muted: boolean;
  /** True when the player already knows about the current turn. */
  alerted: boolean;
}

export type Device = {
  subscription?: PushSubscriptionModel;
  games: Array<DeviceGame>;
}

const CHECK_INTERVAL_MS = 3_000;
/* Leaves an open game page the time to show the turn, which makes a notification unnecessary. */
const ALERT_DELAY_MS = 15_000;
const MAX_ATTEMPTS = 3;
const MAX_DEVICES = 1_000;
export const MAX_GAMES_PER_DEVICE = 30;
const KEYS_RECORD = 'keys';

type Pending = {since: number, attempts: number};

export function needsInput(player: IPlayer): boolean {
  const input = player.getWaitingFor();
  return input !== undefined && !input.optional;
}

/**
 * Sends phone and desktop notifications to players when a game starts waiting for them.
 *
 * It only looks at games from the outside: nothing here can change or delay a game.
 */
export class TurnNotifier {
  private static instance: TurnNotifier | undefined;

  private readonly devices = new Map<string, Device>();
  /* Turns noticed but not yet alerted, by device and player. */
  private readonly pending = new Map<string, Pending>();
  private keys: PushKeys | undefined;
  private checking = false;

  /** for testing */
  public constructor(private readonly send: PushSender = sendPush, private readonly clock: Clock = new Clock()) {}

  /** The running notifier, or undefined when notifications are off. */
  public static getInstance(): TurnNotifier | undefined {
    return TurnNotifier.instance;
  }

  /** for testing */
  public static setInstance(notifier: TurnNotifier | undefined): void {
    TurnNotifier.instance = notifier;
  }

  /** Starts notifications when the TURN_NOTIFICATIONS setting is true. */
  public static async maybeStart(): Promise<void> {
    if (!stringToBoolean(process.env.TURN_NOTIFICATIONS, false)) {
      return;
    }
    try {
      const notifier = new TurnNotifier();
      await notifier.load();
      TurnNotifier.instance = notifier;
      setInterval(() => notifier.check(), CHECK_INTERVAL_MS);
      console.log(`Turn notifications are on for ${notifier.devices.size} devices.`);
      await notifier.loadGames();
    } catch (err) {
      console.error('Turn notifications could not start', err);
    }
  }

  public async load(): Promise<void> {
    for (const record of await Database.getInstance().getPushRecords()) {
      if (record.id === KEYS_RECORD) {
        this.keys = JSON.parse(record.data);
      } else {
        this.devices.set(record.id, JSON.parse(record.data));
      }
    }
    if (this.keys === undefined) {
      this.keys = generateVAPIDKeys();
      await Database.getInstance().savePushRecord(KEYS_RECORD, JSON.stringify(this.keys));
    }
  }

  /* Brings followed games into memory, so a turn that began around a restart is still noticed. */
  private async loadGames(): Promise<void> {
    const playerIds = new Set<PlayerId>();
    for (const device of this.devices.values()) {
      if (device.subscription !== undefined) {
        device.games.forEach((entry) => playerIds.add(entry.playerId));
      }
    }
    for (const playerId of playerIds) {
      const game = await GameLoader.getInstance().getGame(playerId);
      if (game !== undefined && game.phase !== Phase.END) {
        playBots(game);
      }
    }
  }

  public get publicKey(): string {
    return this.keys?.publicKey ?? '';
  }

  public getDevice(deviceId: string): Readonly<Device> {
    return this.devices.get(deviceId) ?? {games: []};
  }

  /** Applies `change` to a device and stores it. */
  public async updateDevice(deviceId: string, change: (device: Device) => void): Promise<void> {
    let device = this.devices.get(deviceId);
    if (device === undefined) {
      if (this.devices.size >= MAX_DEVICES) {
        throw new Error('Too many devices');
      }
      device = {games: []};
    }
    change(device);
    if (device.subscription === undefined && device.games.length === 0) {
      this.devices.delete(deviceId);
      await Database.getInstance().deletePushRecord(deviceId);
    } else {
      this.devices.set(deviceId, device);
      await this.save(deviceId, device);
    }
  }

  private save(deviceId: string, device: Device): Promise<void> {
    return Database.getInstance().savePushRecord(deviceId, JSON.stringify(device));
  }

  /** Records that `player` has just seen the game, so the current turn needs no notification. */
  public playerSaw(player: IPlayer): void {
    const alerted = needsInput(player);
    for (const [deviceId, device] of this.devices) {
      const entry = device.games.find((e) => e.playerId === player.id);
      if (entry !== undefined) {
        this.setAlerted(deviceId, device, entry, alerted);
      }
    }
  }

  private setAlerted(deviceId: string, device: Device, entry: DeviceGame, alerted: boolean): void {
    this.pending.delete(deviceId + entry.playerId);
    if (entry.alerted !== alerted) {
      entry.alerted = alerted;
      this.save(deviceId, device).catch((err) => console.error('Could not save a notification device', err));
    }
  }

  /** Sends the notifications that are due. */
  public async check(): Promise<void> {
    if (this.checking) {
      return;
    }
    this.checking = true;
    try {
      const sends: Array<Promise<void>> = [];
      for (const [deviceId, device] of this.devices) {
        if (device.subscription === undefined) {
          continue;
        }
        for (const entry of device.games) {
          const player = await this.findPlayer(entry.playerId);
          if (player !== undefined && this.isDue(deviceId, device, entry, player)) {
            sends.push(this.alert(deviceId, device, entry, player));
          }
        }
      }
      await Promise.all(sends);
    } catch (err) {
      console.error('Turn notification check failed', err);
    } finally {
      this.checking = false;
    }
  }

  /* A game that isn't in memory can't have changed, so it isn't loaded. */
  private async findPlayer(playerId: PlayerId): Promise<IPlayer | undefined> {
    const game = await GameLoader.getInstance().getCachedGame(playerId);
    return game?.players.find((player) => player.id === playerId);
  }

  private isDue(deviceId: string, device: Device, entry: DeviceGame, player: IPlayer): boolean {
    if (!needsInput(player)) {
      this.setAlerted(deviceId, device, entry, false);
      return false;
    }
    if (entry.alerted) {
      return false;
    }
    if (entry.muted) {
      this.setAlerted(deviceId, device, entry, true);
      return false;
    }
    const key = deviceId + entry.playerId;
    const pending = this.pending.get(key);
    if (pending === undefined) {
      this.pending.set(key, {since: this.clock.now(), attempts: 0});
      return false;
    }
    return this.clock.now() - pending.since >= ALERT_DELAY_MS;
  }

  private async alert(deviceId: string, device: Device, entry: DeviceGame, player: IPlayer): Promise<void> {
    const attempts = (this.pending.get(deviceId + entry.playerId)?.attempts ?? 0) + 1;
    this.setAlerted(deviceId, device, entry, true);
    const result = await this.sendTo(deviceId, device, turnMessage(player));
    if (result === 'failed' && attempts < MAX_ATTEMPTS && entry.alerted && needsInput(player)) {
      this.setAlerted(deviceId, device, entry, false);
      this.pending.set(deviceId + entry.playerId, {since: this.clock.now(), attempts});
    }
  }

  public sendTest(deviceId: string): Promise<PushResult> {
    return this.sendTo(deviceId, this.getDevice(deviceId), {
      title: 'Notifications work!',
      body: 'You will get one of these when it is your turn.',
      url: '/my-games',
      tag: 'test',
    });
  }

  private async sendTo(deviceId: string, device: Device, message: PushMessage): Promise<PushResult> {
    const subscription = device.subscription;
    if (subscription === undefined || this.keys === undefined) {
      return 'gone';
    }
    const result = await this.send(subscription, message, this.keys);
    if (result === 'gone' && device.subscription === subscription) {
      await this.updateDevice(deviceId, (d) => d.subscription = undefined);
    }
    return result;
  }
}

function turnMessage(player: IPlayer): PushMessage {
  const others = player.game.players.filter((p) => p.id !== player.id).map((p) => p.name);
  const opponents = others.length > 0 ? ` · with ${others.join(', ')}` : '';
  return {
    title: 'It\'s your turn!',
    body: `Generation ${player.game.generation}${opponents}`,
    url: `/player?id=${player.id}`,
    tag: player.id,
  };
}
