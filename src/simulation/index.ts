import type {
  BattleEvent,
  Building,
  City,
  Doctrine,
  Nation,
  Result,
  Side,
  State,
  Stats,
  Tile,
  Troop,
  Unit,
  Weather,
} from '../types'
import { COLS, ROWS, distance, key, log, relation } from '../types/hex'
import { hasTech, branches } from '../types/knowledge'
import { schedule } from '../engine/decisions'
import { crisisTurn, crisisOutcome } from '../engine/collapse'
import { advance } from '../engine/knowledge'
import { defenders, offer, sign, warBlock } from './treaties'
import { campaignScore, muster, objectiveBonus, policies, raidThreat, tradeScore } from './strategy'
import {
  build,
  canAfford,
  cancelTrade,
  economy,
  income,
  pay,
  profiles,
  toggleCanal,
  trade,
} from '../engine'

export const doctrines: Record<Nation, Doctrine> = policies
export const troops: Record<Troop, Stats> = {
  spear: {
    name: 'Mızraklı Piyade',
    desc: 'Savaş arabalarına karşı güçlü. Dağlarda mevzi alabilir.',
    moves: 3,
    attack: 36,
    defense: 16,
    range: 1,
    cost: { barley: 12, copper: 4, wood: 4, silver: 5 },
  },
  chariot: {
    name: 'Tunç Savaş Arabası',
    desc: 'Okçulara karşı güçlü. Açık arazide hızlı, dağlarda yavaş.',
    moves: 5,
    attack: 46,
    defense: 14,
    range: 1,
    cost: { barley: 20, copper: 12, tin: 5, wood: 14, silver: 14 },
  },
  archer: {
    name: 'Okçu',
    desc: 'Mızraklılara karşı güçlü. İki hücreden ok yağdırır. Fetih için yaklaşmalı.',
    moves: 3,
    attack: 31,
    defense: 8,
    range: 2,
    cost: { barley: 12, copper: 3, wood: 9, silver: 6 },
  },
  ram: {
    name: 'Koçbaşı',
    desc: 'Şehirleri ve surları yıkar. Açık alanda piyade desteğine ihtiyaç duyar.',
    moves: 2,
    attack: 21,
    defense: 9,
    range: 1,
    cost: { barley: 16, copper: 7, tin: 2, wood: 18, silver: 10 },
  },
}
const nations = Object.keys(profiles) as Nation[]
const fail = (msg: string): Result => ({ ok: false, msg })
const name = (n: Side) => (n === 'raider' ? 'İstilacı' : profiles[n].name)
const atWar = (s: State, a: Side, b: Side) =>
  a !== b && (a === 'raider' || b === 'raider' || relation(s, a, b) === 'war')
const cities = (s: State, n: Nation) => s.cities.filter((c) => c.owner === n)
const dist = (s: State, i: number, j: number) => distance(s.map.tiles[i], s.map.tiles[j])
const occupant = (s: State, id: number) =>
  s.units.find((v) => v.tile === id) ?? s.cities.find((c) => c.tile === id)
const dry = (t: Tile) => t.biome !== 'sea' && t.y > 0.04
function spawn(s: State, owner: Side, kind: Troop, tile: number) {
  const unit: Unit = { id: 'u' + s.serial++, owner, kind, tile, hp: 100, moves: troops[kind].moves }
  s.units.push(unit)
  return unit
}
export function deploy(s: State) {
  for (const n of nations) {
    const city = cities(s, n)[0]
    if (!city || s.units.some((u) => u.owner === n)) continue
    const home = s.map.tiles[city.tile]
    const target = s.map.tiles
      .filter((t) => dist(s, t.id, city.tile) === 2 && dry(t) && !occupant(s, t.id))
      .sort(
        (a, b) =>
          Number(a.biome === 'mountain') - Number(b.biome === 'mountain') ||
          Math.abs(a.r - home.r) - Math.abs(b.r - home.r) ||
          a.q - b.q,
      )[0]
    if (target) spawn(s, n, 'spear', target.id)
  }
}
export function recruit(s: State, c: City, kind: Troop): Result {
  if (!s.cities.includes(c)) return fail('Şehir bulunamadı.')
  const stock = s.stocks[c.owner],
    spec = troops[kind]
  if (!canAfford(stock, spec.cost)) return fail('Eğitim için kaynaklar yetersiz.')
  const tile = s.map.tiles[c.tile].neighbors
    .map((i) => s.map.tiles[i])
    .filter((t) => dry(t) && !occupant(s, t.id))
    .sort((a, b) => Number(a.biome === 'mountain') - Number(b.biome === 'mountain'))[0]
  if (!tile) return fail('Şehrin çevresinde boş kara hücresi yok.')
  pay(stock, spec.cost)
  spawn(s, c.owner, kind, tile.id)
  const msg = c.name + ' • ' + spec.name + ' sefere hazır.'
  if (c.owner === s.player) log(s, msg)
  return { ok: true, msg, sfx: kind === 'chariot' || kind === 'ram' ? 'wheel' : 'step' }
}
export function diplomacy(s: State, a: Nation, b: Nation, r: 'war' | 'peace'): Result {
  if (a === b || !cities(s, a).length || !cities(s, b).length) return fail('İki bağımsız devlet gerekli.')
  const prev = relation(s, a, b)
  if (prev === r) return fail(r === 'war' ? 'Zaten savaştasınız.' : 'Zaten barıştasınız.')
  if (r === 'war') {
    const blocked = warBlock(s, a, b)
    if (blocked) return fail(blocked)
  }
  if (prev === 'trade') {
    if (r === 'peace') return cancelTrade(s, a, b)
    cancelTrade(s, a, b)
  }
  s.relations[key(a, b)] = r
  let msg =
    profiles[a].name +
    ' ile ' +
    profiles[b].name +
    (r === 'war' ? ' arasında savaş başladı.' : ' barış antlaşması imzaladı.')
  if (r === 'war') {
    for (const ally of defenders(s, a, b)) {
      if (relation(s, a, ally) === 'trade') cancelTrade(s, a, ally)
      s.relations[key(a, ally)] = 'war'
      msg += ' ' + name(ally) + ' ordusu ' + name(b) + ' saflarında savaşa girdi.'
    }
  }
  log(s, msg)
  return { ok: true, msg }
}

function terrain(u: Unit, t: Tile) {
  if (t.biome === 'sea') return Infinity
  if (t.biome === 'mountain') return u.kind === 'chariot' ? 3 : 2
  return t.biome === 'marsh' || (t.river && t.y < 0.04) ? 2 : 1
}
function obstacles(s: State, u: Unit) {
  const blocked = new Set(s.units.filter((other) => other !== u).map((other) => other.tile))
  for (const c of s.cities) if (c.owner !== u.owner) blocked.add(c.tile)
  return blocked
}

// A* stops at a legal firing position. The final tile is then the target of
// the attack, never an instruction to stand underneath the defending unit.
export function pathfind(s: State, u: Unit, tile: number): number[] {
  const tiles = s.map.tiles,
    goal = tiles[tile]
  if (!goal || tile === u.tile || goal.biome === 'sea') return []
  const target = occupant(s, tile),
    attack = target && atWar(s, u.owner, target.owner)
  const blocked = obstacles(s, u)
  if (!attack && blocked.has(tile)) return []
  const range = attack ? ('pop' in target && target.hp === 1 ? 1 : troops[u.kind].range) : 0
  const cost = new Map([[u.tile, 0]]),
    prev = new Map<number, number>()
  const h = (i: number) => Math.max(0, distance(tiles[i], goal) - range)
  const open = new Map([[u.tile, h(u.tile)]])
  while (open.size) {
    let current = -1,
      best = Infinity
    for (const [id, f] of open)
      if (f < best) {
        best = f
        current = id
      }
    if (h(current) === 0) {
      const path = attack ? [tile] : []
      let p: number | undefined = current
      while (p !== undefined) {
        path.push(p)
        p = prev.get(p)
      }
      return path.reverse()
    }
    open.delete(current)
    for (const id of tiles[current].neighbors) {
      if (blocked.has(id)) continue
      const g = cost.get(current)! + terrain(u, tiles[id])
      if (g >= (cost.get(id) ?? Infinity)) continue
      prev.set(id, current)
      cost.set(id, g)
      open.set(id, g + h(id))
    }
  }
  return []
}

// A bounded flood fill uses the same costs as A*. An attack always consumes
// the unit's remaining actions, so the firing position needs one point left.
export function reachable(s: State, u: Unit): number[] {
  if (u.moves <= 0) return []
  const blocked = obstacles(s, u),
    moves = new Map([[u.tile, u.moves]])
  const queue = [u.tile]
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i]
    for (const j of s.map.tiles[id].neighbors) {
      if (blocked.has(j)) continue
      const left = moves.get(id)! - terrain(u, s.map.tiles[j])
      if (left <= (moves.get(j) ?? -1)) continue
      moves.set(j, left)
      queue.push(j)
    }
  }
  const targets = [...moves.keys()].filter((id) => id !== u.tile)
  for (const id of blocked) {
    const target = occupant(s, id)
    if (!target || !atWar(s, u.owner, target.owner)) continue
    const range = 'pop' in target && target.hp === 1 ? 1 : troops[u.kind].range
    for (const [p, m] of moves)
      if (m > 0 && dist(s, p, id) <= range) {
        targets.push(id)
        break
      }
  }
  return targets
}

export function attackPower(s: State, n: Side, k: Troop): number {
  return troops[k].attack + (hasTech(s, n, 'bronze') ? 4 : 0) + (hasTech(s, n, 'iron') ? 6 : 0)
}
export function defensePower(s: State, n: Side, k: Troop): number {
  return troops[k].defense + (hasTech(s, n, 'iron') ? 4 : 0)
}

export function fortify(s: State, u: Unit): Result {
  if (!s.units.includes(u) || u.owner !== s.player)
    return fail('Yalnız kendi birliklerinize emir verebilirsiniz.')
  if (
    s.culturalWinner ||
    crisisOutcome(s) ||
    (s.scenario === 'classic' &&
      (s.cities.every((c) => c.owner === s.player) || !s.cities.some((c) => c.owner === s.player)))
  )
    return fail('Sefer sona erdi.')
  if (u.fortified || u.moves !== troops[u.kind].moves)
    return fail('Yalnız tüm hareket hakkı duran birlikler mevzilenebilir.')
  u.moves = 0
  u.fortified = true
  const msg = troops[u.kind].name + ' mevzilendi. Bu tur +8 savunma, tur sonunda +8 can.'
  log(s, msg)
  return { ok: true, msg }
}

const counters: Partial<Record<Troop, Troop>> = { spear: 'chariot', chariot: 'archer', archer: 'spear' }
function damage(s: State, u: Unit, v: Unit, modifiers?: string[]) {
  const t = s.map.tiles[v.tile]
  const bonus = (counters[u.kind] === v.kind ? 18 : 0) + (v.kind === 'ram' ? 10 : 0)
  const cover = t.biome === 'mountain' ? 9 : t.biome === 'marsh' ? 4 : 0
  const garrison = s.cities.some((c) => c.tile === v.tile) ? 7 : 0
  const power = attackPower(s, u.owner, u.kind)
  const defense = defensePower(s, v.owner, v.kind) + (v.fortified ? 8 : 0)
  if (modifiers) {
    if (power > troops[u.kind].attack) modifiers.push('Silahlar +' + (power - troops[u.kind].attack))
    if (bonus) modifiers.push(bonus === 18 ? 'Tür üstünlüğü +18' : 'Koçbaşına karşı +10')
    if (cover) modifiers.push(cover === 9 ? 'Dağ −9' : 'Bataklık −4')
    if (garrison) modifiers.push('Garnizon −7')
    if (v.fortified) modifiers.push('Mevzi −4')
  }
  return Math.max(8, Math.round((power + bonus) * (0.75 + u.hp / 400) - defense * 0.5 - cover - garrison))
}

// Compute the exchange at the actual firing position. The event retains the
// original flags and HP even when the city changes hands or a unit disappears.
function exchange(s: State, u: Unit, v: City | Unit): BattleEvent {
  const melee = dist(s, u.tile, v.tile) === 1
  const event: BattleEvent = {
    from: u.tile,
    to: v.tile,
    kind: u.kind,
    attacker: u.owner,
    defender: v.owner,
    target: 'kind' in v ? v.kind : 'city',
    attackerHP: u.hp,
    defenderHP: v.hp,
    hit: 0,
    reply: 0,
    outcome: 'hit',
    modifiers: [],
  }
  const notes = event.modifiers
  if (!melee) notes.push('Menzil 2 · Karşılık yok')
  if ('kind' in v) {
    event.hit = Math.min(v.hp, damage(s, u, v, notes))
    if (event.hit === v.hp) event.outcome = 'rout'
    else if (melee) event.reply = Math.min(u.hp, Math.round(damage(s, v, u) * 0.45))
  } else {
    const ram = u.kind === 'ram'
    const wall = v.buildings.includes('wall')
    const barracks = v.district === 'barracks'
    const base = ram ? 66 : u.kind === 'archer' ? 19 : Math.round(troops[u.kind].attack * 0.78)
    const siege = hasTech(s, u.owner, 'siege') ? 12 : 0
    const strike = Math.round((base + siege) * (wall ? (ram ? 0.82 : 0.57) : 1))
    if (siege) notes.push('Kuşatma +12')
    if (wall) notes.push(ram ? 'Sur −%18' : 'Sur −%43')
    if (barracks) notes.push('İç kale −6')
    event.hit = Math.min(v.hp - (melee ? 0 : 1), Math.max(1, strike - (barracks ? 6 : 0)))
    if (event.hit === v.hp) event.outcome = u.owner === 'raider' ? 'plunder' : 'capture'
    else if (melee) event.reply = Math.min(u.hp, ram ? 7 : wall ? 16 : 11)
    else if (event.hit === v.hp - 1) notes.push('Son darbe için yaklaşın')
  }
  return event
}
function remove(s: State, u: Unit) {
  const i = s.units.indexOf(u)
  if (i >= 0) s.units.splice(i, 1)
}
function settleBorders(s: State) {
  for (const n of nations) {
    if (cities(s, n).length) continue
    s.units = s.units.filter((u) => u.owner !== n)
    s.treaties = s.treaties.filter((t) => t.a !== n && t.b !== n)
    s.truces = s.truces.filter((t) => t.a !== n && t.b !== n)
    for (const other of nations) delete s.relations[key(n, other)]
  }
  s.routes = s.routes.filter((r) => {
    const from = cities(s, r.a)[0],
      to = cities(s, r.b)[0]
    if (!from || !to) return false
    r.from = from.id
    r.to = to.id
    return true
  })
}
function attack(s: State, u: Unit, v: City | Unit, battle: BattleEvent): Result {
  const { hit, reply, outcome } = battle
  let msg =
    name(u.owner) +
    ' • ' +
    troops[u.kind].name +
    ' → ' +
    ('kind' in v || name(v.owner) !== v.name ? name(v.owner) + ' ' : '') +
    ('kind' in v ? troops[v.kind].name : v.name) +
    ' −' +
    hit
  v.hp -= hit
  if ('kind' in v && outcome === 'rout') {
    remove(s, v)
    msg += ' • Birlik dağıldı.'
  } else if ('pop' in v && outcome === 'plunder') {
    const stock = s.stocks[v.owner]
    stock.silver = Math.max(0, stock.silver - 15)
    stock.barley = Math.max(0, stock.barley - 20)
    v.pop = Math.max(1, v.pop - 1)
    v.hp = 55
    msg = 'İstilacılar ' + v.name + ' kentini yağmalayıp çekildi.'
    remove(s, u)
  } else if ('pop' in v && outcome === 'capture' && u.owner !== 'raider') {
    v.owner = u.owner
    v.hp = 50
    v.loyalty = 65
    u.tile = v.tile
    msg = name(u.owner) + ' ordusu ' + v.name + ' kentini fethetti.'
    settleBorders(s)
  } else if (reply) {
    u.hp -= reply
    msg += ' • Karşılık −' + reply
    if (!u.hp) {
      remove(s, u)
      msg += ' • Saldıran birlik dağıldı.'
    }
  }
  if (
    outcome === 'capture' ||
    outcome === 'plunder' ||
    battle.attacker === s.player ||
    battle.defender === s.player
  )
    log(s, msg)
  return { ok: true, msg, battle, sfx: dist(s, battle.from, battle.to) > 1 ? 'arrow' : 'battle' }
}

interface Order {
  move: Unit
  crossed: boolean
  strike?: { target: Unit | City; battle: BattleEvent }
}

// March on a temporary piece. Only execute() is allowed to commit an order.
function plan(s: State, u: Unit, tile: number): Order | Result {
  if (!s.units.includes(u)) return fail('Bu birlik artık sahada değil.')
  if (!u.moves) return fail('Hareket hakkı bitti. Sonraki turu bekleyin.')
  if (!s.map.tiles[tile] || s.map.tiles[tile].biome === 'sea') return fail('Birlikler açık denize giremez.')
  if (u.tile === tile) return fail('Bir hedef hücre seçin.')
  const v = occupant(s, tile)
  if (v && u.owner !== v.owner && !atWar(s, u.owner, v.owner))
    return fail('Diplomasi menüsünden önce savaş ilan edin.')
  if (v && u.owner === v.owner && 'kind' in v) return fail('Hücrede zaten bir birlik var.')
  const path = pathfind(s, u, tile)
  if (!path.length) return fail('Hedefe açık kara yolu yok.')
  const move = { ...u }
  const order: Order = { move, crossed: false }
  for (const id of path.slice(1)) {
    if (!move.moves) break
    if (v && v.owner !== u.owner && id === tile) {
      order.strike = { target: v, battle: exchange(s, move, v) }
      move.moves = 0
      return order
    }
    const t = s.map.tiles[id],
      cost = terrain(u, t)
    if (cost > move.moves) break
    move.moves -= cost
    move.tile = id
    if (t.river && t.y < 0.04) order.crossed = true
  }
  if (u.tile === move.tile) return fail('Araziyi geçmek için hareket puanı yetersiz.')
  return order
}

export function forecast(s: State, u: Unit, tile: number): BattleEvent | null {
  if (u.owner !== s.player || !occupant(s, tile)) return null
  const order = plan(s, u, tile)
  return 'move' in order ? (order.strike?.battle ?? null) : null
}

function execute(s: State, u: Unit, tile: number): Result {
  const order = plan(s, u, tile)
  if (!('move' in order)) return order
  u.tile = order.move.tile
  u.moves = order.move.moves
  if (order.strike) return attack(s, u, order.strike.target, order.strike.battle)
  return {
    ok: true,
    msg: u.tile === tile ? 'Birlik hedefe ulaştı.' : 'Birlik ilerledi. Sonraki tur yeniden emir verin.',
    sfx: order.crossed ? 'splash' : u.kind === 'chariot' || u.kind === 'ram' ? 'wheel' : 'step',
  }
}
export function command(s: State, u: Unit, tile: number): Result {
  if (u.owner !== s.player) return fail('Yalnız kendi birliklerinizi yönetebilirsiniz.')
  return execute(s, u, tile)
}

function council(s: State, n: Nation, index: number) {
  const towns = cities(s, n)
  if (!towns.length) return
  const enemies = nations.filter((b) => relation(s, n, b) === 'war')
  const nearRaid = raidThreat(s, towns)
  const policy = s.strategy === 'rulers' ? policies[n] : null
  const besieged = nearRaid || enemies.length > 0
  const army = s.units.filter((u) => u.owner === n)
  const closestThreat = (c: City) =>
    Math.min(
      ...s.cities.filter((v) => enemies.includes(v.owner)).map((v) => dist(s, v.tile, c.tile)),
      ...s.units.filter((u) => atWar(s, n, u.owner)).map((u) => dist(s, u.tile, c.tile)),
    )
  towns.sort((a, b) => closestThreat(a) - closestThreat(b))
  if (
    army.length < (besieged ? Math.min(5, towns.length + 2) : 2) &&
    (besieged ? s.turn % 2 === 0 : s.turn % 4 === 0)
  ) {
    const kinds: Troop[] = ['spear', 'archer', 'chariot', 'ram']
    const k = policy
      ? muster(n, army, enemies.length > 0, nearRaid)
      : besieged && army.length >= 2 && !army.some((u) => u.kind === 'ram')
        ? 'ram'
        : kinds[(army.length + index) % 4]
    for (const c of towns) if (recruit(s, c, k).ok || (k !== 'spear' && recruit(s, c, 'spear').ok)) break
  }
  for (const c of towns) {
    if (c.buildings.includes('canal') && (c.irrigating ? c.salt > 35 : c.salt <= 8)) toggleCanal(s, c)
  }
  if ((s.turn + index) % 3 !== 0) return
  const starving = income(s, n).barley < 0
  if (policy) {
    // Meet immediate needs before investing in long-term goals. A city
    // losing loyalty can benefit from a temple even if the border is quiet.
    if (starving) {
      for (const c of towns) if (build(s, c, 'granary').ok || build(s, c, 'canal').ok) return
    }
    if (besieged && closestThreat(towns[0]) <= 4 && build(s, towns[0], 'wall').ok) return
    for (const c of towns)
      if (c.loyalty < 85 && (build(s, c, 'archive').ok || build(s, c, 'temple').ok)) return
    // Distribute the first investment across both core cities.
    const [first, ...rest] = policy.projects
    for (const c of towns.slice(0, 2)) if (build(s, c, first).ok) return
    for (const project of rest) if (build(s, towns[0], project).ok) return
  }
  const goal = s.schools[n].goal
  if (!starving && (hasTech(s, n, 'epic') || (goal && branches[2].includes(goal)))) {
    // Spread archives before spending the entire budget in the capital.
    const archives = towns.filter((c) => c.buildings.includes('archive')).length
    const site = archives < 2 ? towns.find((c) => !c.buildings.includes('archive')) : undefined
    if (site && build(s, site, 'archive').ok) return
    const temple = towns.find((c) => !c.buildings.includes('temple'))
    if (temple && build(s, temple, 'temple').ok) return
  }
  for (const c of towns) {
    const plan: Building[] = []
    if (c.loyalty < 85) plan.push('temple', 'archive', 'ziggurat')
    if (besieged) plan.push('wall')
    if (starving) plan.push('granary', 'canal')
    plan.push('granary', 'market', 'temple', 'foundry', 'archive', 'canal', 'wall', 'ziggurat')
    for (const b of plan) if (!c.buildings.includes(b) && build(s, c, b).ok) return
  }
}

function foreignPolicy(s: State) {
  const rulers = s.strategy === 'rulers'
  const active = nations.filter((n) => cities(s, n).length > 0)
  const rivals = active.filter((n) => n !== s.player)
  const isolated = (a: Nation) => active.every((b) => relation(s, a, b) !== 'war')
  const vulnerable = (a: Nation, b: Nation) =>
    a !== b && isolated(b) && relation(s, a, b) === 'peace' && !warBlock(s, a, b)
  const separation = (a: Nation, b: Nation) =>
    Math.min(...cities(s, a).flatMap((c) => cities(s, b).map((d) => dist(s, c.tile, d.tile))))
  if (s.turn % 8 === 3) {
    const pairs = rivals
      .flatMap((n, i) => rivals.slice(i + 1).map((m) => ({ n, m, d: separation(n, m) })))
      .filter(({ n, m }) => relation(s, n, m) === 'peace')
    if (rulers) {
      const ranked = pairs
        .map(({ n, m, d }) => ({ n, m, score: tradeScore(s, n, m, d) }))
        .sort((a, b) => b.score - a.score)
      for (const { n, m, score } of ranked)
        if (Number.isFinite(score) && trade(s, n, m, policies[n].export, policies[m].export).ok) break
    } else {
      const partner = pairs.sort((a, b) => b.d - a.d)[0]
      if (partner) trade(s, partner.n, partner.m, 'wood', 'copper')
    }
  }
  // Independent rulers can formalize an existing trade partnership.
  // Never bind the player to a new treaty without their decision.
  if (s.turn % 8 === 0) {
    const free = (n: Nation) =>
      rivals.includes(n) && isolated(n) && !s.treaties.some((t) => t.a === n || t.b === n)
    const partners = s.routes.find(
      (r) => r.active && free(r.a) && free(r.b) && !offer(s, r.a, r.b, 'alliance').disabled,
    )
    if (partners) {
      const { a, b } = partners
      if (rulers && (a === 'elam' || b === 'elam') && sign(s, 'elam', a === 'elam' ? b : a, 'marriage').ok)
        return
      sign(s, a, b, 'alliance')
    }
  }
  if (rulers) {
    // At most one new front per review. The player is only considered
    // after twelve turns and can secure a border by opening a Karum.
    const playerReview = s.turn % 12 === 0
    if (!playerReview && s.turn % 8 !== 4) return
    const targets = playerReview ? active : rivals
    const fronts = rivals
      .filter(isolated)
      .flatMap((n) =>
        targets
          .filter((m) => vulnerable(n, m))
          .map((m) => ({ n, m, score: campaignScore(s, n, m, separation(n, m)) })),
      )
    const best = fronts.sort((a, b) => b.score - a.score)[0]
    if (best && best.score >= 0) diplomacy(s, best.n, best.m, 'war')
    return
  }
  if (s.turn % 8 === 4) {
    const fronts = rivals
      .filter(isolated)
      .flatMap((n) => rivals.filter((m) => vulnerable(n, m)).map((m) => ({ n, m, d: separation(n, m) })))
    const boundary = fronts.sort((a, b) => a.d - b.d)[0]
    if (boundary && boundary.d <= 9) diplomacy(s, boundary.n, boundary.m, 'war')
  }
  if (s.turn % 12 === 0 && active.includes(s.player) && isolated(s.player)) {
    const attacker = rivals
      .filter((n) => vulnerable(s.player, n))
      .sort((a, b) => separation(a, s.player) - separation(b, s.player))[0]
    if (attacker && separation(attacker, s.player) <= 9) diplomacy(s, attacker, s.player, 'war')
  }
}

// Prefer local threats to marching through another army. Siege engines seek
// cities. The same order resolution and movement budget applies to every side.
function march(s: State, u: Unit, onBattle?: (event: BattleEvent) => void) {
  const raid = u.owner === 'raider'
  const ruler = s.strategy === 'rulers' && u.owner !== 'raider' ? u.owner : null
  const towns = ruler ? cities(s, ruler) : []
  const targets: (City | Unit)[] = [...s.cities, ...s.units].filter(
    (v) =>
      atWar(s, u.owner, v.owner) &&
      (raid ||
        v.owner !== 'raider' ||
        dist(s, u.tile, v.tile) <= 6 ||
        (s.scenario === 'collapse' && towns.some((c) => dist(s, c.tile, v.tile) <= 7))),
  )
  const priority = (v: City | Unit) => {
    const d = dist(s, u.tile, v.tile)
    const bonus = ruler ? objectiveBonus(s, ruler, u, v, counters[u.kind], towns) : 0
    return (
      d +
      v.hp / 200 -
      ('kind' in v ? (u.kind === 'ram' ? 0 : d <= 3 ? 2 : -2) : u.kind === 'ram' ? 2 : 0) -
      bonus
    )
  }
  targets.sort((a, b) => priority(a) - priority(b))
  for (const t of targets) {
    const result = execute(s, u, t.tile)
    if (!result.ok) continue
    if (result.battle?.defender === s.player) onBattle?.(result.battle)
    return
  }
}

function invade(s: State) {
  if (!s.raidPeriod || s.turn % s.raidPeriod !== 0) return
  const guti = s.turn % (2 * s.raidPeriod) === 0
  const edge = s.map.tiles.filter(
    (t) => (guti ? t.q === COLS - 1 : t.r === ROWS - 1) && dry(t) && !occupant(s, t.id),
  )
  const drift = ((Math.floor(s.turn / (2 * s.raidPeriod)) % 3) - 1) * 2
  const offset = (t: Tile) => Math.abs((guti ? t.r - 13 : t.q - 17) - drift)
  edge.sort((a, b) => offset(a) - offset(b))
  const count = s.turn >= 24 ? 3 : 2
  for (const [i, t] of edge.slice(0, count).entries()) {
    spawn(s, 'raider', i === 0 ? 'spear' : i === 1 ? 'archer' : 'chariot', t.id)
  }
  if (edge.length)
    log(
      s,
      guti
        ? 'Gutiler doğudan, Zagros eteklerinden saldırıyor.'
        : 'Amurrular güneybatı çölünden akına başladı.',
    )
}

export function weatherAt(turn: number): Weather {
  return turn % 9 === 0 ? 'sand' : turn % 7 === 0 ? 'rain' : 'clear'
}

export function endTurn(s: State, onBattle?: (event: BattleEvent) => void): void {
  if (s.culturalWinner || crisisOutcome(s)) return
  economy(s)
  settleBorders(s)
  foreignPolicy(s)
  nations.forEach((n, i) => {
    if (n !== s.player) council(s, n, i)
  })
  for (const u of [...s.units]) {
    if (u.owner !== s.player && s.units.includes(u)) march(s, u, onBattle)
  }
  for (const c of s.cities) {
    if (!s.units.some((u) => atWar(s, c.owner, u.owner) && dist(s, c.tile, u.tile) <= 2))
      c.hp = Math.min(100, c.hp + 6)
  }
  for (const u of s.units) {
    if (u.fortified) {
      u.hp = Math.min(100, u.hp + 8)
      delete u.fortified
    } else if (
      u.moves === troops[u.kind].moves &&
      s.cities.some((c) => c.owner === u.owner && dist(s, c.tile, u.tile) <= 2)
    )
      u.hp = Math.min(100, u.hp + 12)
    u.moves = troops[u.kind].moves
  }
  s.turn++
  advance(s)
  s.truces = s.truces.filter((t) => t.until > s.turn)
  if (s.scenario === 'collapse') crisisTurn(s, spawn)
  else invade(s)
  s.weather = weatherAt(s.turn)
  if (s.weather !== 'clear')
    log(
      s,
      s.weather === 'rain'
        ? 'Yağmur tarlaları tuzdan arındırıyor.'
        : hasTech(s, s.player, 'calendar')
          ? 'Kum fırtınası başladı. Hasat takvimi sayesinde arpa kaybı önlendi.'
          : 'Kum fırtınası bu tur hasadı düşürecek.',
    )
  if (s.culturalWinner || crisisOutcome(s)) s.pending = null
  else schedule(s)
}
