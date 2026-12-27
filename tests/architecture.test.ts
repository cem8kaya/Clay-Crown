import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { newGame } from '../src/engine'
import type { City } from '../src/types'
import { makeMap } from '../src/world/geography'
import { Batch } from '../src/world/models'
import { district, monument, tradition } from '../src/world/architecture'

const capitals = newGame(makeMap(), 'babylon').cities.filter((c) => c.capital)
function model(c: City, part: 'monument' | 'district', flag = 0xab1234) {
  const coarse = new Batch()
  const b = new Batch(coarse)
  if (part === 'monument') monument(b, c, tradition(c), flag)
  else district(b, c, flag)
  return [b, coarse].map((batch) => {
    const g = new T.Group()
    batch.draw(g)
    const groups = g.children.map((mesh) => {
      assert.ok(mesh instanceof T.InstancedMesh)
      const position = Array.from(mesh.instanceMatrix.array)
      const colors = Array.from(mesh.instanceColor!.array)
      assert.ok(position.every(Number.isFinite))
      assert.ok(colors.every(Number.isFinite))
      mesh.dispose()
      return { position, colors }
    })
    assert.ok(groups.length > 0)
    return groups
  })
}

test('Sarayların iki ayrıntı düzeyi de yerel mimariyi korur, fetihte sancak değişir', () => {
  const forms = capitals.map((c) => model(c, 'monument'))
  for (const lod of [0, 1]) {
    assert.equal(new Set(forms.map((f) => JSON.stringify(f[lod].map((m) => m.position)))).size, 5)
  }
  for (const [i, c] of capitals.entries()) {
    const successor = { ...c, owner: capitals[(i + 1) % capitals.length].owner }
    assert.equal(tradition(successor), c.owner)
    const captured = model(successor, 'monument', 0x117682)
    for (const lod of [0, 1]) {
      assert.deepEqual(
        captured[lod].map((m) => m.position),
        forms[i][lod].map((m) => m.position),
      )
      assert.notDeepEqual(
        captured[lod].map((m) => m.colors),
        forms[i][lod].map((m) => m.colors),
      )
    }
  }
})

test('Dört özel bölge ve yapım aşamaları her iki ölçekte de farklı ve tekrarlanabilir', () => {
  const c = capitals[0]
  const stages = [2, 1].map((remaining) =>
    model({ ...c, project: { kind: 'library', remaining } }, 'district'),
  )
  for (const district of ['gardens', 'bazaar', 'barracks', 'library'] as const) {
    const one = model({ ...c, district }, 'district')
    assert.deepEqual(model({ ...c, district }, 'district'), one)
    stages.push(one)
  }
  for (const lod of [0, 1]) {
    assert.equal(new Set(stages.map((stage) => JSON.stringify(stage[lod].map((m) => m.position)))).size, 6)
  }
})
