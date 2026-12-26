import assert from 'node:assert/strict'
import { test } from 'node:test'
import { newGame, trade } from '../src/engine'
import { schedule, decision, decide } from '../src/engine/decisions'
import { deploy, endTurn } from '../src/simulation'
import { makeMap } from '../src/world/geography'

const map = makeMap()

function turn(n: number) {
  const s = newGame(map, 'babylon')
  s.turn = n
  schedule(s)
  return s
}

test('Dilekçeler doğru turlarda gelir ve bekleyen karar bir sonraki tura taşınmaz', () => {
  const s = newGame(map, 'babylon')
  deploy(s)
  const seen = []
  while (s.turn < 15) {
    endTurn(s)
    if (!s.pending) {
      assert.equal(decision(s), null)
      continue
    }
    const d = decision(s)!
    const target = s.cities.find((c) => c.id === s.pending!.city)!
    assert.ok(d.story.includes(target.name))
    assert.equal(d.options.length, 3)
    assert.equal(target.owner, s.player)
    seen.push([s.turn, s.pending.kind])
  }
  assert.deepEqual(seen, [
    [3, 'flood'],
    [6, 'drought'],
    [9, 'guild'],
    [12, 'stele'],
    [15, 'flood'],
  ])
})

test('Taşkın emri stokları yeniden denetler, sadece bir kez uygulanır ve günlüğe geçer', () => {
  const s = turn(3)
  const stock = s.stocks.babylon
  assert.equal(decision(s)!.options[0].disabled, undefined)
  stock.wood = 5
  const prev = structuredClone(s)
  assert.match(decision(s)!.options[0].disabled!, /1 kereste eksik/)
  for (const i of [-1, 3, 0.25, NaN, 0]) assert.equal(decide(s, i).ok, false)
  assert.deepEqual(s, prev)
  stock.wood = 6
  assert.ok(decide(s, 0).ok)
  assert.equal(s.pending, null)
  assert.deepEqual([stock.clay, stock.wood, stock.barley], [78, 0, 146])
  assert.equal(s.log[0].turn, 3)
  assert.match(s.log[0].text, /Setleri güçlendir/)
  assert.equal(decide(s, 0).ok, false)
  assert.equal(stock.barley, 146)
})

test('Kuraklıkta tuz, sadakat ve nüfus sınırları karardan önce hesaba katılır', () => {
  const s = turn(6)
  const city = s.cities[5]
  city.salt = 97
  city.loyalty = 95
  city.pop = 12
  schedule(s)
  assert.equal(s.pending?.city, city.id)
  assert.match(decision(s)!.options[2].effect, /\+3 tuz/)
  assert.match(decision(s)!.options[1].effect, /\+5 sadakat/)
  assert.ok(!decision(s)!.options[1].effect.includes('nüfus'))
  city.buildings.push('granary')
  assert.ok(decide(s, 1).ok)
  assert.deepEqual([city.pop, city.loyalty, s.stocks.babylon.barley], [13, 100, 102])
})

test('Lonca Karum kentini seçer ve kalay teklifi doğru bedelle gerçekleşir', () => {
  const s = turn(9)
  s.cities[5].buildings.push('market')
  assert.ok(trade(s, s.player, 'assyria', 'clay', 'tin').ok)
  schedule(s)
  assert.equal(s.pending?.city, s.routes[0].from)
  assert.ok(decide(s, 1).ok)
  assert.equal(s.stocks.babylon.silver, 70)
  assert.equal(s.stocks.babylon.tin, 26)
})

test('Hukuk steli ertelenirse yeniden önerilir, ilan edilirse kalıcıdır', () => {
  const s = turn(12)
  assert.ok(decide(s, 2).ok)
  assert.equal(s.stele, false)
  s.turn = 24
  schedule(s)
  assert.ok(decide(s, 0).ok)
  assert.equal(s.stele, true)
  assert.equal(s.stocks.babylon.silver, 48)
  s.turn = 36
  schedule(s)
  assert.equal(s.pending, null)
})

test('Stoklar bittiğinde bile bir karar verilebilir, bitmiş seferde dilekçe açılmaz', () => {
  for (const t of [3, 6, 9, 12]) {
    const s = turn(t)
    s.stocks.babylon = { barley: 0, clay: 0, silver: 0, wood: 0, copper: 0, tin: 0 }
    const free = decision(s)!.options.findIndex((o) => !o.disabled)
    assert.ok(decide(s, free).ok)
    assert.ok(Object.values(s.stocks.babylon).every((n) => n >= 0))
    for (const owner of ['babylon', 'assyria'] as const) {
      s.cities.forEach((c) => (c.owner = owner))
      schedule(s)
      assert.equal(s.pending, null)
    }
  }
})
