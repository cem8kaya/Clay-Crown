import * as T from 'three'
import type { MapData, State } from '../types'
import { waves } from '../engine/collapse'
import { Batch } from './models'

// A raised prow and stern, shielded rail, curved square sail and paired oars.
// All ships in a wave share the same instanced geometry and gentle swell.
function galley(b: Batch) {
  const dark = 0x482719,
    wood = 0x9d5426,
    paint = 0x942b18,
    gold = 0xe7a64b
  b.add('post', dark, 0, 0.04, 0, 0.4, 0.23, 1.37)
  b.add('post', wood, 0, 0.145, 0, 0.41, 0.1, 1.26)
  b.box(dark, 0, 0.61, -0.07, 0.036, 1.17, 0.038)
  b.box(wood, 0, 1.047, 0.01, 1.05, 0.037, 0.035)
  b.box(wood, 0, 0.44, 0.04, 0.91, 0.032, 0.032)
  for (let k = -4; k <= 4; k++) {
    const t = k / 4
    const edge = 0.066 * (1 - t * t)
    const linen = Math.abs(k) === 4 ? paint : 0xffe5ae
    // A bowed sail catches light even with the camera high above the stern.
    b.box(linen, t * 0.101, 0.89, edge + 0.115, 0.108, 0.385, 0.033, Math.atan(0.32 * t), -0.64)
    b.box(linen, t * 0.101, 0.596, edge + 0.13, 0.108, 0.366, 0.033, Math.atan(0.32 * t), 0.51)
    b.box(paint, t * 0.101, 1.015, edge + 0.037, 0.109, 0.046, 0.046, Math.atan(0.32 * t), -0.64)
  }
  for (const side of [-1, 1]) {
    b.box(wood, 0, 0.208, side * 0.623, 0.146, 0.14, 0.38, 0, -side * 0.54)
    b.box(gold, 0, 0.394, side * 0.778, 0.046, 0.33, 0.051, 0, side * 0.13)
    b.box(paint, 0, 0.54, side * 0.745, 0.065, 0.064, 0.105)
    b.box(paint, side * 0.17, 0.18, 0, 0.043, 0.083, 0.85)
    for (let o = -2; o <= 2; o++) {
      const z = o * 0.15
      b.box(0xb48046, side * 0.337, 0.096, z, 0.44, 0.021, 0.023, 0.13 * side, 0, -0.46 * side)
      b.add('post', o % 2 ? gold : dark, side * 0.194, 0.214, z, 0.139, 0.028, 0.139, 0, 0, Math.PI / 2)
    }
  }
}
export function seaFleet(scene: T.Group, map: MapData) {
  let formations: T.Group[] | undefined
  function makeFleet() {
    return waves.map((w) => {
      const center = map.tiles[w.tile],
        fleet = new T.Group()
      const sea = map.tiles.filter((t) => t.biome === 'sea' && t.q < 11 && t.r >= 8 && t.r <= 13)
      const batch = new Batch()
      const separation = (x: number, z: number) => Math.hypot(center.x - x, center.z - z)
      const used: typeof sea = []
      for (const t of sea.sort((a, b) => separation(a.x, a.z) - separation(b.x, b.z))) {
        if (separation(t.x, t.z) < 2.35 || used.some((v) => Math.hypot(t.x - v.x, t.z - v.z) < 2.24))
          continue
        if (!t.neighbors.every((i) => map.tiles[i].biome === 'sea')) continue
        batch.at(t.x, 0, t.z, Math.atan2(center.x - t.x, center.z - t.z), used.length ? 1 : 1.25)
        galley(batch)
        used.push(t)
        if (used.length === 3) break
      }
      batch.draw(fleet, false)
      scene.add(fleet)
      fleet.visible = false
      return fleet
    })
  }
  return {
    sync(s: State) {
      if (s.scenario === 'collapse') formations ??= makeFleet()
      formations?.forEach((fleet, i) => {
        const delay = waves[i].turn - s.turn
        fleet.visible = s.scenario === 'collapse' && delay >= -1 && delay <= 4
      })
    },
    animate(time: number) {
      if (formations)
        for (const g of formations) if (g.visible) g.position.y = 0.012 + 0.018 * Math.sin(time * 1.7)
    },
  }
}
