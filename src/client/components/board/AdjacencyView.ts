/**
 * How the adjacency bonuses drawn at the bottom of the board's tiles show (AdjacencyBonus.vue):
 * fully, faded so the tile art shows through, or not at all. Cycled by the button above "show tiles",
 * the same way the tile view is.
 */
export type AdjacencyView = 'show' | 'fade' | 'hide';

const nextView: Record<AdjacencyView, AdjacencyView> = {
  'show': 'fade',
  'fade': 'hide',
  'hide': 'show',
} as const;

export function nextAdjacencyView(adjacencyView: AdjacencyView): AdjacencyView {
  return nextView[adjacencyView];
}
