import type { Tile, State, Nation, Relation } from './index'
export const COLS = 32,
  ROWS = 22
export const tileId = (q: number, r: number) => r * COLS + q
export const coords = (q: number, r: number) => ({ x: Math.sqrt(3) * (q + (r & 1) * 0.5), z: 1.5 * r })
export function distance(a: Tile, b: Tile) {
  const x = a.q - (a.r >> 1) - b.q + (b.r >> 1),
    y = a.r - b.r
  return Math.max(Math.abs(x), Math.abs(y), Math.abs(x + y))
}
export const key = (a: Nation, b: Nation) => [a, b].sort().join(':')
export const relation = (s: State, a: Nation, b: Nation): Relation => s.relations[key(a, b)] ?? 'peace'
export function log(s: State, text: string) {
  s.log.unshift({ text, turn: s.turn })
  s.log.length = Math.min(s.log.length, 150)
}
export const starts = [
  ['Babil', 'babylon', 19, 13],
  ['Asur', 'assyria', 19, 7],
  ['Hattuşa', 'hatti', 10, 4],
  ['Memfis', 'egypt', 4, 17],
  ['Susa', 'elam', 24, 14],
  ['Uruk', 'babylon', 20, 16],
  ['Mari', 'assyria', 14, 10],
  ['Ninova', 'assyria', 21, 5],
  ['Karkamış', 'hatti', 13, 6],
  ['Teb', 'egypt', 5, 20],
  ['Anşan', 'elam', 27, 16],
] as const
