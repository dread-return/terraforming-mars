import {sendNotification, WebPushError} from 'web-push';
import {PushSubscriptionModel} from '@/common/models/MyGamesModel';

/** The text and link shown by the service worker (src/client/sw.js). */
export type PushMessage = {
  title: string;
  body: string;
  url: string;
  /** A newer notification replaces an older one with the same tag. */
  tag: string;
}

export type PushKeys = {publicKey: string, privateKey: string};

/** 'gone' means the device's subscription will never work again. */
export type PushResult = 'sent' | 'gone' | 'failed';

export type PushSender = (subscription: PushSubscriptionModel, message: PushMessage, keys: PushKeys) => Promise<PushResult>;

const CONTACT = 'https://github.com/dread-return/terraforming-mars';
const ONE_DAY_SECONDS = 24 * 60 * 60;
const TIMEOUT_MS = 10_000;

const PUSH_HOSTS: ReadonlyArray<RegExp> = [
  /(^|\.)push\.apple\.com$/,
  /^fcm\.googleapis\.com$/,
  /(^|\.)push\.services\.mozilla\.com$/,
  /(^|\.)notify\.windows\.com$/,
];

/**
 * True when `endpoint` belongs to a browser maker's push service.
 *
 * Devices supply their own endpoint, so without this anybody could make the server call any address.
 */
export function isPushEndpoint(endpoint: string): boolean {
  try {
    const url = new URL(endpoint);
    return url.protocol === 'https:' && url.port === '' && PUSH_HOSTS.some((host) => host.test(url.hostname));
  } catch {
    return false;
  }
}

export const sendPush: PushSender = async (subscription, message, keys) => {
  try {
    await sendNotification(subscription, JSON.stringify(message), {
      vapidDetails: {subject: CONTACT, ...keys},
      TTL: ONE_DAY_SECONDS,
      urgency: 'high',
      timeout: TIMEOUT_MS,
    });
    return 'sent';
  } catch (err) {
    if (err instanceof WebPushError) {
      if (err.statusCode === 404 || err.statusCode === 410) {
        return 'gone';
      }
      console.error(`Notification refused (${err.statusCode}): ${err.body}`);
    } else {
      console.error('Notification not sent', err);
    }
    return 'failed';
  }
};
