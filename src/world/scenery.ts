import * as T from 'three'
import type { MapData, Tile } from '../types'
import { starts, tileId } from '../types/hex'
import { noise, random, tau } from './geography'
import type { Ground } from './land'
import { Batch, DetailGroup, mixed, palm } from './models'
import { Decals, type Point } from './decals'

export function country(scene: T.Group, map: MapData, g: Ground) {
  const rg = random(2814),
    shadows = new Decals(g, 0.012),
    fields = new Decals(g, 0.024),
    tracks = new Decals(g, 0.036)
  const chunks = new Map<number, Batch>()
  const levels = new DetailGroup()
  const coarse = new Batch()
  function batch(x: number, z: number) {
    const key = Math.floor(x / 13) + Math.floor(z / 12) * 16
    if (!chunks.has(key)) chunks.set(key, new Batch(coarse))
    return chunks.get(key)!
  }
  function orchard(x: number, z: number, n: number, radius: number) {
    for (let i = 0; i < n; i++) {
      const angle = rg() * tau,
        d = radius * Math.sqrt(rg())
      const tx = x + Math.cos(angle) * d,
        tz = z + Math.sin(angle) * d
      const f = g.sample(tx, tz),
        h = g.height(tx, tz)
      if (h < 0.03 || f.town < 1.35 || f.range > 0.58) continue
      const b = batch(tx, tz)
      const size = 0.28 + rg() * 0.36
      g.occlude(tx, tz, size * 0.82, 0.46)
      shadows.disk(tx, tz, size * 0.45, 0x3e321c, 6)
      if (tz > 9 && f.bank < 3.35 && rg() < 0.8) palm(b, tx, h - 0.04, tz, size, rg, f.bank < 0.58)
      else {
        b.add('post', 0x5f3826, tx, h + 0.12, tz, 0.052, 0.32, 0.052)
        const c = mixed(0x29451c, 0x899830, rg())
        if (tz < 9) {
          b.add('cap', c, tx, h + 0.44 * size, tz, 0.73 * size, size * 1.07, 0.73 * size)
          b.add('cap', mixed(c, 0xc9b438, 0.17), tx, h + 0.8 * size, tz, 0.62 * size, size, 0.62 * size)
        } else b.add('stone', c, tx, h + 0.54 * size, tz, 0.83 * size, 0.79 * size, 0.83 * size, rg() * tau)
      }
    }
  }
  function farm(x: number, z: number, angle: number) {
    const across = 0.63 + rg() * 0.66,
      along = 0.52 + rg() * 0.62
    const c = Math.cos(angle),
      s = Math.sin(angle)
    function pt(dx: number, dz: number): Point {
      return [x + c * dx + s * dz, z + c * dz - s * dx]
    }
    for (const k of [-1, 1])
      for (const j of [-1, 1]) {
        const color = rg() < 0.56 ? mixed(0xbb751c, 0xf0c631, rg()) : mixed(0x557921, 0xb3b339, rg())
        const width = across / 2 - 0.073,
          length = along / 2 - 0.052
        if (rg() < 0.13) continue
        for (let i = 0; i < 8; i++) {
          const dx = k * (0.038 + ((i + 0.5) * width) / 8)
          const tint = i % 2 ? mixed(color, 0xffde72, 0.18) : mixed(color, 0x5a3210, 0.39)
          fields.line(
            pt(dx, j * 0.03),
            pt(dx, j * (length + 0.03 - rg() * 0.035)),
            width / 8 + 0.004,
            tint,
            5,
            false,
          )
        }
      }
    tracks.line(pt(-across / 2, 0), pt(across / 2, 0), 0.053, 0xc4985d, 9, false)
  }
  function outcrop(t: Tile) {
    const b = batch(t.x, t.z),
      x = t.x,
      z = t.z,
      y = t.y
    if (!t.resource || y < 0.09) return
    if (t.resource === 'wood') orchard(x, z, 9, 0.7)
    else if (
      t.resource === 'copper' ||
      t.resource === 'tin' ||
      t.resource === 'silver' ||
      t.resource === 'clay'
    ) {
      const tint = { copper: 0xc1652d, tin: 0x778786, silver: 0xd3cfbd, clay: 0xc36f32 }[t.resource]
      for (let k = 0; k < 6; k++) {
        const a = rg() * tau,
          d = rg() * 0.32,
          h = 0.16 + rg() * 0.34,
          tx = x + d * Math.cos(a),
          tz = z + d * Math.sin(a)
        b.add(
          'stone',
          mixed(tint, 0x785137, rg() * 0.8),
          tx,
          g.height(tx, tz) + h * 0.12,
          tz,
          h * 1.25,
          h,
          h,
          rg() * tau,
        )
      }
      b.box(0x41291c, x, y + 0.11, z + 0.165, 0.196, 0.22, 0.085)
      for (const j of [-1, 1]) b.box(0x7d4928, x + j * 0.109, y + 0.115, z + 0.219, 0.042, 0.29, 0.067)
      b.box(0xd7aa66, x, y + 0.255, z + 0.219, 0.31, 0.045, 0.07)
    }
  }
  for (const t of map.tiles) {
    const { x, z } = t,
      f = g.sample(x, z)
    if (t.biome === 'sea') continue
    outcrop(t)
    if (
      f.town > 1.38 &&
      f.range < 0.22 &&
      f.wet > 0.39 &&
      (t.resource === 'barley' || (f.moisture > 0.5 && rg() < 0.5))
    )
      farm(x, z, (rg() - 0.35) * 1.5)
    if (f.moisture > 0.29 && f.town > 1.35 && f.range < 0.26 && rg() < 0.51)
      orchard(x + rg() - 0.42, z + rg() - 0.47, 2 + Math.floor(rg() * 6), 0.83)
  }
  // Broken rock faces with larger angular scree below the Zagros ridgeline.
  for (let i = 0; i < 6200; i++) {
    const x = rg() * 60 - 2,
      z = rg() * 36 - 2,
      f = g.sample(x, z),
      y = g.height(x, z)
    if (f.town < 1.35 || y < 0.03) continue
    const b = batch(x, z)
    if (f.range > 0.18) {
      const scale = (0.57 + rg() * 1.02) * f.range
      g.occlude(x, z, scale * 0.96, 0.39)
      const color = mixed(0x735340, 0xcd9e76, rg())
      b.add(
        'stone',
        color,
        x,
        y - 0.11,
        z,
        scale,
        scale * (0.56 + rg() * 0.9),
        scale * 1.51,
        rg() * 0.44,
        rg() * 0.41,
        rg() * 0.47,
      )
      b.add(
        'needle',
        mixed(color, 0x765645, 0.4),
        x + 0.18,
        y - 0.14,
        z + 0.05,
        scale * 0.88,
        scale * 1.52,
        scale * 0.95,
        0.36,
        0.3,
        -0.23,
      )
    } else if (rg() < 0.5) {
      const scale = 0.04 + rg() ** 3 * 0.32
      g.occlude(x, z, scale * 0.91, 0.35)
      const color = f.moisture > 0.32 ? mixed(0x3e5018, 0x8e9c33, rg()) : mixed(0x95704b, 0xd0a66d, rg())
      b.add('stone', color, x, y + 0.038, z, scale * 1.3, scale * 0.81, scale, rg() * tau)
      b.add(
        'stone',
        color,
        x + scale * 0.58,
        y + 0.03,
        z + 0.018,
        scale * 0.81,
        scale * 0.52,
        scale * 0.8,
        rg() * tau,
      )
    }
  }
  for (const river of map.rivers) {
    for (let i = 2; i < river.points.length; i += 3) {
      const [x, z] = river.points[i]
      if (z > 33) continue
      const [nx, nz] = river.points[i - 2]
      const angle = Math.atan2(z - nz, x - nx)
      for (const side of [-1, 1]) {
        const d = side * (river.width * 0.5 + 0.068 + rg() * 0.23),
          tx = x + Math.sin(angle) * d,
          tz = z - Math.cos(angle) * d
        const y = g.height(tx, tz),
          f = g.sample(tx, tz)
        if (f.town < 1.32 || f.coast < 0.2) continue
        if (rg() < 0.16) orchard(tx, tz, 2 + Math.floor(rg() * 4), 0.6)
        else if (y > -0.03 && rg() < 0.75) {
          for (let k = 0; k < 4; k++) {
            const h = 0.09 + rg() * 0.16
            batch(tx, tz).add(
              'needle',
              mixed(0x52611d, 0xbbbd58, rg()),
              tx + rg() * 0.16 - 0.08,
              y + 0.28 * h,
              tz + rg() * 0.16 - 0.08,
              0.078,
              h,
              0.059,
              0,
              (rg() - 0.5) * 0.66,
              (rg() - 0.5) * 0.66,
            )
          }
        }
      }
    }
  }
  // Footpaths connect towns along the valleys and break at the waterline.
  const roads: number[][] = [
    [0, 5],
    [0, 6],
    [0, 1],
    [0, 4],
    [1, 7],
    [1, 6],
    [1, 8],
    [6, 8],
    [8, 2],
    [3, 9],
    [4, 10],
    [5, 4],
  ]
  for (const [from, to] of roads) {
    const tile = (index: number) => map.tiles[tileId(starts[index][2], starts[index][3])]
    const u = tile(from),
      v = tile(to)
    const n = Math.ceil(Math.hypot(u.x - v.x, u.z - v.z) * 8)
    let prev: Point = [u.x, u.z]
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        x = u.x * (1 - t) + v.x * t,
        z = u.z * (1 - t) + v.z * t
      const p: Point = [
        x + (noise(x * 0.52, z * 0.52) - 0.5) * 0.97,
        z + (noise(z * 0.69, x * 0.69) - 0.5) * 0.72,
      ]
      tracks.line(prev, p, 0.088 + rg() * 0.031, 0xe1bb79, 1, false)
      prev = p
    }
  }
  for (const [, , q, r] of starts) {
    const t = map.tiles[tileId(q, r)]
    g.occlude(t.x, t.z, 1.68, 0.74)
  }
  // Reuse the original placement and random choices at both levels. At wide
  // zoom one instanced draw for each silhouette replaces the nearby chunks.
  for (const b of chunks.values()) b.draw(levels.near)
  coarse.draw(levels.far)
  scene.add(levels)
  shadows.draw(scene, 0.29)
  const farmMesh = fields.draw(scene, 1, true)
  tracks.draw(scene, 0.74, true)
  function season(turn: number) {
    if (farmMesh) farmMesh.material.color.setHex([0xffffff, 0xffd988, 0xd8a868, 0xb7d293][(turn - 1) % 4])
  }
  return { levels, season }
}
