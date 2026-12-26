import type { City, Cost, Decision, DecisionKind, Resource, Result, State } from '../types'
import { log } from '../types/hex'
import { resources } from './index'

export function scheduledKind(turn: number, stele: boolean): DecisionKind | null {
  switch (turn % 12) {
    case 3:
      return 'flood'
    case 6:
      return 'drought'
    case 9:
      return 'guild'
    case 0:
      return stele ? null : 'stele'
    default:
      return null
  }
}

// The chosen city is fixed at the start of the turn, even if the player
// changes a canal or a caravan route before hearing the petition.
export function schedule(s: State): void {
  s.pending = null
  const kind = scheduledKind(s.turn, s.stele)
  if (!kind) return
  const towns = s.cities.filter((c) => c.owner === s.player)
  if (!towns.length || towns.length === s.cities.length) return
  function priority(c: City) {
    switch (kind) {
      case 'flood': {
        const t = s.map.tiles[c.tile]
        return (t.river ? 10 : 0) + t.neighbors.filter((id) => s.map.tiles[id].river).length
      }
      case 'drought':
        return c.salt * 2 + Number(c.irrigating)
      case 'guild':
        return (
          (s.routes.some((r) => r.from === c.id || r.to === c.id) ? 2 : 0) +
          Number(c.buildings.includes('market'))
        )
      default:
        return Number(c.capital)
    }
  }
  const city = towns.reduce((best, c) => (priority(c) > priority(best) ? c : best))
  s.pending = { kind, city: city.id }
}

const stats = { hp: 'dayanıklılık', salt: 'tuz', loyalty: 'sadakat', pop: 'nüfus' }
type Stat = keyof typeof stats
type Choice = {
  label: string
  stock?: Cost
  city?: Partial<Record<Stat, number>>
  proclaim?: boolean
}
type Case = { title: string; story: (city: string) => string; choices: Choice[] }

const cases: Record<DecisionKind, Case> = {
  flood: {
    title: 'Taşkın kapıda',
    story: (city) =>
      `${city} önlerinde sular yükseliyor. Çiftçiler ekinleri, kayıkçılar kıyıdaki evleri kurtarmak için yardım istiyor.`,
    choices: [
      { label: 'Setleri güçlendir', stock: { clay: -12, wood: -6, barley: 26 } },
      { label: 'Kayıklarla yardım gönder', stock: { silver: -8, barley: 10 }, city: { loyalty: 8 } },
      { label: 'Kıyıyı terk et', city: { hp: -18, loyalty: -8 } },
    ],
  },
  drought: {
    title: 'Kuraklık',
    story: (city) =>
      `${city} halkı kuyuların başında sıra bekliyor. Kalan suyu tarlalarla evler arasında paylaştırmak zorundasınız.`,
    choices: [
      { label: 'Kuyuları derinleştir', stock: { silver: -10, barley: 18 }, city: { salt: -20 } },
      { label: 'Ambarları halka aç', stock: { barley: -18 }, city: { pop: 1, loyalty: 10 } },
      { label: 'Suyu tayına bağla', city: { salt: 14, loyalty: -8 } },
    ],
  },
  guild: {
    title: 'Tüccar loncasının talebi',
    story: (city) =>
      `${city} tüccarları yola çıkmak için saraydan destek istiyor. Kervanda hem tahıl hem kalay için yer var.`,
    choices: [
      { label: 'Kervana ortak ol', stock: { barley: -24, silver: 16 } },
      { label: 'Kalay satın al', stock: { silver: -10, tin: 8 } },
      { label: 'Geçiş vergisi koy', stock: { silver: 12 }, city: { loyalty: -10 } },
    ],
  },
  stele: {
    title: 'Hukuk steli',
    story: (city) =>
      `${city} yargıçları borç davalarında anlaşamıyor. Yazmanlar tüm şehirlerde geçerli olacak yasaları taşa işlemeye hazır.`,
    choices: [
      { label: 'Yasaları taşa kazıt', stock: { silver: -32 }, proclaim: true },
      { label: 'Tahıl borçlarını tahsil et', stock: { barley: 30 }, city: { loyalty: -10 } },
      { label: 'Kararı ertele' },
    ],
  },
}

function petition(s: State) {
  const p = s.pending
  if (!p || p.kind !== scheduledKind(s.turn, s.stele)) return null
  const city = s.cities.find((c) => c.id === p.city && c.owner === s.player)
  if (!city || s.cities.every((c) => c.owner === s.player)) return null
  return { city, event: cases[p.kind] }
}

// Both the preview and the final order use the same capped deltas. The
// balance is checked again when the order is given, never reserved in advance.
function prepare(s: State, city: City, choice: Choice) {
  const stock = s.stocks[s.player]
  const goods = Object.entries(choice.stock ?? {}) as [Resource, number][]
  const local = Object.entries(choice.city ?? {}) as [Stat, number][]
  const effects: string[] = []
  const missing: string[] = []
  const signed = (n: number) => (n > 0 ? '+' + n : String(n))
  for (const [k, n] of goods) {
    const name = resources[k].toLocaleLowerCase('tr-TR')
    effects.push(`${signed(n)} ${name}`)
    if (stock[k] + n < 0) missing.push(`${-n - stock[k]} ${name}`)
  }
  for (const entry of local) {
    const [k, n] = entry
    const max = k === 'pop' ? (city.buildings.includes('granary') ? 16 : 12) : 100
    const value = Math.min(Math.max(max, city[k]), Math.max(k === 'salt' ? 0 : 1, city[k] + n))
    entry[1] = value - city[k]
    if (entry[1]) effects.push(`${signed(entry[1])} ${stats[k]}`)
  }
  if (choice.proclaim) effects.push('Her tur tüm şehirlerde +2 sadakat')
  const effect =
    effects.join(' · ') || (choice.city ? 'Şehir ek kayıp yaşamaz' : '12 tur sonra yeniden görüşülür')
  const atCapacity = choice.city?.pop && local.every(([, n]) => !n)
  const disabled = atCapacity
    ? 'Nüfus ve sadakat en üst düzeyde'
    : missing.length
      ? missing.join(' ve ') + ' eksik'
      : undefined
  const option = { label: choice.label, effect, disabled }
  return {
    option,
    apply() {
      for (const [k, n] of goods) stock[k] += n
      for (const [k, n] of local) city[k] += n
      if (choice.proclaim) s.stele = true
    },
  }
}

export function decision(s: State): Decision | null {
  const p = petition(s)
  if (!p) return null
  return {
    title: p.event.title,
    story: p.event.story(p.city.name),
    options: p.event.choices.map((choice) => prepare(s, p.city, choice).option),
  }
}

export function decide(s: State, index: number): Result {
  const p = petition(s)
  if (!p) return { ok: false, msg: 'Bekleyen bir karar yok.' }
  if (!Number.isInteger(index) || index < 0 || index >= p.event.choices.length)
    return { ok: false, msg: 'Geçersiz karar.' }
  const { option, apply } = prepare(s, p.city, p.event.choices[index])
  if (option.disabled) return { ok: false, msg: option.disabled }
  apply()
  s.pending = null
  const msg = `${p.city.name} · ${option.label} · ${option.effect}`
  log(s, `${p.event.title} · ${msg}`)
  return { ok: true, msg }
}
