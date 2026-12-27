import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Nation } from '../src/types'
import { newGame, build, trade } from '../src/engine'
import { research } from '../src/engine/knowledge'
import { decide } from '../src/engine/decisions'
import { makeMap } from '../src/world/geography'
import { command, deploy, diplomacy, doctrines, endTurn, recruit } from '../src/simulation'
import { campaignScore, muster, objectiveBonus } from '../src/simulation/strategy'

const map = makeMap()
function campaign(n: Nation = 'babylon') {
  const s = newGame(map, n)
  deploy(s)
  return s
}
test('Hükümdarlar farklı ürünlere yatırım yapar, Elam bakır ticareti kurar', () => {
  const s = campaign()
  for (let i = 0; i < 4; i++) endTurn(s)
  for (const [n, b] of Object.entries({
    assyria: 'foundry',
    hatti: 'wall',
    egypt: 'canal',
    elam: 'market',
  })) {
    assert.ok(s.cities.some((c) => c.owner === n && c.buildings.some((k) => k === b)))
  }
  assert.ok(
    s.routes.some((r) => (r.a === 'elam' && r.give === 'copper') || (r.b === 'elam' && r.get === 'copper')),
  )
  const b = campaign('elam')
  for (let i = 0; i < 4; i++) endTurn(b)
  assert.ok(b.cities[0].buildings.includes('archive'))
  assert.equal(new Set(Object.values(doctrines).map((p) => p.title)).size, 5)
})
test('Açlık veya kıyıya çıkan düşman birliği varken devlet yeni cephe açmaz', () => {
  const s = campaign()
  assert.ok(campaignScore(s, 'assyria', 'babylon', 6) > campaignScore(s, 'egypt', 'babylon', 6))
  s.stocks.assyria.barley = 2
  assert.equal(campaignScore(s, 'assyria', 'babylon', 6), -Infinity)
  s.stocks.assyria.barley = 100
  s.units.push({
    ...s.units[0],
    id: 'u234',
    tile: map.tiles[s.cities[1].tile].neighbors[1],
    owner: 'raider',
  })
  assert.equal(campaignScore(s, 'assyria', 'babylon', 6), -Infinity)
})
test('Kuşatma, karşı birlik ve akın tehdidi ordu bileşimi ile hedef önceliğine yansır', () => {
  const s = campaign()
  const mounted = { ...s.units[0], kind: 'chariot' as const }
  const archers = { ...s.units[1], kind: 'archer' as const }
  assert.equal(muster('assyria', [s.units[0], mounted], true, false), 'ram')
  assert.equal(muster('egypt', [s.units[0], mounted], true, true), 'archer')
  assert.ok(
    objectiveBonus(s, 'hatti', mounted, archers, 'archer', []) >
      objectiveBonus(s, 'egypt', mounted, archers, 'archer', []),
  )
  const raiders = { ...archers, owner: 'raider' as const }
  s.scenario = 'collapse'
  assert.ok(
    objectiveBonus(s, 'hatti', mounted, raiders, undefined, []) >
      objectiveBonus(s, 'hatti', mounted, archers, 'archer', []),
  )
})
test('Yeni rakiplere karşı destekli kuşatma ordusu Susa’yı fetheder', () => {
  const s = campaign()
  for (const k of ['ram', 'chariot', 'archer', 'spear'] as const) assert.ok(recruit(s, s.cities[0], k).ok)
  const town = s.cities[4]
  assert.ok(diplomacy(s, 'babylon', 'elam', 'war').ok)
  for (let i = 0; i < 8 && town.owner === 'elam'; i++) {
    for (const u of s.units.filter((u) => u.owner === s.player)) {
      if (town.owner === s.player) break
      command(s, u, town.tile)
    }
    if (town.owner !== s.player) endTurn(s)
    if (s.pending) decide(s, 2)
  }
  assert.equal(town.owner, s.player)
})
test('Klasik seferde yeni rakipler oynarken de kültürel zafer kazanılabilir', () => {
  const s = newGame(map, 'babylon', { difficulty: 'easy', raidPeriod: 6 })
  deploy(s)
  for (const c of s.cities.filter((c) => c.owner === s.player)) {
    assert.ok(build(s, c, 'archive').ok)
    assert.ok(build(s, c, 'temple').ok)
  }
  assert.ok(research(s, 'epic').ok)
  for (const n of ['assyria', 'hatti', 'egypt', 'elam'] as const)
    assert.ok(trade(s, s.player, n, 'clay', 'wood').ok)
  for (let i = 1; i < 25 && !s.culturalWinner; i++) {
    endTurn(s)
    if (s.pending) assert.ok(decide(s, 2).ok)
  }
  assert.equal(s.culturalWinner, s.player)
  assert.ok(s.schools.babylon.prestige >= 360)
})
