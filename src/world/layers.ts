import * as T from 'three'
import { influence, profiles } from '../engine'
import { distance } from '../types/hex'
import type { Layer, Nation, State, Tile } from '../types'
import { tau } from './geography'
import { Decals, type Point } from './decals'
import { mixed } from './models'
import type { Ground } from './land'

const nationalColor = (n: Nation) => parseInt(profiles[n].color.slice(1), 16)
function corner(t: Tile, k: number, r = 1): Point {
  const ang = ((k - 0.5) * tau) / 6
  return [t.x + Math.cos(ang) * r, t.z + Math.sin(ang) * r]
}
function edge(d: Decals, t: Tile, k: number, width: number, c: number, r = 1, dashed = false) {
  if (dashed) {
    const a = corner(t, k, r),
      b = corner(t, k + 1, r)
    const p = (j: number): Point => [a[0] + (b[0] - a[0]) * j, a[1] + (b[1] - a[1]) * j]
    for (let i = 0; i < 4; i++) d.line(p(i / 4), p(i / 4 + 0.19), width, c, 3)
  } else d.line(corner(t, k, r), corner(t, k + 1, r), width, c, 10)
}
export function grid(root: T.Group, tiles: Tile[], g: Ground) {
  const lines = new Decals(g, 0.052)
  for (const t of tiles) {
    for (let k = 0; k < 6; k++) if (k < 3 || t.neighbors.length < 6) edge(lines, t, k, 0.018, 0xffe7b5)
  }
  return lines.draw(root, 0.33)
}
export function territory(root: T.Group, s: State, g: Ground, layer: Layer) {
  const border = new Decals(g, 0.069),
    overlay = new Decals(g, 0.058)
  const owner = s.map.tiles.map((t) => {
    if (t.biome === 'sea') return
    let best = Infinity,
      side: Nation | undefined
    for (const c of s.cities) {
      const d = distance(s.map.tiles[c.tile], t)
      if (d <= (c.capital ? 3 : 2) && d < best) {
        side = c.owner
        best = d
      }
    }
    return side
  })
  for (const t of s.map.tiles) {
    const n = owner[t.id]
    if (n)
      for (let k = 0; k < 6; k++) {
        const [x, z] = corner(t, k + 0.5, Math.sqrt(3))
        const neighbor = t.neighbors.find((id) => {
          const o = s.map.tiles[id]
          return Math.abs(x - o.x) < 0.01 && Math.abs(z - o.z) < 0.01
        })
        if (neighbor !== undefined && owner[neighbor] === n) continue
        edge(border, t, k, 0.042, nationalColor(n), 0.97, true)
      }
    if (layer === 'culture' && t.biome !== 'sea') {
      const scores = Object.entries(influence(s, t)).sort((a, b) => b[1] - a[1])
      if (scores.length) overlay.disk(t.x, t.z, 0.979, nationalColor(scores[0][0] as Nation), 6, tau / 12)
    }
    if (layer === 'salt' && t.biome !== 'sea') {
      const c = s.cities.reduce((a, b) =>
        distance(t, s.map.tiles[a.tile]) < distance(t, s.map.tiles[b.tile]) ? a : b,
      )
      if (distance(t, s.map.tiles[c.tile]) < 3)
        overlay.disk(t.x, t.z, 0.979, mixed(0x87ba49, 0xd6471a, c.salt / 100), 6, tau / 12)
    }
  }
  border.draw(root, 0.91)
  overlay.draw(root, 0.48)
}
export function highlight(
  root: T.Group,
  s: State,
  g: Ground,
  id: number,
  radius: number,
  reachable: number[] = [],
  path: number[] = [],
  hover = false,
) {
  const mark = new Decals(g, 0.082),
    range = new Decals(g, 0.076)
  for (const idx of reachable) {
    const t = s.map.tiles[idx]
    if (!t) continue
    const enemy =
      s.units.some((u) => u.tile === idx && u.owner !== s.player) ||
      s.cities.some((c) => c.tile === idx && c.owner !== s.player)
    range.disk(t.x, t.z, 0.96, enemy ? 0xe15831 : 0x547994, 6, tau / 12)
    for (let k = 0; k < 6; k++) edge(mark, t, k, 0.023, enemy ? 0xf47c39 : 0xffebad, 0.967)
  }
  const t = s.map.tiles[id]
  if (t)
    for (let k = 0; k < 6; k++) {
      edge(mark, t, k, hover ? 0.028 : 0.055, hover ? 0xffedbc : 0xffc22d, radius)
      if (!hover) edge(mark, t, k, 0.018, 0xffffb2, radius + 0.044)
    }
  for (let i = 1; i < path.length; i++) {
    const a = s.map.tiles[path[i - 1]],
      b = s.map.tiles[path[i]]
    for (let k = 0; k < 5; k++)
      mark.disk(a.x + ((b.x - a.x) * k) / 5, a.z + ((b.z - a.z) * k) / 5, 0.059, 0xffe880, 7)
  }
  range.draw(root, 0.38)
  const mesh = mark.draw(root, hover ? 0.77 : 1)
  if (mesh) mesh.material.toneMapped = false
}
