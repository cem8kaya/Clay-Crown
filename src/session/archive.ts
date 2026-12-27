import { districts } from '../engine/districts'
import { crisisOutcome, finalTurn, relief, waves } from '../engine/collapse'
import { emptySchools, laws, topics, threshold } from '../types/knowledge'
import type { State, MapData, Pose, Selection, Layer, Nation, Tech } from '../types'
import { buildings, profiles, resources } from '../engine'
import { scheduledKind } from '../engine/decisions'
import { troops } from '../simulation'
import { starts, tileId, key } from '../types/hex'

export const levels = { easy: 'Kolay', normal: 'Normal', hard: 'Zor' }
export const periods = { 0: 'Kapalı', 4: '4 turda bir', 6: '6 turda bir' }
export type View = {
  camera: Pose
  selection: Selection
  layer: Layer
  grid: boolean
  nodes: boolean
  unread: boolean
}
export type GameSave = {
  format: 'clay-crown'
  version: 5
  mapId: 'near-east-1'
  id: string
  kind: 'auto' | 'manual'
  title: string
  savedAt: number
  game: Omit<State, 'map'>
  view: View
}
export const SLOT = 'clay-crown.save.'
export const VOLUME = 'clay-crown.volume'
const nations = Object.keys(profiles) as Nation[]
const goods = Object.keys(resources)
export const maxBytes = 512 * 1024
export function uid() {
  return Array.from(crypto.getRandomValues(new Uint32Array(4)), (x) =>
    x.toString(16).padStart(8, '0'),
  ).join('')
}
export function completed(game: GameSave['game']) {
  if (game.scenario === 'collapse') return crisisOutcome(game)
  const count = game.cities.filter((c) => c.owner === game.player).length
  if (game.culturalWinner)
    return game.culturalWinner === game.player ? 'Kültürel zafer' : 'Kültürel yenilgi'
  return count === 0 ? 'Yenilgi' : count === game.cities.length ? 'Zafer' : ''
}
export function snapshot(
  state: State,
  view: View,
  id: string,
  title: string,
  kind: GameSave['kind'],
  now = Date.now(),
): GameSave {
  const { map, ...game } = state
  return {
    format: 'clay-crown',
    version: 5,
    mapId: 'near-east-1',
    id,
    title,
    kind,
    savedAt: now,
    game,
    view,
  }
}
function check(v: unknown): asserts v {
  if (!v) throw new Error('Kayıt eksik veya geçersiz. Mevcut oyun değişmedi.')
}
const int = (n: number, lo = 0, hi = 1e9) => Number.isSafeInteger(n) && n >= lo && n <= hi
const real = (n: number, min: number, max: number) => Number.isFinite(n) && n >= min && n <= max
const object = (o: unknown) => o !== null && typeof o === 'object' && !Array.isArray(o)
const word = (t: string, size = 48) => typeof t === 'string' && t.trim().length > 0 && t.length <= size
const isId = (v: string) => typeof v === 'string' && /^[a-f0-9]{32}$/.test(v)

// Treat both local and imported records as untrusted. Check each reference
// before the renderer or the economy is allowed to see a reconstructed state.
export function parseSave(raw: string, map: MapData): GameSave {
  check(raw.length <= maxBytes)
  const d: Omit<GameSave, 'version'> & { version: number } = JSON.parse(raw)
  check(object(d) && d.format === 'clay-crown')
  if (![1, 2, 3, 4, 5].includes(d.version) || d.mapId !== 'near-east-1')
    throw new Error('Kayıt sürümü veya haritası bu oyunla uyumlu değil.')
  check(
    isId(d.id) &&
      word(d.title) &&
      ['auto', 'manual'].includes(d.kind) &&
      int(d.savedAt, 1, 8640000000000000),
  )
  const s = d.game
  // A v1 snapshot can predate this turn's decision schedule. Do not impose
  // retroactive choices on it or write anything until the save is validated.
  if (d.version === 1 && object(s)) {
    Object.assign(s, { treaties: [], truces: [], stele: false, pending: null })
  }
  // Preserve the original conquest-only rule in campaigns begun before 0.3.
  if (d.version < 3 && object(s))
    Object.assign(s, { schools: emptySchools(), culturalWinner: null, cultureVictory: false })
  if (d.version < 4 && object(s))
    Object.assign(s, { scenario: 'classic', strategy: 'legacy', aid: [null, null, null] })
  if (d.version < 5 && object(s)) s.aiDistricts = false
  check(object(s) && typeof s.aiDistricts === 'boolean')
  check(object(s) && nations.includes(s.player) && int(s.turn, 1) && int(s.serial, 1))
  check(Object.keys(levels).includes(s.difficulty) && [0, 4, 6].includes(s.raidPeriod))
  check(['clear', 'rain', 'sand'].includes(s.weather))
  check(object(s.stocks) && Object.keys(s.stocks).length === nations.length)
  for (const n of nations) {
    const stock = s.stocks[n]
    check(object(stock) && Object.keys(stock).length === goods.length)
    for (const amount of Object.values(stock)) check(int(amount, 0, Number.MAX_SAFE_INTEGER))
    for (const k of goods) check(Object.hasOwn(stock, k))
  }
  check(Array.isArray(s.cities) && s.cities.length === starts.length)
  s.cities.forEach((c, i) => {
    const [name, , q, r] = starts[i]
    check(
      c.id === 'c' + i &&
        c.name === name &&
        c.tile === tileId(q, r) &&
        c.capital === i < 5 &&
        nations.includes(c.owner),
    )
    check(int(c.hp, 1, 100) && int(c.salt, 0, 100) && int(c.pop, 1, 16) && int(c.loyalty, 0, 100))
    check(
      Array.isArray(c.buildings) &&
        c.buildings.every((b) => Object.keys(buildings).includes(b)) &&
        new Set(c.buildings).size === c.buildings.length,
    )
    if (d.version < 5) {
      delete c.project
      delete c.district
    }
    if (c.district !== undefined)
      check(typeof c.district === 'string' && Object.hasOwn(districts, c.district))
    if (c.project !== undefined) {
      const p = c.project
      check(
        c.district === undefined &&
          object(p) &&
          typeof p.kind === 'string' &&
          Object.hasOwn(districts, p.kind) &&
          int(p.remaining, 1, districts[p.kind].duration),
      )
    }
    check(typeof c.irrigating === 'boolean' && (!c.irrigating || c.buildings.includes('canal')))
  })
  const ids = new Set<string>(),
    occupied = new Set<number>()
  check(Array.isArray(s.units) && s.units.length <= map.tiles.length)
  for (const u of s.units) {
    check(
      typeof u.id === 'string' &&
        /^u[1-9][0-9]*$/.test(u.id) &&
        Number(u.id.slice(1)) < s.serial &&
        !ids.has(u.id),
    )
    check(
      (nations.includes(u.owner as Nation) || u.owner === 'raider') && Object.keys(troops).includes(u.kind),
    )
    if (d.version < 5) delete u.fortified
    check(u.fortified === undefined || (u.fortified === true && u.owner === s.player && u.moves === 0))
    check(int(u.hp, 1, 100) && int(u.moves, 0, troops[u.kind].moves))
    check(
      int(u.tile, 0, map.tiles.length - 1) && map.tiles[u.tile].biome !== 'sea' && !occupied.has(u.tile),
    )
    const town = s.cities.find((c) => c.tile === u.tile)
    check(!town || town.owner === u.owner)
    ids.add(u.id)
    occupied.add(u.tile)
  }
  check(object(s.relations) && Array.isArray(s.routes) && s.routes.length <= 10)
  const pairs = new Set(nations.flatMap((a) => nations.filter((b) => b !== a).map((b) => key(a, b))))
  const traders = new Set<string>()
  for (const [pair, status] of Object.entries(s.relations)) {
    check(pairs.has(pair) && ['war', 'trade', 'peace'].includes(status))
    if (status === 'trade') traders.add(pair)
  }
  for (const r of s.routes) {
    check(nations.includes(r.a) && nations.includes(r.b) && traders.delete(key(r.a, r.b)))
    check(
      s.cities.some((c) => c.id === r.from && c.owner === r.a) &&
        s.cities.some((c) => c.id === r.to && c.owner === r.b),
    )
    check(
      typeof r.active === 'boolean' && goods.includes(r.get) && goods.includes(r.give) && r.get !== r.give,
    )
  }
  check(!traders.size && Array.isArray(s.log) && s.log.length <= 150)
  for (const e of s.log) check(int(e.turn, 1, s.turn) && word(e.text, 512))
  check(['classic', 'collapse'].includes(s.scenario) && ['rulers', 'legacy'].includes(s.strategy))
  check(Array.isArray(s.aid) && s.aid.length === waves.length)
  for (const [i, aid] of s.aid.entries())
    check(
      aid === null ||
        (s.scenario === 'collapse' &&
          typeof aid === 'string' &&
          Object.hasOwn(relief, aid) &&
          (i === 0 || s.turn >= waves[i - 1].turn)),
    )
  if (s.scenario === 'collapse') {
    check(
      s.strategy === 'rulers' &&
        s.turn <= finalTurn &&
        s.raidPeriod === 0 &&
        s.cultureVictory === false &&
        s.culturalWinner === null,
    )
    check(s.turn <= waves[1].turn || Boolean(s.aid[0] || s.aid[1]))
    check(s.turn <= waves[2].turn || s.aid.filter(Boolean).length >= 2)
  }
  validateKnowledge(s)
  if (s.scenario === 'collapse')
    for (const n of nations)
      check(s.schools[n].known.includes('bronze') && s.schools[n].known.includes('writing'))
  validateCourt(s)
  const v = d.view
  check(
    object(v) &&
      ['normal', 'culture', 'salt', 'trade'].includes(v.layer) &&
      [v.grid, v.nodes, v.unread].every((x) => typeof x === 'boolean'),
  )
  const { camera, selection } = v
  check(
    object(camera) &&
      real(camera.x, 0, 56) &&
      real(camera.z, 0, 32) &&
      real(camera.span, 4.7, 31) &&
      real(camera.tilt, 0.19, 1.44),
  )
  check(
    object(selection) &&
      Object.keys(selection).length <= 1 &&
      Object.keys(selection).every((k) => ['unit', 'tile', 'city'].includes(k)),
  )
  if (selection.unit !== undefined) check(ids.has(selection.unit))
  if (selection.city !== undefined) check(s.cities.some((c) => c.id === selection.city))
  if (selection.tile !== undefined) check(int(selection.tile, 0, map.tiles.length - 1))
  return { ...d, version: 5 }
}

function validateKnowledge(s: GameSave['game']) {
  check(
    typeof s.cultureVictory === 'boolean' &&
      object(s.schools) &&
      Object.keys(s.schools).length === nations.length,
  )
  const tech = (id: Tech) => typeof id === 'string' && Object.hasOwn(topics, id)
  for (const n of nations) {
    const r = s.schools[n]
    check(
      object(r) &&
        int(r.prestige, 0, Number.MAX_SAFE_INTEGER) &&
        Array.isArray(r.known) &&
        r.known.length <= Object.keys(topics).length,
    )
    const learned = new Set<Tech>()
    const ready = (id: Tech) =>
      tech(id) && !learned.has(id) && (!topics[id].requires || learned.has(topics[id].requires!))
    for (const id of r.known) {
      check(ready(id))
      learned.add(id)
    }
    check(r.goal === null || (tech(r.goal) && !learned.has(r.goal)))
    check(object(r.progress))
    for (const id of Object.keys(r.progress) as Tech[])
      check(ready(id) && int(r.progress[id]!, 1, topics[id].cost - 1))
    check(int(r.lawTurn, 0, s.turn) && (!r.lawTurn || learned.has('code')))
    check(r.law === null || (typeof r.law === 'string' && Object.hasOwn(laws, r.law) && r.lawTurn > 0))
  }
  if (s.culturalWinner !== null) {
    const w = s.culturalWinner
    check(s.cultureVictory && nations.includes(w) && s.pending === null)
    check(s.cities.some((c) => c.owner === s.player) && s.cities.some((c) => c.owner !== s.player))
    check(s.schools[w].known.includes('epic') && s.schools[w].prestige >= threshold)
    check(s.cities.filter((c) => c.owner === w && c.buildings.includes('archive')).length >= 2)
  }
}

function validateCourt(s: GameSave['game']) {
  const alive = new Set(s.cities.map((c) => c.owner))
  const partners = new Set<string>()
  const spouses = new Set<Nation>()
  const overlords = new Set<Nation>()
  const vassals = new Set<Nation>()
  function register(a: Nation, b: Nation) {
    check(a !== b && alive.has(a) && alive.has(b))
    const k = key(a, b)
    check(!partners.has(k) && s.relations[k] !== 'war')
    partners.add(k)
  }
  check(Array.isArray(s.treaties) && Array.isArray(s.truces) && s.treaties.length + s.truces.length <= 10)
  for (const t of s.treaties) {
    register(t.a, t.b)
    check(['alliance', 'marriage', 'vassal'].includes(t.kind) && int(t.turn, 1, s.turn))
    if (t.kind === 'marriage') {
      check(!spouses.has(t.a) && !spouses.has(t.b))
      spouses.add(t.a).add(t.b)
    }
    if (t.kind === 'vassal') {
      check(!vassals.has(t.a) && !vassals.has(t.b) && !overlords.has(t.b))
      vassals.add(t.b)
      overlords.add(t.a)
    }
  }
  for (const t of s.truces) {
    register(t.a, t.b)
    check(int(t.until, s.turn + 1, s.turn + 6))
  }
  check(typeof s.stele === 'boolean' && (!s.stele || s.turn >= 12))
  if (s.pending !== null) {
    check(object(s.pending) && !completed(s))
    const kind = scheduledKind(s.turn, s.stele)
    check(kind !== null && s.pending.kind === kind)
    check(s.cities.some((c) => c.id === s.pending!.city && c.owner === s.player))
  }
}

type Backend = Pick<Storage, 'length' | 'key' | 'getItem' | 'setItem' | 'removeItem'>
export function browserStorage(): Backend | undefined {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}
export class Archive {
  private memory = new Map<string, string>()
  private last = 0
  constructor(
    private map: MapData,
    private storage?: Backend,
  ) {}
  write(save: GameSave) {
    // The in-memory fallback keeps a playable copy if web storage is disabled/full.
    const k = SLOT + save.id
    save.savedAt = this.last = Math.max(Date.now(), this.last + 1)
    const raw = JSON.stringify(save)
    try {
      if (this.storage) {
        this.storage.setItem(k, raw)
        this.memory.delete(k)
        return true
      }
    } catch {}
    this.memory.set(k, raw)
    return false
  }
  get(id: string) {
    const k = SLOT + id
    try {
      const raw = this.memory.get(k) ?? this.storage?.getItem(k)
      if (raw) {
        const save = parseSave(raw, this.map)
        if (save.id === id) return save
      }
    } catch {}
  }
  list() {
    const names = new Set(this.memory.keys())
    let available = !!this.storage
    try {
      if (this.storage)
        for (let i = 0; i < this.storage.length; i++) {
          const k = this.storage.key(i)
          if (k?.startsWith(SLOT)) names.add(k)
        }
    } catch {
      available = false
    }
    const saves: GameSave[] = []
    let invalid = 0
    for (const k of names) {
      const item = this.get(k.slice(SLOT.length))
      if (item) saves.push(item)
      else invalid++
    }
    saves.sort((a, b) => b.savedAt - a.savedAt)
    if (saves.length) this.last = Math.max(this.last, Math.min(Date.now(), saves[0].savedAt))
    return { saves, invalid, available: available && !this.memory.size }
  }
  remove(id: string) {
    if (!isId(id)) return false
    try {
      this.storage?.removeItem(SLOT + id)
      this.memory.delete(SLOT + id)
      return true
    } catch {
      return false
    }
  }
  import(raw: string) {
    const d = parseSave(raw, this.map)
    d.id = uid()
    d.kind = 'manual'
    const persisted = this.write(d)
    return { save: d, persisted }
  }
}
