import { test } from 'node:test'
import assert from 'node:assert/strict'
import { newGame } from '../src/engine'
import { command, diplomacy, endTurn, forecast, fortify, troops } from '../src/simulation'
import type { BattleEvent, Side, State, Troop, Unit } from '../src/types'
import { tileId } from '../src/types/hex'
import { makeMap } from '../src/world/geography'

const map = makeMap()
const play = () => newGame(map, 'babylon')

function place(s: State, owner: Side, kind: Troop, q: number, r: number): Unit {
  const u = { id: 'u' + s.serial++, owner, kind, tile: tileId(q, r), hp: 100, moves: troops[kind].moves }
  s.units.push(u)
  return u
}

// Every preview must agree with the real command without spending moves,
// reserving a target, appending a log or changing a saved campaign.
function strike(s: State, u: Unit, target: number) {
  const before = structuredClone(s)
  const event = forecast(s, u, target)
  assert.ok(event)
  assert.deepEqual(s, before)
  const result = command(s, u, target)
  assert.ok(result.ok)
  assert.deepEqual(result.battle, event)
  assert.equal(u.moves, 0)
  return event
}

test('Menzile yürüyen birlik için önizleme gerçek saldırı hücresini ve karşılığı gösterir', () => {
  const s = play()
  const u = place(s, 'babylon', 'spear', 15, 12)
  const v = place(s, 'elam', 'chariot', 17, 12)
  assert.equal(forecast(s, u, v.tile), null)
  assert.ok(diplomacy(s, 'babylon', 'elam', 'war').ok)
  const e = strike(s, u, v.tile)
  assert.equal(e.from, tileId(16, 12))
  assert.equal(e.from, u.tile)
  assert.equal(e.to, v.tile)
  assert.equal(e.hit, 47)
  assert.equal(e.reply, 17)
  assert.equal(e.attackerHP - e.reply, u.hp)
  assert.equal(e.defenderHP - e.hit, v.hp)
  assert.match(e.modifiers.join(' '), /\+18/)
})

test('Yürüyüşün tükettiği son hareket puanıyla saldırı yapılmaz', () => {
  const s = play()
  const u = place(s, 'babylon', 'spear', 15, 12)
  const v = place(s, 'raider', 'spear', 17, 12)
  u.moves = 1
  assert.equal(forecast(s, u, v.tile), null)
  assert.equal(forecast(s, u, tileId(16, 12)), null)
  const order = command(s, u, v.tile)
  assert.ok(order.ok)
  assert.equal(order.battle, undefined)
  assert.equal(v.hp, 100)
  assert.equal(u.tile, tileId(16, 12))
  assert.equal(forecast(s, u, v.tile), null)
})

test('Okçular uzaktan karşılık almaz ve dağdaki birlik siperden yararlanır', () => {
  const s = play()
  const u = place(s, 'babylon', 'archer', 22, 12)
  const v = place(s, 'raider', 'spear', 24, 12)
  const e = strike(s, u, v.tile)
  assert.equal(e.from, tileId(22, 12))
  assert.equal(e.hit, 32)
  assert.equal(e.reply, 0)
  assert.match(e.modifiers.join(' '), /Dağ −9/)
})

test('Yok edilen garnizon karşılık veremez ve fazla hasar toplam canı aşmaz', () => {
  const s = play()
  const u = place(s, 'babylon', 'spear', 23, 14)
  const v = place(s, 'elam', 'spear', 24, 14)
  diplomacy(s, 'babylon', 'elam', 'war')
  v.hp = 5
  const e = strike(s, u, v.tile)
  assert.equal(e.hit, 5)
  assert.equal(e.outcome, 'rout')
  assert.equal(e.reply, 0)
  assert.match(e.modifiers.join(' '), /Garnizon −7/)
  assert.ok(!s.units.includes(v))
  assert.equal(s.cities[4].hp, 100)
})

test('İç kale hasarı sur hesabından sonra azaltır ve karşılık saldırganın canıyla sınırlıdır', () => {
  const s = play()
  const u = place(s, 'babylon', 'ram', 23, 14)
  const city = s.cities[4]
  city.buildings.push('wall')
  city.district = 'barracks'
  u.hp = 4
  s.schools.babylon.known = ['bronze', 'siege']
  diplomacy(s, 'babylon', 'elam', 'war')
  const e = strike(s, u, city.tile)
  assert.equal(e.hit, Math.round((66 + 12) * 0.82) - 6)
  assert.equal(e.reply, 4)
  assert.equal(city.hp, 100 - e.hit)
  assert.match(e.modifiers.join(' '), /İç kale −6/)
  assert.ok(!s.units.includes(u))
})

test('Şehir oklarla bir puana kadar yıpratılır ve bitişik saldırıyla fethedilir', () => {
  const s = play()
  const u = place(s, 'babylon', 'archer', 22, 14)
  const city = s.cities[4]
  city.hp = 4
  diplomacy(s, 'babylon', 'elam', 'war')
  const ranged = strike(s, u, city.tile)
  assert.equal(ranged.hit, 3)
  assert.equal(ranged.reply, 0)
  assert.equal(city.hp, 1)
  assert.equal(city.owner, 'elam')
  const melee = place(s, 'babylon', 'spear', 23, 14)
  const e = strike(s, melee, city.tile)
  assert.equal(e.outcome, 'capture')
  assert.equal(e.defender, 'elam')
  assert.equal(e.hit, 1)
  assert.equal(e.reply, 0)
  assert.equal(e.from, tileId(23, 14))
  assert.equal(melee.tile, city.tile)
  assert.equal(city.owner, 'babylon')
  assert.equal(city.hp, 50)
})

test('Mevzi bir tur sürer, düşman emrini bildirir ve iyileşme saldırıdan sonra gerçekleşir', () => {
  const s = play()
  const u = place(s, 'babylon', 'spear', 16, 12)
  const v = place(s, 'raider', 'spear', 15, 12)
  u.hp = 70
  assert.equal(fortify(s, v).ok, false)
  u.moves--
  assert.equal(fortify(s, u).ok, false)
  u.moves++
  assert.ok(fortify(s, u).ok)
  assert.equal(u.moves, 0)
  assert.equal(fortify(s, u).ok, false)
  assert.equal(command(s, u, v.tile).ok, false)
  const events: BattleEvent[] = []
  endTurn(s, (e) => events.push(e))
  assert.equal(events.length, 1)
  const e = events[0]
  assert.equal(e.attacker, 'raider')
  assert.equal(e.defender, 'babylon')
  assert.equal(e.hit, 24)
  assert.match(e.modifiers.join(' '), /Mevzi −4/)
  assert.equal(u.hp, 70 - e.hit + 8)
  assert.equal(u.moves, troops.spear.moves)
  assert.equal(u.fortified, undefined)
})

test('İstilacı yalnız kendi akınını tamamlar, oyuncuya ait olmayan çarpışma bildirilmez', () => {
  const s = play()
  const city = s.cities[0]
  city.hp = 1
  const raider = place(s, 'raider', 'spear', 20, 13)
  place(s, 'raider', 'spear', 23, 14)
  const events: BattleEvent[] = []
  endTurn(s, (e) => events.push(e))
  assert.equal(events.length, 1)
  assert.equal(events[0].outcome, 'plunder')
  assert.equal(events[0].defender, 'babylon')
  assert.equal(events[0].hit, 1)
  assert.ok(!s.units.includes(raider))
  assert.equal(city.owner, 'babylon')
  assert.ok(s.cities[4].hp < 100)
})
