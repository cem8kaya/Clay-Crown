import type { Law, Nation, School, Side, State, Tech, Topic } from './index'

export const branches: Tech[][] = [
  ['bronze', 'siege', 'iron'],
  ['drainage', 'astronomy', 'calendar'],
  ['writing', 'code', 'epic'],
]
export const topics: Record<Tech, Topic> = {
  bronze: {
    name: 'Tunç metalürjisi',
    cost: 16,
    requires: null,
    effect: 'Birliklere +4 saldırı. Dökümhaneler her tur 1 ek kalay üretir.',
  },
  siege: {
    name: 'Kuşatma mühendisliği',
    cost: 30,
    requires: 'bronze',
    effect: 'Şehir saldırılarında sur etkisinden önce +12 hasar.',
  },
  iron: {
    name: 'Demir Çağı',
    cost: 54,
    requires: 'siege',
    effect: 'Birliklere +6 saldırı ve +4 savunma. Tunç bonusu korunur.',
  },
  drainage: {
    name: 'Gelişmiş drenaj',
    cost: 16,
    requires: null,
    effect: 'Sulama açıkken tarlalarda her tur 4 puan daha az tuz birikir.',
  },
  astronomy: {
    name: 'Altmışlık astronomi',
    cost: 30,
    requires: 'drainage',
    effect: 'Gelecek üç mevsimin havasını gösterir ve her tur +2 bilgi verir.',
  },
  calendar: {
    name: 'Hasat takvimi',
    cost: 48,
    requires: 'astronomy',
    effect: 'Her şehirde +3 arpa. Kum fırtınasındaki hasat kaybını önler.',
  },
  writing: {
    name: 'Yazıcı okulları',
    cost: 16,
    requires: null,
    effect: 'Her kil tablet arşivi tur başına 2 ek bilgi üretir.',
  },
  code: {
    name: 'Yazılı hukuk',
    cost: 30,
    requires: 'writing',
    effect: 'Tahıl, adalet veya ticaret yasalarından birini yürürlüğe koyabilirsiniz.',
  },
  epic: {
    name: 'Destan geleneği',
    cost: 54,
    requires: 'code',
    effect: 'Her tapınağa +3 kültürel nüfuz. Her tur +4 itibar. Kültürel zafer için gereklidir.',
  },
}
export const laws: Record<Law, { name: string; effect: string }> = {
  granaries: { name: 'Tahıl güvencesi', effect: 'Her şehirde +4 arpa ve −1 gümüş / tur.' },
  courts: { name: 'Yerel mahkemeler', effect: 'Her şehirde +3 sadakat ve −1 gümüş / tur.' },
  tariffs: { name: 'Pazar vergisi', effect: 'Her şehirde +2 gümüş ve −2 sadakat / tur.' },
}
export const threshold = 360
export const hasTech = (s: State, n: Side, id: Tech) => n !== 'raider' && s.schools[n].known.includes(id)
export function emptySchools(): Record<Nation, School> {
  const empty = (): School => ({ goal: null, progress: {}, known: [], prestige: 0, law: null, lawTurn: 0 })
  return { babylon: empty(), assyria: empty(), hatti: empty(), egypt: empty(), elam: empty() }
}
