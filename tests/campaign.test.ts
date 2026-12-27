import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Nation, State } from '../src/types'
import { distance, relation } from '../src/types/hex'
import { makeMap } from '../src/world/geography'
import { build, economy, income, newGame, production, profiles, toggleCanal, trade } from '../src/engine'
import { command, deploy, diplomacy, endTurn, pathfind, recruit, troops } from '../src/simulation'

const map = makeMap()
const play = (nation: Nation = 'babylon') => {
  const s = newGame(map, nation)
  deploy(s)
  return s
}
function invariants(s: State) {
  assert.equal(new Set(s.units.map((u) => u.tile)).size, s.units.length)
  for (const u of s.units) {
    assert.ok(u.hp > 0 && u.hp <= 100 && u.moves >= 0 && u.moves <= troops[u.kind].moves)
    assert.notEqual(map.tiles[u.tile].biome, 'sea')
    const town = s.cities.find((c) => c.tile === u.tile)
    if (town) assert.equal(town.owner, u.owner)
  }
  for (const c of s.cities) {
    assert.ok(c.loyalty >= 0 && c.loyalty <= 100 && c.salt >= 0 && c.salt <= 100)
    assert.ok(c.hp > 0 && c.hp <= 100 && c.pop > 0)
  }
  for (const r of s.routes) {
    assert.equal(relation(s, r.a, r.b), 'trade')
    assert.equal(s.cities.find((c) => c.id === r.from)?.owner, r.a)
    assert.equal(s.cities.find((c) => c.id === r.to)?.owner, r.b)
  }
  for (const stock of Object.values(s.stocks))
    for (const amount of Object.values(stock)) {
      assert.ok(Number.isInteger(amount) && amount >= 0)
    }
}
test('704 hücre, simetrik komşuluk ve karadaki şehirler', () => {
  assert.equal(map.tiles.length, 32 * 22)
  for (const tile of map.tiles) {
    assert.ok(Number.isFinite(tile.y))
    for (const id of tile.neighbors) {
      assert.equal(distance(tile, map.tiles[id]), 1)
      assert.ok(map.tiles[id].neighbors.includes(tile.id))
    }
  }
  for (const c of play().cities) assert.notEqual(map.tiles[c.tile].biome, 'sea')
})
test('Kanalın verimi, maliyeti, tuz birikimi ve dinlendirme', () => {
  const s = play(),
    c = s.cities[0]
  const before = production(s, c).barley
  assert.ok(build(s, c, 'canal').ok)
  assert.ok(production(s, c).barley > before)
  assert.equal(s.stocks.babylon.clay, 72)
  assert.ok(!build(s, c, 'canal').ok)
  assert.equal(s.stocks.babylon.clay, 72)
  const salty = c.salt
  economy(s)
  assert.equal(c.salt, salty + 6)
  toggleCanal(s, c)
  economy(s)
  assert.equal(c.salt, salty - 2)
})
test('Karum iki yönde işler, savaş antlaşmayı bozar', () => {
  const s = play()
  const net = income(s, 'babylon'),
    back = income(s, 'assyria')
  assert.ok(trade(s, 'babylon', 'assyria', 'clay', 'tin').ok)
  assert.equal(income(s, 'babylon').silver, net.silver + 2)
  assert.equal(income(s, 'babylon').clay, net.clay - 3)
  assert.equal(income(s, 'assyria').tin, back.tin - 3)
  economy(s)
  assert.equal(s.stocks.babylon.tin, 18 + net.tin + 3)
  assert.ok(diplomacy(s, 'assyria', 'babylon', 'war').ok)
  assert.equal(s.routes.length, 0)
  assert.equal(relation(s, 'babylon', 'assyria'), 'war')
  assert.ok(!trade(s, 'babylon', 'assyria', 'barley', 'wood').ok)
})
test('Sınır kenti kültür baskısı altında el değiştirir', () => {
  const s = play(),
    capital = s.cities[0],
    target = s.cities[4]
  assert.ok(build(s, capital, 'archive').ok)
  assert.ok(build(s, capital, 'temple').ok)
  for (let i = 0; i < 25 && target.owner === 'elam'; i++) economy(s)
  assert.equal(target.owner, 'babylon')
})
test('A* ve karşı saldırı, savaş arabası Susa’ya saldırır', () => {
  const s = play(),
    target = s.cities[4]
  assert.ok(recruit(s, s.cities[0], 'chariot').ok)
  const u = s.units.at(-1)!
  assert.ok(!command(s, u, target.tile).ok)
  diplomacy(s, 'babylon', 'elam', 'war')
  const route = pathfind(s, u, target.tile)
  assert.equal(route[0], u.tile)
  assert.equal(route.at(-1), target.tile)
  assert.ok(command(s, u, target.tile).ok)
  assert.equal(target.hp, 64)
  assert.equal(u.hp, 89)
  assert.equal(u.moves, 0)
})
test('Eski seferde birleşik ordu Susa’yı fetheder', () => {
  const s = play(),
    town = s.cities[4]
  s.strategy = 'legacy'
  for (const k of ['ram', 'chariot', 'archer'] as const) assert.ok(recruit(s, s.cities[0], k).ok)
  diplomacy(s, 'babylon', 'elam', 'war')
  for (let i = 0; i < 8 && town.owner === 'elam'; i++) {
    for (const u of s.units.filter((u) => u.owner === s.player)) {
      if (town.owner === s.player) break
      command(s, u, town.tile)
    }
    invariants(s)
    if (town.owner !== s.player) endTurn(s)
  }
  assert.equal(town.owner, 'babylon')
})
for (const n of Object.keys(profiles) as Nation[]) {
  test(profiles[n].name + ' · 48 tur, istila ve durum denetimi', () => {
    const s = play(n)
    s.cultureVictory = false
    for (let i = 1; i <= 48; i++) {
      endTurn(s)
      assert.equal(s.turn, i + 1)
      invariants(s)
      if (s.turn === 6) assert.match(s.log[0].text, /Amurrular/)
      if (s.turn === 12) assert.match(s.log[0].text, /Gutiler/)
      if (s.turn <= 12) assert.ok(s.cities.some((c) => c.owner === n))
    }
  })
}
