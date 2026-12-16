/**
 * The Giga Turmoil policies that `GigaPolicy.vue` draws.
 *
 * Every Giga Turmoil policy that's in the game has a layout.
 */
export const GIGA_POLICY_LAYOUTS: ReadonlySet<string> = new Set([
  'Bp01', 'Bp02', 'Bp03', 'Bp04', 'Cp01', 'Cp02', 'Cp03', 'Cp04', 'Ep01', 'Ep02', 'Ep03', 'Ep04',
  'Gp01', 'Gp02', 'Gp03', 'Gp04', 'Kp01', 'Kp02', 'Kp03', 'Kp04', 'Mp01', 'Mp02', 'Mp03', 'Mp04',
  'Op01', 'Op02', 'Op03', 'Op04', 'Pp01', 'Pp02', 'Pp03', 'Pp04', 'Rp01', 'Rp02', 'Rp03', 'Rp04',
  'Sp01', 'Sp02', 'Sp03', 'Sp04', 'Tp01', 'Tp02', 'Tp03', 'Tp04', 'Up01', 'Up02', 'Up03', 'Up04',
]);

/**
 * Giga bonuses drawn by `GigaPolicy.vue` instead of the rulebook's image: stand-ins whose printed icon would be wrong
 * (Populists bonus B: the printed one counts Populations and Factions, which this game doesn't have).
 */
export const GIGA_DRAWN_BONUSES: ReadonlySet<string> = new Set(['Pb02']);
