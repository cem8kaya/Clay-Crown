import type { District, Nation, Scenario, Troop } from '../types'
import './art.css'

const court: Record<Nation, number> = { babylon: 0, assyria: 1, hatti: 2, egypt: 3, elam: 4 }
const atlas: Record<Troop | District, number> = {
  gardens: 0,
  bazaar: 1,
  barracks: 2,
  library: 3,
  spear: 4,
  chariot: 5,
  archer: 6,
  ram: 7,
}
export function portrait(scenario: Scenario | undefined, n: Nation) {
  return `<i class="royal-face" aria-hidden="true" style="background-position:${court[n] * 25}% ${scenario === 'collapse' ? 100 : 0}%"></i>`
}
export function scene(id: District | Troop) {
  const i = atlas[id]
  return `<span class="scene-art" aria-hidden="true"><i style="background-position:${((i % 4) * 100) / 3}% ${i < 4 ? 0 : 100}%"></i></span>`
}
// Floating specks of sunlight in front of the city. Placement stays fixed when menus change.
export function motes() {
  return `<div class="em-air" aria-hidden="true">${Array.from(
    { length: 32 },
    (_, i) =>
      `<i style="left:${(i * 47) % 99}%;top:${35 + ((i * i * 17) % 64)}%;--lag:-${(i * 41) % 19}s;--flight:${8 + (i % 13)}s;--size:${1 + (i % 3)}px"></i>`,
  ).join('')}</div>`
}
