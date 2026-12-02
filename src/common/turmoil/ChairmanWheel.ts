/**
 * The Giga Turmoil chairman wheel, shared by the server (which grants the rewards) and the client
 * (which shows the table next to the parties).
 */

/** From this generation on, the chairman may also pick from the outer ring of the wheel (Leo, 2026-12-02: 8, was 11). */
export const OUTER_RING_GENERATION = 8;

/** One row of the wheel table: the same reward in the inner and the outer ring. */
export type ChairmanWheelRow = {
  readonly label: string;
  /** Icon shortcode for the row, see src/client/markdown/markdown.ts. */
  readonly icon: string;
  readonly inner: number;
  readonly outer: number;
  /** The reward is only offered with Pathfinders. */
  readonly pathfinders?: true;
};

export const CHAIRMAN_WHEEL_ROWS: ReadonlyArray<ChairmanWheelRow> = [
  {label: 'Terraform rating', icon: ':i:tr:', inner: 1, outer: 2},
  {label: 'Influence', icon: ':i:influence:', inner: 1, outer: 2},
  {label: 'Mars track', icon: ':tag:mars:', inner: 2, outer: 3, pathfinders: true},
  {label: 'M€', icon: ':r:mc:', inner: 8, outer: 20},
  {label: 'M€ production', icon: ':p:mc:', inner: 2, outer: 5},
  {label: 'Cards', icon: ':i:card:', inner: 2, outer: 5},
];
