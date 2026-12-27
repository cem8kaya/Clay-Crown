import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Nation, State, Tech } from '../src/types'
import { threshold, topics } from '../src/types/knowledge'
import { makeMap } from '../src/world/geography'
import { build, newGame, trade } from '../src/engine'
import { deploy, endTurn } from '../src/simulation'
import { decide } from '../src/engine/decisions'
import {
  advance,
  archives,
  current,
  enact,
  renown,
  research,
  science,
  turns,
} from '../src/engine/knowledge'

const map = makeMap()
function step(s: State, count = 1) {
  for (let i = 0; i < count; i++) {
    s.turn++
    advance(s)
  }
}
test('Seçilmemiş hedef bilgi biriktirmez, hedef değişimi ve duraklatma emeği korur', () => {
  const s = newGame(map, 'babylon')
  const school = s.schools.babylon
  step(s, 2)
  assert.equal(school.goal, null)
  assert.deepEqual(school.progress, {})
  assert.ok(research(s, 'iron').ok)
  assert.equal(current(s, s.player), 'bronze')
  step(s, 2)
  assert.deepEqual(school.progress, { bronze: 8 })
  assert.ok(research(s, 'drainage').ok)
  step(s)
  assert.ok(research(s, null).ok)
  step(s, 2)
  assert.deepEqual(school.progress, { bronze: 8, drainage: 4 })
  assert.ok(research(s, 'iron').ok)
  assert.equal(turns(s, s.player, 'iron'), 23)
  step(s, 10)
  assert.deepEqual(school.known, ['bronze', 'siege'])
  assert.deepEqual(school.progress, { drainage: 4, iron: 2 })
  step(s, 13)
  assert.equal(school.goal, null)
  assert.deepEqual(school.known, ['bronze', 'siege', 'iron'])
  assert.deepEqual(school.progress, { drainage: 4 })
  assert.equal(turns(s, s.player, 'iron'), 0)
  assert.ok(!research(s, 'iron').ok)
  assert.ok(!research(s, 'unknown' as Tech).ok)
  assert.match(s.log[0].text, /Demir Çağı tamamlandı/)
})
test('Arşivler ve yeni keşifler süre tahminine dahil edilir, bilgi hedefin içinde devreder', () => {
  const s = newGame(map, 'babylon')
  for (const city of s.cities.filter((c) => c.owner === s.player)) assert.ok(build(s, city, 'archive').ok)
  assert.equal(science(s, s.player), 8)
  assert.equal(archives(s, s.player), 2)
  assert.equal(renown(s, s.player), 10)
  assert.ok(research(s, 'epic').ok)
  assert.equal(turns(s, s.player, 'epic'), 9)
  step(s, 2)
  assert.equal(science(s, s.player), 12)
  assert.equal(current(s, s.player), 'code')
  step(s, 3)
  assert.deepEqual(s.schools.babylon.progress, { epic: 6 })
  step(s, 4)
  assert.equal(renown(s, s.player), 14)
  assert.equal(s.schools.babylon.prestige, 90)
  assert.ok(research(s, 'calendar').ok)
  const estimate = turns(s, s.player, 'calendar')
  for (let i = estimate; i > 0; i--) {
    assert.equal(turns(s, s.player, 'calendar'), i)
    step(s)
  }
  assert.equal(current(s, s.player), null)
  assert.equal(science(s, s.player), 14)
  assert.equal(s.culturalWinner, null)
  step(s, 11)
  assert.equal(s.culturalWinner, null)
  step(s)
  assert.equal(s.culturalWinner, 'babylon')
  assert.ok(!research(s, 'bronze').ok)
  assert.ok(!enact(s, 'courts').ok)
})
test('Yasa için Yazılı hukuk gerekir, kabul ve kaldırmada dört tur beklenir', () => {
  const s = newGame(map, 'egypt')
  const school = s.schools.egypt
  assert.ok(!enact(s, 'courts').ok)
  research(s, 'code')
  step(s, turns(s, s.player, 'code'))
  assert.ok(enact(s, 'courts').ok)
  assert.ok(!enact(s, 'courts').ok)
  assert.ok(!enact(s, null).ok)
  step(s, 3)
  assert.ok(!enact(s, 'tariffs').ok)
  step(s)
  assert.ok(enact(s, 'tariffs').ok)
  assert.equal(school.law, 'tariffs')
  step(s, 4)
  assert.ok(enact(s, null).ok)
  assert.equal(school.law, null)
  assert.equal(school.lawTurn, s.turn)
  assert.ok(!enact(s, 'granaries').ok)
  step(s, 4)
  assert.ok(enact(s, 'granaries').ok)
})
test('Yapay zekâ farklı araştırmalara yönelir, oyuncunun yerine yasa çıkarmaz', () => {
  const s = newGame(map, 'babylon')
  step(s)
  assert.equal(s.schools.babylon.goal, null)
  assert.equal(s.schools.assyria.goal, 'siege')
  assert.equal(s.schools.hatti.goal, 'iron')
  assert.equal(s.schools.egypt.goal, 'calendar')
  assert.equal(s.schools.elam.goal, 'writing')
  step(s, 90)
  for (const n of ['assyria', 'hatti', 'egypt', 'elam'] as const) {
    const school = s.schools[n]
    assert.ok(school.law && school.lawTurn > 0)
    assert.equal(new Set(school.known).size, Object.keys(topics).length)
    assert.equal(school.known.length, Object.keys(topics).length)
    assert.deepEqual(school.progress, {})
  }
  assert.equal(s.schools.babylon.law, null)
  assert.equal(s.culturalWinner, null)
})
function contender(s: State, n: Nation, score: number) {
  const school = s.schools[n]
  school.known = ['writing', 'code', 'epic']
  s.cities
    .filter((c) => c.owner === n)
    .slice(0, 2)
    .forEach((c) => c.buildings.push('archive'))
  school.prestige = score - renown(s, n)
}
test('Kültürel zafer için itibar, destan ve iki arşiv gerekir. Eşitlikte sıra sabittir', () => {
  for (const extra of [0, 1]) {
    const s = newGame(map, 'babylon')
    contender(s, 'babylon', threshold)
    contender(s, 'assyria', threshold + extra)
    contender(s, 'elam', threshold + 20)
    s.schools.elam.known = []
    contender(s, 'egypt', threshold + 20)
    s.cities[3].buildings = ['ziggurat']
    step(s)
    assert.equal(s.culturalWinner, extra ? 'assyria' : 'babylon')
    assert.match(s.log[0].text, /kültürel zafer/)
    const winner = s.culturalWinner
    step(s, 3)
    assert.equal(s.culturalWinner, winner)
  }
})
test('Fetih ve son şehir kaybı kültürel zaferden önce sonuçlanır', () => {
  for (const winner of ['babylon', 'assyria'] as const) {
    const s = newGame(map, 'babylon')
    contender(s, winner, threshold + 100)
    s.cities.forEach((c) => (c.owner = winner))
    step(s)
    assert.equal(s.culturalWinner, null)
    assert.equal(science(s, 'hatti'), 0)
    assert.equal(renown(s, 'hatti'), 0)
  }
})

test('Eski seferde Babil, Uruk ve dört Karum ile 23. turda kültürel zafer elde eder', () => {
  const s = newGame(map, 'babylon', { difficulty: 'easy', raidPeriod: 6, strategy: 'legacy' })
  deploy(s)
  for (const c of s.cities.filter((c) => c.owner === s.player)) {
    assert.ok(build(s, c, 'archive').ok)
    assert.ok(build(s, c, 'temple').ok)
  }
  assert.ok(research(s, 'epic').ok)
  for (const n of ['assyria', 'hatti', 'egypt', 'elam'] as const) {
    assert.ok(trade(s, s.player, n, 'clay', 'wood').ok)
  }
  for (let i = 1; i < 23; i++) {
    assert.equal(s.culturalWinner, null)
    endTurn(s)
    if (s.pending) assert.ok(decide(s, 2).ok)
  }
  assert.equal(s.turn, 23)
  assert.equal(s.culturalWinner, 'babylon')
  assert.equal(s.schools.babylon.prestige, 360)
  assert.equal(archives(s, s.player), 2)
  assert.equal(s.pending, null)
})
test('Yalnız fetih seçeneğinde ilk devlet 360 itibara erişse de sefer sürer', () => {
  const s = newGame(map, 'babylon', { difficulty: 'normal', raidPeriod: 6, cultureVictory: false })
  contender(s, 'babylon', threshold)
  contender(s, 'assyria', threshold + 1)
  step(s, 2)
  assert.ok(s.schools.babylon.prestige > threshold)
  assert.ok(s.schools.assyria.prestige > threshold)
  assert.equal(s.culturalWinner, null)
  assert.ok(research(s, 'iron').ok)
})
