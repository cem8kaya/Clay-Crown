import * as T from 'three'
import type { Layer, MapData, State, Tile, Unit } from '../types'
import { distance } from '../types/hex'
import { profiles } from '../engine'
import { clamp } from './geography'
import { Batch, clear, DetailGroup, standard } from './models'
import type { Ground } from './land'
import { Decals, type Point } from './decals'

const bronze = 0xa66b2f,
  skin = 0xc0774a,
  gold = 0xfbc358,
  wood = 0x633d24
function animal(b: Batch, x: number, z: number, horse: boolean) {
  const c = horse ? 0x824620 : 0x8c7461
  b.box(c, x, 0.24, z, 0.142, 0.153, 0.32)
  b.box(c, x, 0.351, z + 0.148, 0.11, 0.234, 0.108, 0, 0.34)
  b.box(c, x, 0.443, z + 0.214, 0.122, 0.108, 0.162)
  for (const dx of [-1, 1]) {
    b.box(c, x + 0.034 * dx, 0.513, z + 0.189, 0.027, horse ? 0.067 : 0.104, 0.033)
    for (const dz of [-1, 1])
      b.box(wood, x + 0.046 * dx, 0.113, z + 0.115 * dz, 0.036, 0.226, 0.046, 0, 0.19 * dx * dz)
    if (!horse) b.box(0xc69853, x + 0.084 * dx, 0.31, z, 0.096, 0.138, 0.197)
  }
}
function wheel(b: Batch, x: number, z: number) {
  b.add('wheel', wood, x, 0.159, z, 0.328, 0.328, 0.328, Math.PI / 2)
  for (let k = 0; k < 3; k++) b.box(bronze, x, 0.159, z, 0.03, 0.302, 0.025, 0, (k * Math.PI) / 3)
  b.box(gold, x, 0.159, z, 0.08, 0.065, 0.065)
}
function soldier(b: Batch, c: number, x: number, y: number, z: number, archer: boolean) {
  b.add('post', c, x, y + 0.223, z, 0.137, 0.218, 0.147)
  b.box(0xeee1bd, x, y + 0.163, z, 0.15, 0.106, 0.122)
  for (const side of [-1, 1]) {
    b.box(skin, x + 0.037 * side, y + 0.068, z, 0.042, 0.138, 0.052)
    b.box(skin, x + 0.079 * side, y + 0.29, z + 0.016, 0.044, 0.052, 0.165)
  }
  b.add('stone', skin, x, y + 0.408, z, 0.134, 0.168, 0.134)
  b.add('cap', bronze, x, y + 0.482, z, 0.163, 0.143, 0.16)
  b.add('needle', c, x, y + 0.568, z - 0.022, 0.046, 0.126, 0.132)
  if (!archer) {
    b.add('post', gold, x - 0.076, y + 0.259, z + 0.128, 0.213, 0.039, 0.214, 0, Math.PI / 2)
    b.add('post', c, x - 0.076, y + 0.259, z + 0.15, 0.159, 0.031, 0.159, 0, Math.PI / 2)
    b.box(wood, x + 0.101, y + 0.363, z + 0.107, 0.022, 0.73, 0.022, 0, 0.17)
    b.add('needle', 0xe6cba1, x + 0.101, y + 0.772, z + 0.178, 0.059, 0.146, 0.048, 0, 0.17)
  } else {
    for (const dy of [-1, 1])
      b.box(wood, x + 0.086, y + 0.289 + dy * 0.085, z + 0.17, 0.033, 0.19, 0.027, 0, -0.43 * dy)
    b.box(0xd8c791, x + 0.086, y + 0.289, z + 0.132, 0.012, 0.35, 0.012)
    b.box(wood, x + 0.086, y + 0.292, z + 0.09, 0.022, 0.022, 0.425)
  }
}
// At map scale each formation uses one box batch. Preserve the formation,
// weapon silhouette and colours so neighbouring armies remain distinct.
function formation(root: T.Group, kind: Unit['kind'], c: number) {
  const b = new Batch()
  if (kind === 'archer' || kind === 'spear') {
    for (let i = 0; i < 6; i++) {
      const x = ((i % 3) - 1) * 0.3,
        z = i < 3 ? -0.161 : 0.161
      b.box(c, x, 0.18, z, 0.155, 0.35, 0.144)
      b.box(bronze, x, 0.42, z, 0.132, 0.174, 0.134)
      if (kind === 'spear') {
        b.box(wood, x + 0.101, 0.39, z + 0.114, 0.034, 0.78, 0.034, 0, 0.17)
        b.box(gold, x - 0.066, 0.259, z + 0.125, 0.19, 0.18, 0.035)
      } else b.box(wood, x + 0.094, 0.29, z + 0.131, 0.042, 0.35, 0.056)
    }
  } else if (kind === 'chariot') {
    for (const x of [-0.134, 0.134]) {
      b.box(0x824620, x, 0.18, 0.247, 0.16, 0.29, 0.34)
      b.box(0x824620, x, 0.379, 0.421, 0.12, 0.24, 0.14, 0, 0.34)
    }
    b.box(bronze, 0, 0.184, -0.26, 0.524, 0.26, 0.34)
    b.box(c, 0, 0.474, -0.26, 0.16, 0.385, 0.14)
  } else {
    b.box(bronze, 0, 0.136, 0, 0.61, 0.19, 0.69)
    b.box(wood, 0, 0.331, 0.13, 0.188, 0.18, 1.06)
    b.box(c, 0, 0.56, 0, 0.307, 0.171, 0.728)
  }
  b.box(wood, -0.35, 0.46, -0.31, 0.03, 0.92, 0.03)
  b.box(c, -0.222, 0.79, -0.31, 0.27, 0.226, 0.018)
  b.box(gold, -0.222, 0.88, -0.31, 0.28, 0.035, 0.024)
  b.draw(root)
}
function soldierGroup(u: Unit) {
  const root = new DetailGroup(),
    b = new Batch()
  const c = u.owner === 'raider' ? 0x35203c : parseInt(profiles[u.owner].color.slice(1), 16)
  if (u.kind === 'spear' || u.kind === 'archer') {
    for (let i = 0; i < 6; i++)
      soldier(b, c, ((i % 3) - 1) * 0.3, 0, i < 3 ? -0.161 : 0.161, u.kind === 'archer')
  } else if (u.kind === 'chariot') {
    for (const side of [-1, 1]) {
      animal(b, 0.134 * side, 0.247, true)
      wheel(b, side * 0.246, -0.273)
      b.box(wood, side * 0.226, 0.267, -0.073, 0.032, 0.032, 0.56)
    }
    b.box(wood, 0, 0.167, -0.275, 0.422, 0.094, 0.262)
    b.box(bronze, 0, 0.302, -0.172, 0.428, 0.212, 0.059)
    soldier(b, c, 0, 0.19, -0.277, true)
  } else {
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        wheel(b, x * 0.287, z * 0.242)
        b.box(wood, x * 0.147, 0.37, z * 0.242, 0.054, 0.495, 0.054, 0, 0, x * 0.48)
      }
    b.box(bronze, 0, 0.154, 0, 0.524, 0.074, 0.648)
    b.add('post', wood, 0, 0.331, 0.121, 0.178, 0.986, 0.18, 0, Math.PI / 2)
    b.add('post', bronze, 0, 0.331, 0.591, 0.215, 0.123, 0.226, 0, Math.PI / 2)
    b.box(c, 0, 0.638, 0, 0.291, 0.067, 0.719)
  }
  standard(b, -0.35, 0, -0.31, 0.928, c)
  b.draw(root.near)
  formation(root.far, u.kind, c)
  return root
}
export function armies(scene: T.Group) {
  const moving = new Map<string, { model: DetailGroup; goal: T.Vector3 }>()
  let far = false
  return {
    useOverview(value: boolean) {
      far = value
      for (const { model } of moving.values()) model.useOverview(value)
    },
    reset() {
      for (const { model } of moving.values()) {
        scene.remove(model)
        clear(model)
      }
      moving.clear()
    },
    sync(s: State) {
      for (const [id, item] of moving)
        if (!s.units.some((u) => u.id === id)) {
          scene.remove(item.model)
          clear(item.model)
          moving.delete(id)
        }
      for (const u of s.units) {
        const t = s.map.tiles[u.tile],
          fortified = s.cities.some((c) => c.tile === u.tile)
        const target = new T.Vector3(
          t.x,
          t.y + (t.biome === 'mountain' ? 0.41 : 0.062),
          t.z + (fortified ? 0.98 : 0),
        )
        const item = moving.get(u.id)
        if (!item) {
          const model = soldierGroup(u)
          model.useOverview(far)
          model.position.copy(target)
          model.rotation.y = u.owner === s.player ? 0.58 : -0.58
          scene.add(model)
          moving.set(u.id, { model, goal: target })
        } else if (!item.goal.equals(target)) {
          item.model.rotation.y = Math.atan2(target.x - item.goal.x, target.z - item.goal.z)
          item.goal.copy(target)
        }
      }
    },
    animate(dt: number) {
      let dirty = false
      for (const { model, goal } of moving.values()) {
        if (model.position.equals(goal)) continue
        model.position.lerp(goal, 1 - Math.exp(-10 * dt))
        if (model.position.distanceTo(goal) < 0.041) {
          model.position.copy(goal)
          dirty = true
        }
      }
      return dirty
    },
  }
}

function boat() {
  const root = new T.Group(),
    b = new Batch()
  b.add('post', 0x74411f, 0, 0.052, 0, 0.224, 0.122, 0.633)
  b.add('post', 0xcc9140, 0, 0.102, 0, 0.211, 0.076, 0.622)
  for (const k of [-1, 1]) {
    b.box(0xab6728, 0, 0.123, k * 0.282, 0.096, 0.099, 0.179, 0, -k * 0.71)
    b.box(wood, k * 0.087, 0.138, 0, 0.034, 0.065, 0.396)
  }
  b.box(wood, 0, 0.303, -0.034, 0.022, 0.504, 0.022)
  b.box(0xffe6a0, 0, 0.374, 0.014, 0.344, 0.252, 0.023, 0.286, 0.235)
  b.box(0xf8b845, 0, 0.491, 0.044, 0.371, 0.038, 0.035, 0.286)
  b.draw(root, false)
  return root
}
export function boats(scene: T.Group, map: MapData) {
  const fleet = map.rivers.flatMap((r, i) => {
    if (i > 2) return []
    const n = Math.floor(r.points.length / 78)
    return Array.from({ length: n }, (_, j) => {
      const model = boat()
      scene.add(model)
      return { model, path: r.points, offset: (j + 0.51) / n }
    })
  })
  return (time: number) => {
    for (const { model, path, offset } of fleet) {
      const t = 16 + (path.length - 20) * (((time * 1.55) / path.length + offset) % 1),
        k = Math.floor(t),
        a = path[k],
        b = path[k + 1]
      model.position.set(
        a[0] + (b[0] - a[0]) * (t - k),
        0.004 + 0.009 * Math.sin(time * 2),
        a[1] + (b[1] - a[1]) * (t - k),
      )
      model.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1])
    }
  }
}
function overland(start: Tile, end: Tile, tiles: Tile[]) {
  const prev = new Map<number, number>(),
    score = new Map([[start.id, 0]])
  const pending = new Set([start.id])
  while (pending.size) {
    let n = start.id,
      best = Infinity
    for (const id of pending) {
      const s = score.get(id)! + distance(tiles[id], end)
      if (s < best) {
        n = id
        best = s
      }
    }
    if (n === end.id) break
    pending.delete(n)
    for (const k of tiles[n].neighbors) {
      const t = tiles[k]
      if (t.biome === 'sea') continue
      const cost = score.get(n)! + (t.biome === 'mountain' ? 4 : t.y < 0.04 ? 2 : 1)
      if (cost < (score.get(k) ?? Infinity)) {
        score.set(k, cost)
        prev.set(k, n)
        pending.add(k)
      }
    }
  }
  const path: Point[] = []
  let at: number | undefined = end.id
  while (at !== undefined) {
    path.unshift([tiles[at].x, tiles[at].z])
    at = prev.get(at)
  }
  return path
}
export function commerce(scene: T.Group, g: Ground) {
  const root = new T.Group()
  scene.add(root)
  const trains: { path: Point[]; model: T.Group; offset: number }[] = []
  return {
    sync(s: State, layer: Layer) {
      clear(root)
      trains.length = 0
      const ink = new Decals(g, 0.113)
      const routes = s.routes.map(({ from, to, active }) => ({ from, to, active, local: false }))
      for (const c of s.cities) {
        const capital = s.cities.find((other) => other.capital && other.owner === c.owner)
        if (!c.capital && capital) routes.push({ from: capital.id, to: c.id, active: true, local: true })
      }
      for (const route of routes) {
        const from = s.cities.find((c) => c.id === route.from),
          to = s.cities.find((c) => c.id === route.to)
        if (!from || !to) continue
        const path = overland(s.map.tiles[from.tile], s.map.tiles[to.tile], s.map.tiles)
        if (path.length < 2) continue
        for (let i = 0; i < path.length - 1 && !route.local; i++) {
          const a = path[i],
            b = path[i + 1]
          ink.line(a, b, layer === 'trade' ? 0.102 : 0.046, route.active ? 0xffbe23 : 0x812a24, 18)
          ink.disk(a[0], a[1], layer === 'trade' ? 0.127 : 0.078, 0xffeb85)
        }
        if (!route.active) continue
        const model = new T.Group(),
          b = new Batch()
        for (let i = 0; i < 2; i++) animal(b, 0, -i * 0.565, false)
        if (!route.local) standard(b, 0, 0.32, -0.578, 0.41, 0xae302a)
        b.draw(model, false)
        root.add(model)
        trains.push({ model, path, offset: 0.56 + trains.length * 0.17 })
      }
      ink.draw(root, layer === 'trade' ? 1 : 0.83)
    },
    animate(time: number) {
      for (const { model, path, offset } of trains) {
        const t = ((offset + (time * 0.102) / path.length) % 1) * (path.length - 1),
          i = Math.floor(t),
          a = path[i],
          b = path[i + 1]
        const x = a[0] + (b[0] - a[0]) * (t - i),
          z = a[1] + (b[1] - a[1]) * (t - i)
        model.position.set(x, Math.max(0, g.height(x, z)) + 0.041 + 0.017 * Math.sin(time * 11), z)
        model.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1])
      }
    },
  }
}
