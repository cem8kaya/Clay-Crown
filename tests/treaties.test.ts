import { readFileSync } from 'node:fs'
import { parseSave } from '../src/session/archive'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { State } from '../src/types'
import { relation } from '../src/types/hex'
import { makeMap } from '../src/world/geography'
import { cancelTrade, income, newGame, trade } from '../src/engine'
import { command, deploy, diplomacy, endTurn, recruit } from '../src/simulation'
import { defenders, offer, revoke, sign, warBlock } from '../src/simulation/treaties'

const map = makeMap()
function game() {
  const s = newGame(map, 'babylon', { difficulty: 'normal', raidPeriod: 0 })
  deploy(s)
  return s
}
function siege(s: State) {
  assert.ok(recruit(s, s.cities[0], 'chariot').ok)
  assert.ok(diplomacy(s, 'babylon', 'elam', 'war').ok)
  assert.ok(command(s, s.units.at(-1)!, s.cities[4].tile).ok)
}

test('İttifak iki yönlüdür, saldırı girişimi ticareti kesmez, fesih Karum’u korur', () => {
  const s = game()
  assert.ok(trade(s, 'babylon', 'assyria', 'clay', 'tin').ok)
  const silver = s.stocks.babylon.silver
  assert.ok(sign(s, 'babylon', 'assyria', 'alliance').ok)
  assert.equal(s.stocks.babylon.silver, silver - 12)
  assert.ok(!sign(s, 'assyria', 'babylon', 'alliance').ok)
  assert.ok(!sign(s, 'babylon', 'assyria', 'marriage').ok)
  assert.ok(!diplomacy(s, 'assyria', 'babylon', 'war').ok)
  assert.equal(relation(s, 'babylon', 'assyria'), 'trade')
  assert.equal(s.routes.length, 1)
  assert.ok(revoke(s, 'assyria', 'babylon', 'alliance').ok)
  assert.equal(s.routes.length, 1)
  assert.ok(diplomacy(s, 'babylon', 'assyria', 'war').ok)
  assert.equal(s.routes.length, 0)
})
test('Yalnız doğrudan müttefikler savunmaya katılır ve saldırganla Karum kapanır', () => {
  const s = game()
  assert.ok(sign(s, 'babylon', 'assyria', 'alliance').ok)
  assert.ok(sign(s, 'assyria', 'hatti', 'alliance').ok)
  assert.ok(trade(s, 'assyria', 'elam', 'clay', 'tin').ok)
  assert.deepEqual(defenders(s, 'elam', 'babylon'), ['assyria'])
  assert.ok(diplomacy(s, 'elam', 'babylon', 'war').ok)
  assert.equal(relation(s, 'elam', 'assyria'), 'war')
  assert.equal(relation(s, 'elam', 'hatti'), 'peace')
  assert.equal(s.routes.length, 0)
  assert.equal(s.treaties.length, 2)
})
test('Hanedan evliliği gelir getirir, Karum sona erse de saldırmazlık sürer', () => {
  const s = game()
  assert.ok(offer(s, 'babylon', 'elam', 'marriage').disabled)
  assert.ok(trade(s, 'babylon', 'elam', 'clay', 'tin').ok)
  const before = income(s, 'babylon').silver,
    other = income(s, 'elam').silver
  assert.ok(sign(s, 'babylon', 'elam', 'marriage').ok)
  assert.equal(income(s, 'babylon').silver, before + 2)
  assert.equal(income(s, 'elam').silver, other + 2)
  assert.ok(cancelTrade(s, 'babylon', 'elam').ok)
  assert.ok(warBlock(s, 'elam', 'babylon'))
  assert.ok(trade(s, 'babylon', 'egypt', 'clay', 'tin').ok)
  assert.ok(!sign(s, 'babylon', 'egypt', 'marriage').ok)
  assert.ok(sign(s, 'babylon', 'assyria', 'alliance').ok)
  assert.deepEqual(defenders(s, 'elam', 'assyria'), [])
  assert.ok(diplomacy(s, 'elam', 'assyria', 'war').ok)
  assert.equal(relation(s, 'elam', 'babylon'), 'peace')
})
test('Haraç tek ödeme yapar ve mütareke altı tur boyunca savaşı engeller', () => {
  const s = game()
  assert.ok(offer(s, 'babylon', 'elam', 'tribute').disabled)
  siege(s)
  const payer = s.stocks.elam,
    receiver = s.stocks.babylon
  payer.silver = 19
  assert.ok(!sign(s, 'babylon', 'elam', 'tribute').ok)
  assert.equal(relation(s, 'babylon', 'elam'), 'war')
  payer.silver = 20
  const original = receiver.silver
  assert.ok(sign(s, 'babylon', 'elam', 'tribute').ok)
  assert.equal(payer.silver, 0)
  assert.equal(receiver.silver, original + 20)
  assert.equal(relation(s, 'babylon', 'elam'), 'peace')
  assert.ok(!sign(s, 'babylon', 'elam', 'tribute').ok)
  assert.ok(!sign(s, 'babylon', 'elam', 'alliance').ok)
  assert.ok(sign(s, 'babylon', 'egypt', 'alliance').ok)
  assert.deepEqual(defenders(s, 'elam', 'egypt'), [])
  for (let i = 0; i < 6; i++) {
    assert.ok(!diplomacy(s, 'elam', 'babylon', 'war').ok)
    endTurn(s)
  }
  assert.deepEqual(s.truces, [])
  assert.ok(diplomacy(s, 'elam', 'babylon', 'war').ok)
})
test('Vasallık üstün ordu ve hasar görmüş şehir gerektirir, vasal zinciri kurulamaz', () => {
  const s = game()
  assert.ok(diplomacy(s, 'babylon', 'elam', 'war').ok)
  assert.ok(!sign(s, 'babylon', 'elam', 'vassal').ok)
  assert.ok(recruit(s, s.cities[0], 'chariot').ok)
  assert.ok(!sign(s, 'babylon', 'elam', 'vassal').ok)
  assert.ok(command(s, s.units.at(-1)!, s.cities[4].tile).ok)
  const before = income(s, 'babylon').silver,
    other = income(s, 'elam').silver
  assert.ok(sign(s, 'babylon', 'elam', 'vassal').ok)
  assert.equal(relation(s, 'babylon', 'elam'), 'peace')
  assert.equal(income(s, 'babylon').silver, before + 4)
  assert.equal(income(s, 'elam').silver, other - 4)
  assert.ok(diplomacy(s, 'assyria', 'elam', 'war').ok)
  assert.equal(relation(s, 'assyria', 'babylon'), 'war')
  assert.ok(recruit(s, s.cities[1], 'archer').ok)
  assert.ok(!sign(s, 'assyria', 'elam', 'vassal').ok)
  assert.ok(diplomacy(s, 'elam', 'egypt', 'war').ok)
  s.cities[3].hp = 50
  assert.ok(recruit(s, s.cities[4], 'spear').ok)
  assert.ok(!sign(s, 'elam', 'egypt', 'vassal').ok)
})
test('Yıkılan devletin antlaşmaları ve ateşkesi kalkar', () => {
  const s = game()
  siege(s)
  assert.ok(sign(s, 'babylon', 'elam', 'tribute').ok)
  assert.ok(sign(s, 'elam', 'egypt', 'alliance').ok)
  for (const c of s.cities) if (c.owner === 'elam') c.owner = 'babylon'
  endTurn(s)
  assert.deepEqual(s.treaties, [])
  assert.deepEqual(s.truces, [])
  assert.ok(!sign(s, 'babylon', 'elam', 'alliance').ok)
})
test('Yapay zekâ uygun ticaret ortağıyla ittifak kurar, oyuncunun adına karar vermez', () => {
  const s = game()
  s.turn = 8
  assert.ok(trade(s, 'babylon', 'elam', 'clay', 'tin').ok)
  assert.ok(trade(s, 'hatti', 'assyria', 'clay', 'tin').ok)
  endTurn(s)
  assert.deepEqual(s.treaties, [{ a: 'hatti', b: 'assyria', kind: 'alliance', turn: 8 }])
})

test('Susa örneği tek bir kayıt üzerinden hem haraç hem vasallık seçeneği sunar', () => {
  const raw = readFileSync(new URL('../docs/Susa.json', import.meta.url), 'utf8')
  const source = parseSave(raw, map)
  const archive = { ...source.game, map }
  const canonical = game()
  canonical.strategy = 'legacy'
  canonical.aiDistricts = false
  canonical.cultureVictory = false
  canonical.raidPeriod = 6
  siege(canonical)
  assert.deepEqual(archive, canonical)
  for (const kind of ['tribute', 'vassal'] as const) {
    const state = { ...parseSave(raw, map).game, map }
    assert.ok(sign(state, 'babylon', 'elam', kind).ok)
    assert.equal(relation(state, 'babylon', 'elam'), 'peace')
    if (kind === 'tribute') assert.equal(state.stocks.babylon.silver, 86)
    else assert.equal(state.treaties[0].kind, 'vassal')
  }
})
