import { crisisOutcome, deliveries, finalTurn, yearOf } from '../engine/collapse'
import type { State, UIActions, Law, Weather } from '../types'
import { hasTech, laws, threshold } from '../types/knowledge'
import { enact, archives } from '../engine/knowledge'
import { profiles } from '../engine'
import { weatherAt } from '../simulation'
import { completed } from '../session/archive'
import { icon, seal, type Icon } from './icons'
import { schoolFrame } from './schoolFrame'
import './laws.css'

export function showLaws(root: HTMLElement, s: State, actions: UIActions) {
  const me = s.player,
    school = s.schools[me]
  const unlock = hasTech(s, me, 'code'),
    ready = school.lawTurn ? school.lawTurn + 4 : 0
  const locked = !unlock || ready > s.turn || Boolean(completed(s))
  const count = s.cities.filter((c) => c.owner === me).length
  const symbols: Record<Law, Icon> = { granaries: 'Wheat', courts: 'Scale', tariffs: 'Coins' }
  const total: Record<Law, string> = {
    granaries: `+${count * 4} arpa · −${count} gümüş`,
    courts: `−${count} gümüş`,
    tariffs: `+${count * 2} gümüş`,
  }
  const hint = !unlock
    ? 'Yasa ilan edebilmek için Yazılı hukuk araştırmasını tamamlayın.'
    : ready > s.turn
      ? `Yeni bir yasayı ${ready}. turda ilan edebilirsiniz.`
      : 'Tek yasa yürürlükte kalır. Kararınızı dört tur sonra değiştirebilirsiniz.'
  const description: Record<Law, string> = {
    granaries: 'Hasadın bir bölümü halkın ambarlarına ayrılsın.',
    courts: 'Her kentte halkın davalarını dinleyen bir yargıç bulunsun.',
    tariffs: 'Pazar kapısından geçen tüccar saraya pay versin.',
  }
  const choices = (Object.keys(laws) as Law[])
    .map((k) => {
      const active = school.law === k
      return `<article class="law-choice ${active ? 'law-enacted' : ''}">
    <i>${icon(symbols[k], 29)}</i>
    <div><h3>${laws[k].name}${active ? ' · Yürürlükte' : ''}</h3><em>${description[k]}</em>
    <p>${laws[k].effect}</p><small>${count} şehirde bütçe etkisi · ${total[k]}</small></div>
    <button data-law="${k}" class="mp-btn ${active ? 'mp-flat' : ''}" ${locked ? 'disabled' : ''}>${active ? 'Kaldır' : 'İlan et'}</button>
   </article>`
    })
    .join('')
  schoolFrame(
    root,
    s,
    actions,
    'laws',
    `<div class="ak-aim">${icon('Scale', 27)}<div><h3>Kraliyet yasaları</h3><p>${hint}</p></div>
   ${unlock ? '' : '<button data-do="academy">Araştırmalar</button>'}</div>
   <div class="law-list">${choices}</div>
   <p class="ak-source">${icon('Landmark', 17)}${s.stele ? 'Hukuk steli yürürlükte. Tüm şehirler her tur ayrıca +2 sadakat kazanır.' : 'Hukuk steli ayrı bir karardır. İlk kez 12. turda görüşülür.'}</p>`,
  )
  root.querySelectorAll<HTMLButtonElement>('[data-law]').forEach((btn) => {
    const law = btn.dataset.law as Law
    btn.onclick = () => actions.dispatch(() => enact(s, school.law === law ? null : law))
  })
}

const weather: Record<Weather, [Icon, string]> = {
  clear: ['Sun', 'Açık hava'],
  rain: ['CloudRain', 'Yağmur'],
  sand: ['Wind', 'Kum fırtınası'],
}
const seasons = ['İlkbahar', 'Yaz', 'Sonbahar', 'Kış']

function wheel(index: number) {
  const ticks = Array.from(
    { length: 60 },
    (_, i) =>
      `<path transform="rotate(${i * 6})" d="M0 -88V${i % 5 === 0 ? -73 : -81}" stroke-width="${i % 5 === 0 ? 2 : 1}"/>`,
  ).join('')
  const rays = Array.from(
    { length: 8 },
    (_, i) => `<path d="M0 -43L7 -8L0 -14L-7 -8Z" transform="rotate(${i * 45})" />`,
  ).join('')
  return `<svg class="season-wheel" aria-hidden="true" viewBox="-100 -100 200 200">
 <circle r="96" fill="#142942" stroke="#bb8338" stroke-width="4"/><circle r="90" fill="none" stroke="#dbb271"/>
 <g stroke="#e0b977">${ticks}</g>
 <circle r="70" fill="#213956" stroke="#dab475"/>
 <g fill="#d8b57a">${rays}</g>
 <g fill="#fae5b2" font-family="Alegreya" font-size="15" text-anchor="middle"><text y="-51">0°</text><text x="54" y="5">90°</text><text y="60">180°</text><text x="-54" y="5">270°</text></g>
 <g transform="rotate(${index * 90})"><path fill="#ffca64" d="M0 -89L-6 -72H6Z"/><path d="M0 -46L-6 16H6Z" fill="#ffda91"/></g>
 <circle r="8" fill="#8c4322" stroke="#ffda91" stroke-width="2"/></svg>`
}

export function showSky(root: HTMLElement, s: State, actions: UIActions) {
  const studied = hasTech(s, s.player, 'astronomy'),
    harvest = hasTech(s, s.player, 'calendar')
  function render(offset: number) {
    const t = s.turn + offset,
      year = yearOf(s, t),
      idx = (t - 1) % 4
    const angle = 90 * idx,
      sixties = Math.floor(angle / 60),
      rest = angle % 60
    const forecast = (i: number): Weather => (i === 0 ? s.weather : weatherAt(s.turn + i))
    const cards = [0, 1, 2, 3]
      .map((i) => {
        const known = i === 0 || studied,
          [glyph, label] = weather[forecast(i)]
        return `<button data-season="${i}" aria-pressed="${i === offset}">
    <small>${i === 0 ? 'Bu tur' : s.turn + i + '. tur'}</small>
    ${icon(known ? glyph : 'Hourglass', 26)}
    <strong>${seasons[(s.turn + i - 1) % 4]}</strong><span>${known ? label : 'Bilinmiyor'}</span></button>`
      })
      .join('')
    const effect = {
      rain: 'Yağmur tarlalardan 4 puan tuz yıkar. Hasada 2 arpa katar.',
      clear: 'Açık havada hasat ve tuzlanma olağan seyrinde.',
      sand:
        'Tarlalarda 2 ek tuz birikir. ' +
        (harvest ? 'Takvim sayesinde hasat korunur.' : 'Fırtına hasadı 3 arpa azaltır.'),
    }[forecast(offset)]
    schoolFrame(
      root,
      s,
      actions,
      'sky',
      `<div class="ak-aim">${icon('Calendar', 26)}<div><h3>Gök takvimi</h3>
    <p>${studied ? 'Yıldızları izleyerek gelecek üç mevsimin havasını önceden görebilirsiniz.' : 'Altmışlık astronomi ile üç tur öncesinden hava tahmini yapabilirsiniz.'}</p></div></div>
    <div class="ak-forecast">${cards}</div>
    <div class="sky-details">${wheel(idx)}<div>
    <h3>${seasons[idx]} · ${year > 0 ? 'MÖ ' + year : 'MS ' + (1 - year)}</h3>
    <p>${offset === 0 || studied ? effect : 'Bu mevsimin hava tahmini için Altmışlık astronomi araştırmasını tamamlayın.'}</p>
    <div class="sky-math">${angle}° = ${sixties} × 60 + ${rest} <span>${sixties} | ${String(rest).padStart(2, '0')}</span></div>
    <p>Yılın çemberinde her mevsim 90° sürer. Altmışlık gösterimde soldaki sayı altmışları, sağdaki birleri sayar.</p></div></div>
    <p class="ak-source">${icon('Wheat', 17)}${harvest ? 'Hasat takvimi her şehirde +3 arpa sağlar ve fırtınanın hasat kaybını önler.' : 'Hasat takvimini araştırarak şehir başına 3 arpa kazanın ve hasadı fırtınadan koruyun.'}</p>`,
    )
    root.querySelectorAll<HTMLButtonElement>('[data-season]').forEach(
      (btn) =>
        (btn.onclick = () => {
          const scroll = root.querySelector('.ak-body')!.scrollTop
          render(Number(btn.dataset.season))
          root.querySelector('.ak-body')!.scrollTop = scroll
          root
            .querySelector<HTMLButtonElement>(`[data-season="${btn.dataset.season}"]`)
            ?.focus({ preventScroll: true })
        }),
    )
  }
  render(0)
}

export function showOutcome(root: HTMLElement, s: State, actions: UIActions) {
  const winner = s.culturalWinner,
    me = s.player
  const outcome = crisisOutcome(s)
  const won = outcome
    ? s.turn === finalTurn && s.cities.some((c) => c.owner === me)
    : winner
      ? winner === me
      : s.cities.every((c) => c.owner === me)
  const title = outcome
    ? outcome
    : winner
      ? won
        ? 'Kültürel zafer'
        : 'Kültürel yenilgi'
      : won
        ? 'İmparatorluk kuruldu'
        : 'Hanedanın sonu'
  const lead = outcome
    ? won
      ? 'Kıyılara yardım ulaştı. Hanedanınız 18 mevsim boyunca ayakta kaldı.'
      : s.cities.some((c) => c.owner === me)
        ? 'İki çıkarma öncesinde yardım ulaşmadı. Kıyıdaki müttefikleriniz dağıldı.'
        : 'Son şehriniz düştü.'
    : winner
      ? profiles[winner].name + ' yazıcılarının destanları bütün ülkelere yayıldı.'
      : profiles[me].name + (won ? ' tüm şehirleri birleştirdi.' : ' son şehrini kaybetti.')
  const ruler = winner ?? me
  root.setAttribute('aria-label', title)
  root.innerHTML = `<section class="ak-panel outcome ${outcome ? 'sea-end' : ''}"><div class="ak-head"><small>${s.turn}. tur · ${profiles[ruler].name}</small>
  <h2>${title}</h2><div>${icon(won ? 'Trophy' : 'Flag', 19)} Sefer sona erdi</div></div>
 <div class="ak-body"><div class="out-seal" style="--realm:${profiles[ruler].color}">${seal(ruler)}</div>
 <p>${lead}</p>
 ${outcome ? `<div class="out-stats"><span>${icon('Calendar')} ${s.turn - 1} mevsim</span><span>${icon('Sailboat')} ${deliveries(s)} sevkiyat</span><span>${icon('Castle')} ${s.cities.filter((c) => c.owner === me).length} şehir</span></div>` : ''}
 ${winner ? `<div class="out-stats"><span>${icon('Landmark')} ${s.schools[winner].prestige} / ${threshold} itibar</span><span>${icon('Library')} ${archives(s, winner)} arşiv</span><span>${icon('Scroll')} Destan geleneği</span></div>` : ''}
 <div class="out-buttons"><button class="mp-btn mp-flat" data-map>Haritaya dön</button><button class="mp-btn" data-do="menu">Oyun menüsü</button><button class="mp-btn" data-do="nations">Yeni oyun</button></div></div></section>`
  root.querySelector<HTMLButtonElement>('[data-map]')!.onclick = actions.close
}
