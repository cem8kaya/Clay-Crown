import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { newGame } from '../src/engine'
import { deploy } from '../src/simulation'
import { makeMap } from '../src/world/geography'
import { makeGround } from '../src/world/land'
import { country } from '../src/world/scenery'
import { cities } from '../src/world/settlement'
import { armies } from '../src/world/life'
import { seaFleet } from '../src/world/fleet'
import { overview } from '../src/world/models'

function count(root: T.Object3D) {
  let draws = 0,
    triangles = 0,
    instances = 0
  root.traverseVisible((o) => {
    if (o instanceof T.InstancedMesh) {
      draws++
      instances += o.count
      triangles += (o.count * (o.geometry.index?.count ?? o.geometry.attributes.position.count)) / 3
    }
  })
  return { draws, triangles, instances }
}
test('Ayrıntı düzeyi geçişlerinde eşik çevresindeki küçük hareketler titreşim yaratmaz', () => {
  assert.equal(overview(20, false), false)
  assert.equal(overview(21, false), true)
  assert.equal(overview(20, true), true)
  assert.equal(overview(18.99, true), false)
})
test('Uzak görünümde örnekli doğa, şehirler ve ordu daha az çizim ve üçgen kullanır', (t) => {
  const map = makeMap(),
    s = newGame(map, 'babylon')
  const m = new T.MeshBasicMaterial()
  const g = makeGround(
    new T.Group(),
    map,
    { terrain: m, river: m, sea: m, sky: new T.Group(), update() {} },
    new T.Group(),
  )
  deploy(s)
  const field = new T.Group()
  const { levels } = country(field, map, g)
  const towns = cities(field, s, g)
  const army = armies(field)
  army.sync(s)
  const near = count(field)
  for (const layer of [levels, towns, army]) layer.useOverview(true)
  const far = count(field)
  t.diagnostic(JSON.stringify({ near, far }))
  assert.ok(far.draws < near.draws && far.triangles < near.triangles && far.instances > 0)
  for (const layer of [levels, towns, army]) layer.useOverview(false)
  assert.deepEqual(count(field), near)
})
test('Filo yalnız çöküş senaryosunda yaklaşan kıyılarda görünür ve kayıt değişiminde temizlenir', () => {
  const scene = new T.Group(),
    map = makeMap(),
    fleet = seaFleet(scene, map)
  const classic = newGame(map, 'hatti')
  const s = newGame(map, 'hatti', { scenario: 'collapse', raidPeriod: 0, difficulty: 'normal' })
  fleet.sync(classic)
  assert.equal(count(scene).instances, 0)
  for (const turn of [1, 5, 10, 15]) {
    s.turn = turn
    fleet.sync(s)
    assert.ok(count(scene).instances > 0)
  }
  s.turn = 18
  fleet.sync(s)
  assert.equal(count(scene).instances, 0)
  s.turn = 1
  fleet.sync(s)
  fleet.sync(classic)
  assert.equal(count(scene).instances, 0)
})
