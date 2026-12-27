import { scene, portrait } from './art'
import { districts } from '../engine/districts'
import { yearOf, rulerName } from '../engine/collapse'
import { crisisButton } from './crisis'
import type { City, Layer, Nation, Selection, State, Tile, Unit } from '../types'
import { profiles, resources, income, production, influence } from '../engine'
import { key, relation } from '../types/hex'
import { current, science, turns } from '../engine/knowledge'
import { topics, hasTech } from '../types/knowledge'
import { completed } from '../session/archive'
import { troops, attackPower, defensePower } from '../simulation'
import { icon, type Icon, gem, logo } from './icons'

export const layers: Record<Layer, [string, Icon]> = {
  normal: ['Normal', 'Map'],
  culture: ['Kültür Nüfuzu', 'Landmark'],
  trade: ['Ticaret Yolları', 'Route'],
  salt: ['Tuzlanma', 'Droplets'],
}
export const biomes = {
  plain: 'Alüvyon Ovası',
  steppe: 'Step',
  desert: 'Çöl',
  mountain: 'Dağ',
  sea: 'Deniz',
  marsh: 'Bataklık',
}
export const weathers = { clear: 'Açık hava', rain: 'Yağmur', sand: 'Kum fırtınası' }
const goods = Object.keys(resources) as (keyof typeof resources)[]
const delta = (n: number) => (n > 0 ? '+' + n : String(n))
const close = `<button class="closer" data-do="close" aria-label="Seçimi kaldır">${icon('X', 17)}</button>`
function button(id: string, glyph: Icon, title: string, size = 21, extra = '') {
  return `<button data-do="${id}" aria-label="${title}" title="${title}" class="ic ${extra}">${icon(glyph, size)}</button>`
}
function card(c: City, s: State) {
  const own = c.owner === s.player
  const k = key(s.player, c.owner)
  const treaty = s.treaties.find((t) => key(t.a, t.b) === k)
  const status = treaty
    ? {
        alliance: 'Müttefik',
        marriage: 'Hanedan bağı',
        vassal: treaty.b === s.player ? 'Hükümdar' : 'Vasal',
      }[treaty.kind]
    : s.truces.some((t) => key(t.a, t.b) === k)
      ? 'Mütareke'
      : { war: 'Savaş', peace: 'Barış', trade: 'Karum' }[relation(s, s.player, c.owner)]
  const net = production(s, c),
    culture = influence(s, s.map.tiles[c.tile])[c.owner] ?? 0
  const garrison = s.units.find((u) => u.tile === c.tile)
  const site = c.district ?? c.project?.kind
  const stat = (key: 'loyalty' | 'salt' | 'culture', name: string, n: number, help: string) =>
    `<div title="${help}"><span>${gem(key)}${name}</span><b>${key !== 'culture' ? '%' : ''}${n}</b></div>`
  return `<section class="card city" aria-label="${c.name} şehir yönetimi">
  <div class="painting region-${c.id}">
    <div class="city-title"><h1>${c.name}</h1>
     <span>${icon(c.capital ? 'Crown' : 'Castle', 16)}${own ? (c.capital ? 'Başkent' : 'Şehir') : profiles[c.owner].name + ' · ' + status}</span>
    </div>${close}
  </div>
  <div class="cardinside">
   <div class="census">${icon('Users', 17)} Nüfus <b>${c.pop}</b><i></i>${icon('Shield', 16)} Savunma <b>${c.hp}</b></div>
   <div class="metrics">${stat('loyalty', 'Sadakat', c.loyalty, own && s.stele ? 'Hukuk steli her tur 2 sadakat kazandırır.' : 'Düşük sadakat şehrin el değiştirmesine yol açar.')}${stat('culture', 'Kültür', culture, 'Şehirdeki yerli kültür nüfuzu')}${stat('salt', 'Tuzlanma', c.salt, 'Tuzlanma arpa verimini düşürür.')}</div>
   ${own ? `<div class="yield" aria-label="Tur başına net şehir üretimi">${goods.map((k) => `<span title="${resources[k]} · tur başına ${delta(net[k])}" class="${net[k] < 0 ? 'deficit' : ''}">${gem(k)}${delta(net[k])}</span>`).join('')}</div>` : ''}
   ${own && c.buildings.includes('canal') ? `<button class="canal" data-do="canal">${icon('Waves', 17)} Sulama ${c.irrigating ? 'açık' : 'kapalı'}<strong>${c.irrigating ? 'Kanalı kapat' : 'Kanalı aç'}</strong></button>` : ''}
   ${garrison ? `<button class="canal" data-do="unit-${garrison.id}">${icon('Shield', 17)} Garnizon <strong>${troops[garrison.kind].name} ›</strong></button>` : ''}
   ${
     own
       ? `<button class="district-link" data-do="palace">${site ? scene(site) : icon('Landmark', 16)}
     ${site ? districts[site].name : 'Özel bölge'}<small>${c.project ? c.project.remaining + ' tur kaldı' : c.district ? 'Saraya git' : 'Bölge kur'} ›</small></button>`
       : site
         ? `<div class="district-link">${scene(site)}${districts[site].name} ${c.project ? '· İnşaat sürüyor' : ''}</div>`
         : ''
   }
   <div class="commands">${own ? `<button data-do="build">${icon('Hammer')}İnşa Et</button><button data-do="train">${icon('Swords')}Birlik Eğit</button>` : `<button data-do="talk-${c.owner}">${icon('Handshake')}Diplomasi ve Ticaret</button>`}</div>
  </div></section>`
}
function army(u: Unit, s: State) {
  const t = troops[u.kind],
    own = u.owner === s.player
  const garrison = s.cities.find((c) => c.tile === u.tile)
  return `<section class="card unit">
  <div class="army-title" style="--flag:${u.owner === 'raider' ? '#5f4134' : profiles[u.owner].color}">
   ${scene(u.kind)}<h1>${t.name}<small>${u.owner === 'raider' ? (s.scenario === 'collapse' ? 'Deniz Kavimleri' : 'İstilacılar') : profiles[u.owner].name}</small></h1>${close}</div>
  <div class="cardinside"><div class="census">${icon('Heart', 17)} Sağlık <b>${u.hp}</b><i></i>${icon('Footprints', 17)} Hareket <b>${u.moves} / ${t.moves}</b></div>
   <div class="metrics"><div>Saldırı<b>${attackPower(s, u.owner, u.kind)}</b></div><div>Savunma<b>${defensePower(s, u.owner, u.kind) + (u.fortified ? 8 : 0)}</b></div><div>Menzil<b>${t.range}</b></div></div>
  ${hasTech(s, u.owner, 'siege') ? `<div class="mastery">${icon('Castle', 15)} Şehir saldırısı +12</div>` : ''}
   <p>${u.fortified ? 'Mevzilendi. Bu tur +8 savunma ve tur sonunda +8 can.' : own ? (u.moves > 0 ? 'İlerlemek için bir hücre, saldırmak için bir düşman seçin.' : 'Hareket hakkı tükendi. Sonraki turu bekleyin.') : t.desc}</p>
   ${garrison && own ? `<button class="canal" data-do="fortify" ${u.moves !== t.moves ? 'disabled' : ''}>${icon('ShieldCheck', 16)}${u.fortified ? 'Mevzide' : 'Mevzilen · +8 savunma'}</button>` : ''}
   <div class="commands">
   ${garrison ? `<button data-do="city-${garrison.id}">${icon('Castle', 17)}${garrison.name}</button>` : ''}
   ${own && !garrison ? `<button data-do="fortify" class="entrench" title="Tam hareket hakkını kullanarak bu tur +8 savunma ve tur sonunda +8 can kazanın." ${u.moves !== t.moves ? 'disabled' : ''}>${icon('ShieldCheck', 17)}${u.fortified ? 'Mevzide' : 'Mevzilen'}</button>` : ''}
   ${own ? `<button data-do="next">${icon('Flag', 17)}Sonraki Birlik</button>` : u.owner !== 'raider' ? `<button data-do="talk-${u.owner}">Diplomasi</button>` : ''}</div>
  </div></section>`
}
export function terrainName(t: Tile) {
  return biomes[t.biome] + (t.river ? ' · Nehir' : '')
}
function land(t: Tile, s: State) {
  const culture = Object.entries(influence(s, t)).sort((a, b) => b[1] - a[1])
  return `<section class="card terrain">${close}<h1>${terrainName(t)}</h1>
  ${t.resource ? `<span>${gem(t.resource)}${resources[t.resource]} kaynağı</span>` : ''}
  <p>${culture.length ? 'Nüfuz · ' + culture.map(([n, v]) => profiles[n as Nation].name + ' ' + v).join(' · ') : 'Kültür sınırlarının dışında'}</p>
  </section>`
}
export function selection(s: State, sel: Selection) {
  const c = s.cities.find((x) => x.id === sel.city),
    u = s.units.find((x) => x.id === sel.unit)
  return c ? card(c, s) : u ? army(u, s) : sel.tile != null ? land(s.map.tiles[sel.tile], s) : ''
}
const compass = `<svg viewBox="0 0 64 68" class="compass" aria-hidden="true"><g fill="#ecd695" stroke="#533820" stroke-width="1.4"><circle cx="32" cy="37" r="19"/><circle cx="32" cy="37" r="16" fill="#604a29"/><g transform="rotate(45 32 37)"><path d="M32 16L36 33L53 37L36 41L32 58L28 41L11 37L28 33Z"/></g><path d="M32 10L37 32L59 37L37 42L32 64L27 42L5 37L27 32Z"/><path fill="#8e5228" stroke="none" d="M32 11L37 32L32 37ZM32 37L58 37L37 42ZM32 37L32 63L27 42ZM32 37L6 37L27 32Z"/><circle cx="32" cy="37" r="3"/></g><text x="32" y="10" fill="#372512" font-size="13" font-weight="bold" text-anchor="middle">K</text></svg>`
export function draw(s: State, sel: Selection, layer: Layer, volume: number, unread: boolean) {
  const school = s.schools[s.player],
    topic = current(s, s.player),
    topicName = completed(s)
      ? 'Bilgelik Evi'
      : topic
        ? topics[topic].name
        : school.known.length === Object.keys(topics).length
          ? 'Bilgelik Evi'
          : 'Araştırma seç'
  const past = completed(s)
  const details =
    past ||
    (topic
      ? (school.progress[topic] ?? 0) +
        ' / ' +
        topics[topic].cost +
        ' · ' +
        turns(s, s.player, topic) +
        ' tur'
      : '+' + science(s, s.player) + ' bilgi / tur')
  const p = profiles[s.player],
    stock = s.stocks[s.player],
    net = income(s, s.player)
  const pop = s.cities.filter((c) => c.owner === s.player).reduce((a, c) => a + c.pop, 0)
  const season = ['İlkbahar', 'Yaz', 'Sonbahar', 'Kış'][(s.turn - 1) % 4]
  const year = yearOf(s)
  const weatherIcon = { clear: 'Sun', rain: 'CloudRain', sand: 'Wind' } as const
  return `<header id="bar">
  <div class="brand" lang="en">${logo}<div>Mesopotamia<small>Cradle of Empires</small></div></div>
  <div class="ledger">${([...goods, 'pop'] as const)
    .map(
      (
        k,
      ) => `<div title="${k === 'pop' ? 'Toplam nüfus' : resources[k] + ' · Tur başına ' + delta(net[k])}" class="commodity">
    ${gem(k)}<div><span>${k === 'pop' ? 'Nüfus' : resources[k]}</span><div>${k === 'pop' ? pop : stock[k]}${k !== 'pop' ? `<small class="${net[k] < 0 ? 'negative' : ''}">${delta(net[k])}</small>` : ''}</div></div>
   </div>`,
    )
    .join('')}</div>
  <div class="utility">${button('audio', volume ? 'Volume2' : 'VolumeX', 'Çevre sesleri', 22)}${button('settings', 'Settings', 'Ayarlar', 22)}${button('menu', 'Menu', 'Oyun menüsü · Esc', 23)}</div>
 </header>
 <div class="realm-controls"><button class="empire dark" data-do="palace" aria-label="Saray · Şehir yönetimi ve hazine" title="Saray · Şehir yönetimi ve hazine · M" style="--flag:${p.color}">
  ${portrait(s.scenario, s.player)}
  <div class="realm-ruler">${p.name}${icon('Crown', 17)}<small>${rulerName(s.scenario, s.player, p.ruler)}</small></div>${icon('ChevronDown', 18)}
 </button>
 <button class="scholars" data-do="academy" title="Bilgelik Evi · R" aria-label="Bilgelik Evi · ${topicName} · ${details}">
  ${icon('Library', 24)}<span><b>${topicName}</b><small>${details}</small></span>
  ${topic && !past ? `<i style="width:${(100 * (school.progress[topic] ?? 0)) / topics[topic].cost}%"></i>` : ''}
 </button></div>
 <nav class="shortcuts" aria-label="Devlet yönetimi">
  ${button('diplomacy', 'Scale', 'Diplomasi ve Ticaret · T', 24, 'dark')}
  ${button('cities', 'Castle', 'Şehirler · C', 23, 'dark')}
  ${button('units', 'Swords', 'Birlikler · B', 23, 'dark')}
  ${button('journal', 'ScrollText', 'Olay Günlüğü · G', 23, 'dark' + (unread ? ' unread' : ''))}
  ${button('help', 'CircleHelp', 'Nasıl oynanır? · H', 22, 'dark')}
 </nav>
 <button class="layer dark" data-do="layers" aria-label="Harita katmanları">${icon('Layers', 20)}${layer === 'normal' ? 'Katmanlar' : layers[layer][0]}${icon('ChevronDown', 15)}</button>
 <div id="selection">${selection(s, sel)}</div>
 ${s.scenario === 'collapse' ? crisisButton(s) : ''}
 <div class="lower">
   <div class="mini dark">
    <canvas id="atlas" width="504" height="272" aria-label="Küçük harita" title="Haritada gezin"></canvas><button data-do="home" title="Başkente dön · Home" class="north">${compass}</button>
   </div>
   <div class="camera">
   ${button('plus', 'Plus', 'Yaklaş · +', 19, 'dark')}
   ${button('minus', 'Minus', 'Uzaklaş · −', 19, 'dark')}
   ${button('locate', 'LocateFixed', 'Seçimi ortala', 19, 'dark')}
   </div>
   <div class="turnpanel dark">
    <button data-do="sky" class="date" title="Gök takvimi · F · ${season} · ${weathers[s.weather]}">${icon(weatherIcon[s.weather], 19)}<strong>${year > 0 ? 'MÖ ' + year : 'MS ' + (1 - year)}</strong><i></i><span>Tur ${s.turn}</span></button>
    ${past ? `<button data-do="results"><span>Sonuç</span>${icon('Trophy', 20)}</button>` : s.pending ? `<button class="petition" data-do="end" title="Bekleyen karar · Enter"><span>Karar Ver</span>${icon('Scroll', 23)}</button>` : `<button data-do="end" title="Turu bitir · Enter"><span>Turu Bitir</span>${icon('ChevronsRight', 27)}</button>`}
   </div>
 </div>`
}
