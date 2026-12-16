export type PlayerId = `p${string}`;
export type GameId = `g${string}`;
export type SpectatorId = `s${string}`;
export type ParticipantId = PlayerId | SpectatorId;
type Digit = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9';
type TwoDigits = `${Digit}${Digit}`;
// The GIGA board numbers its Mars spaces up to 175.
type ThreeDigits = `${Digit}${Digit}${Digit}`;
export type SpaceId = `${TwoDigits}` | `${ThreeDigits}` | `c${TwoDigits}` | `m${TwoDigits}` | `v${TwoDigits}`;
export type Named<T> = {name: T};

export function isPlayerId(object: unknown): object is PlayerId {
  return typeof object === 'string' && object.charAt(0) === 'p';
}

export function isGameId(object: unknown): object is GameId {
  return typeof object === 'string' && object.charAt(0) === 'g';
}

export function isSpectatorId(object: unknown): object is SpectatorId {
  return typeof object === 'string' && object.charAt(0) === 's';
}

export function isSpaceId(object: unknown): object is SpaceId {
  // Fork: Venus Phase 2 spaces (v..) and the GIGA board's 3-digit ids.
  return typeof object === 'string' && /^([cmv][0-9]{2}|[0-9]{2,3})$/.test(object);
}

export function safeCast<T>(object: unknown, tester: (object: unknown) => object is T) {
  if (tester(object)) {
    return object;
  }
  throw new Error('failed cast: ' + tester.name);
}

/**
 * Very similar to `any` but only contains primitives, arrays of primitives, or dictionaries of primitives.
 *
 * An object of this type is guaranteed safe to serialize and deserialize.
 */
export type JSONValue =
    | undefined
    | string
    | number
    | boolean
    | JSONObject
    | Array<JSONValue>;

export type JSONObject = { [x: string]: JSONValue };

