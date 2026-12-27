import type { Aid, Cost, Nation, Result, Side, State, Troop } from '../types'
import { distance, log, tileId } from '../types/hex'
import { canAfford, pay } from './index'

type RecordState = Omit<State, 'map'>
export const finalTurn = 19
export const waves = [
  { turn: 5, coast: 'Kilikya', tile: tileId(8, 7), units: ['spear', 'archer', 'spear'] },
  { turn: 10, coast: 'Levant', tile: tileId(10, 10), units: ['chariot', 'spear', 'archer', 'spear'] },
  {
    turn: 15,
    coast: 'Nil Deltası',
    tile: tileId(6, 14),
    units: ['ram', 'spear', 'archer', 'chariot', 'spear'],
  },
] as const

export const relief: Record<Aid, { name: string; cost: Cost; effect: string }> = {
  grain: { name: 'Tahıl kervanı', cost: { barley: 55, wood: 10 }, effect: 'Şehirlerinize +10 sadakat' },
  arms: { name: 'Tunç silahlar', cost: { copper: 18, tin: 6 }, effect: 'Şehirlerinize +25 dayanıklılık' },
  silver: { name: 'Paralı muhafızlar', cost: { silver: 35 }, effect: 'Birliklerinize +30 can' },
}
export function startYear(s: Pick<State, 'scenario'>) {
  return s.scenario === 'collapse' ? 1200 : 1792
}
export function yearOf(s: Pick<State, 'scenario' | 'turn'>, turn = s.turn) {
  return startYear(s) - Math.floor((turn - 1) / 4)
}
export const nextWave = (s: RecordState) => waves.findIndex((w) => s.turn < w.turn)
export const deliveries = (s: RecordState) => s.aid.filter(Boolean).length
export function crisisOutcome(s: RecordState) {
  if (s.scenario !== 'collapse') return ''
  if (!s.cities.some((c) => c.owner === s.player)) return 'Hanedanın sonu'
  if (waves.filter((w, i) => s.turn >= w.turn && !s.aid[i]).length >= 2) return 'İkmal hattı çöktü'
  return s.turn >= finalTurn ? 'Çöküşten kurtuldunuz' : ''
}

export function sendAid(s: State, kind: Aid): Result {
  const i = nextWave(s)
  const fail = (msg: string) => ({ ok: false, msg })
  if (s.scenario !== 'collapse' || crisisOutcome(s) || i < 0 || !Object.hasOwn(relief, kind))
    return fail('Sevkiyat dönemi kapandı.')
  if (s.aid[i]) return fail('Bu kıyıya yardım gönderdiniz.')
  const { name, cost } = relief[kind]
  const stock = s.stocks[s.player]
  if (!canAfford(stock, cost)) return fail('Bu sevkiyat için yeterli kaynak yok.')
  pay(stock, cost)
  s.aid[i] = kind
  for (const c of s.cities) {
    if (c.owner !== s.player) continue
    if (kind === 'grain') c.loyalty = Math.min(100, c.loyalty + 10)
    if (kind === 'arms') c.hp = Math.min(100, c.hp + 25)
  }
  if (kind === 'silver') for (const u of s.units) if (u.owner === s.player) u.hp = Math.min(100, u.hp + 30)
  const msg = name + ' yola çıktı. ' + waves[i].coast + ' kıyısına bir düşman birliği daha az çıkacak.'
  log(s, msg)
  return { ok: true, msg, sfx: 'wheel' }
}

// The sea is impassable to land troops. Find a free beach, spreading out
// along the coast if an army is already defending the landing.
export function crisisTurn(s: State, spawn: (s: State, side: Side, kind: Troop, tile: number) => unknown) {
  const index = waves.findIndex((w) => w.turn === s.turn)
  if (index < 0) return
  const wave = waves[index],
    center = s.map.tiles[wave.tile]
  const taken = new Set([...s.cities, ...s.units].map((v) => v.tile))
  const beaches = s.map.tiles
    .filter(
      (t) =>
        t.biome !== 'sea' &&
        t.y > 0.04 &&
        !taken.has(t.id) &&
        t.q <= 11 &&
        t.r >= 4 &&
        t.r <= 15 &&
        t.neighbors.some((id) => s.map.tiles[id].biome === 'sea'),
    )
    .sort((a, b) => distance(a, center) - distance(b, center) || a.id - b.id)
  const sent = !!s.aid[index],
    count = Math.min(beaches.length, wave.units.length - Number(sent))
  for (let k = 0; k < count; k++) spawn(s, 'raider', wave.units[k], beaches[k].id)
  // Each landing disrupts tin and grain imports even for inland states.
  for (const n of Object.keys(s.stocks) as Nation[]) {
    if (n === s.player && sent) continue
    const stock = s.stocks[n]
    const loss = { barley: 30, tin: 5, silver: 10 }
    for (const k of Object.keys(loss) as (keyof typeof loss)[]) stock[k] = Math.max(0, stock[k] - loss[k])
  }
  log(
    s,
    sent
      ? 'Yardım sayesinde ticaret yollarınız açık kaldı.'
      : 'Ticaret yolları kesildi. Stoklarınızdan en fazla 30 arpa, 5 kalay ve 10 gümüş kaybettiniz.',
  )
  log(s, 'Deniz Kavimleri · ' + wave.coast + ' kıyısına ' + count + ' birlik çıktı.')
}

// These rulers represent the centuries around the collapse. The map is a composite.
const lateRulers: Record<Nation, string> = {
  babylon: 'Adad-şuma-usur',
  assyria: 'Enlil-kudurrî-usur',
  hatti: 'II. Şuppiluliuma',
  egypt: 'III. Ramses',
  elam: 'Şutruk-Nahhunte',
}
export const rulerName = (scenario: State['scenario'] | undefined, n: Nation, classic: string) =>
  scenario === 'collapse' ? lateRulers[n] : classic
export const needsReminder = (s: State) =>
  s.scenario === 'collapse' && waves.some((w, i) => s.turn === w.turn - 1 && !s.aid[i])
