import type { Building, Cost, Nation, Resource, ShowPanel, Troop } from '../types'
import { relation } from '../types/hex'
import { build, buildings, cancelTrade, canAfford, profiles, resources, trade } from '../engine'
import { diplomacy, recruit, troops } from '../simulation'
import { gem, icon, seal, typeIcon, type Icon } from './icons'
import './panels.css'

const buildingArt: Record<Building, Icon> = {
  canal: 'Waves',
  granary: 'Wheat',
  archive: 'Library',
  foundry: 'Flame',
  wall: 'Castle',
  market: 'Store',
  ziggurat: 'Landmark',
  temple: 'Sun',
}
const nations = Object.keys(profiles) as Nation[]
const goods = Object.keys(resources) as Resource[]
const crest = (n: Nation) => `<span class="mp-crest" style="--realm:${profiles[n].color}">${seal(n)}</span>`
const pill = (i: Icon, text: string) => `<span class="mp-pill">${icon(i, 15)} ${text}</span>`

export const showPanel: ShowPanel = (root, p, s, sel, actions, target) => {
  const me = s.player,
    nation = profiles[me],
    cash = s.stocks[me]
  const city = s.cities.find((c) => c.id === sel.city && c.owner === me)
  const stamp = `${nation.name} · ${s.turn}. tur`
  const draw = (title: string, sub: string, motif: Icon, body: string) => {
    root.setAttribute('aria-label', title)
    root.innerHTML = `<section class="mp-panel mp-${p}">
      <header class="mp-head"><div class="mp-mark">${icon(motif, 27)}</div>
        <div><small>${sub}</small><h2>${title}</h2></div>
        <button class="mp-close" aria-label="Kapat">${icon('X', 19)}</button>
      </header><div class="mp-body">${body}</div></section>`
    root.querySelector<HTMLButtonElement>('.mp-close')!.onclick = () => actions.close()
    root.querySelectorAll<HTMLButtonElement>('[data-mp]').forEach((el) => {
      el.onclick = () => events[Number(el.dataset.mp)]()
    })
  }
  const events: (() => void)[] = []
  const click = (fn: () => void) => `data-mp="${events.push(fn) - 1}"`
  const button = (label: string, i: Icon, fn: () => void, style = '', disabled = false) =>
    `<button class="mp-btn ${style}" ${click(fn)} ${disabled ? 'disabled' : ''}>${icon(i, 17)}${label}</button>`
  function cost(c: Cost) {
    return `<div class="mp-price">${goods
      .filter((k) => c[k])
      .map((k) => {
        const t = `${c[k]} ${resources[k]} · Stokta ${cash[k]}`
        return `<span aria-label="${t}" title="${t}" class="${cash[k] < c[k]! ? 'mp-red' : ''}">${gem(k)}${c[k]}</span>`
      })
      .join('')}</div>`
  }
  if (p === 'nations') {
    const choose = (n: Nation) => {
      if (
        s.turn === 1 &&
        s.log.length <= 1 &&
        !s.units.some((u) => u.owner === me && u.moves !== troops[u.kind].moves)
      ) {
        actions.restart(n)
        return
      }
      draw(
        'Yeni oyun',
        profiles[n].name,
        'Crown',
        `<div class="mp-confirm">
        ${crest(n)}<h3>${profiles[n].name} ile başla</h3>
        <p>Mevcut oyundaki ilerlemeniz silinecek. İlk tura dönmek istiyor musunuz?</p>
        <div class="mp-actions">${button('Vazgeç', 'ArrowLeft', () => showPanel(root, p, s, sel, actions), 'mp-flat')}
        ${button('Yeni oyun', 'RotateCcw', () => actions.restart(n))}</div></div>`,
      )
    }
    draw(
      'Medeniyet seç',
      'Yeni oyun · MÖ 1792',
      'Crown',
      nations
        .map(
          (n) => `
      <button class="mp-row mp-nation" ${click(() => choose(n))}>
        ${crest(n)}<span class="mp-copy"><b>${profiles[n].name} <em>${profiles[n].ruler}</em></b>
        ${profiles[n].bonus}</span>
        ${me === n ? pill('Flag', 'Siz') : ''}${icon('ChevronRight', 18)}
      </button>`,
        )
        .join(''),
    )
  } else if (p === 'build' || p === 'train') {
    if (!city) {
      actions.close()
      return
    }
    if (p === 'build') {
      draw(
        'Yapı inşa et',
        city.name,
        'Hammer',
        (Object.keys(buildings) as Building[])
          .map((k) => {
            const b = buildings[k],
              has = city.buildings.includes(k)
            return `<div class="mp-row"><div class="mp-medal">${icon(buildingArt[k], 22)}</div>
        <div class="mp-copy"><h3>${b.name}</h3>${b.desc}</div>
        <div class="mp-side">${
          has
            ? pill('Check', 'İnşa edildi')
            : cost(b.cost) +
              button(
                'İnşa et',
                'Hammer',
                () => actions.dispatch(() => build(s, city, k)),
                '',
                !canAfford(cash, b.cost),
              )
        }</div></div>`
          })
          .join(''),
      )
    } else {
      draw(
        'Birlik eğit',
        city.name,
        'Swords',
        (Object.keys(troops) as Troop[])
          .map((k) => {
            const t = troops[k]
            return `<div class="mp-row"><div class="mp-medal">${icon(typeIcon[k], 23)}</div>
        <div class="mp-copy"><h3>${t.name}</h3>${t.desc}
        <div class="mp-stats">${pill('Sword', 'Saldırı ' + t.attack)}${pill('Shield', 'Savunma ' + t.defense)}
          ${pill('Crosshair', 'Menzil ' + t.range)}${pill('Footprints', 'Hareket ' + t.moves)}</div></div>
        <div class="mp-side">${cost(t.cost)}${button('Eğit', 'Swords', () => actions.dispatch(() => recruit(s, city, k)), '', !canAfford(cash, t.cost))}</div></div>`
          })
          .join('') + '<p class="mp-note">Her birlik tur başına 2 arpa tüketir.</p>',
      )
    }
  } else if (p === 'journal') {
    draw(
      'Olay günlüğü',
      stamp,
      'ScrollText',
      s.log
        .map(
          (e, i) => `
      ${s.log[i - 1]?.turn !== e.turn ? `<h3 class="mp-date">${e.turn}. tur</h3>` : ''}
      <p class="mp-entry">${e.text}</p>`,
        )
        .join(''),
    )
  } else if (p === 'diplomacy') {
    const rivals = nations.filter((n) => me !== n)
    const cities = (n: Nation) => s.cities.filter((c) => c.owner === n)
    const n = target && target !== me ? target : (rivals.find((r) => cities(r).length) ?? rivals[0])
    const ally = profiles[n]
    const rel = relation(s, me, n),
      owner = cities(n),
      army = s.units.filter((u) => u.owner === n)
    const r = s.routes.find((t) => (t.a === me && t.b === n) || (t.b === me && t.a === n))
    const state = (v: Nation) =>
      cities(v).length ? { peace: 'Barış', trade: 'Karum', war: 'Savaş' }[relation(s, me, v)] : 'Yıkıldı'
    const give = r ? (r.a === me ? r.give : r.get) : 'clay',
      get = r ? (r.a === me ? r.get : r.give) : 'tin'
    const field = (
      id: 'give' | 'get',
      k: Resource,
      source: Nation,
    ) => `<label>${id === 'give' ? 'Gönderilen' : 'Alınan'} · 3 / tur
      <span class="mp-select"><span>${gem(k)}</span><select id="mp-${id}" ${r ? 'disabled' : ''}>
        ${goods.map((g) => `<option value="${g}" ${k === g ? 'selected' : ''}>${resources[g]} (${s.stocks[source][g]})</option>`).join('')}
      </select></span></label>`
    const value = (id: string) => root.querySelector<HTMLSelectElement>('#mp-' + id)!.value as Resource
    function declare() {
      draw(
        'Savaş ilanı',
        nation.name + ' · ' + ally.name,
        'Swords',
        `<div class="mp-confirm">
        ${crest(n)}<h3>${ally.name} ile savaşa girilsin mi?</h3>
        <p>${r ? 'Karum antlaşmanız bozulacak. ' : ''}İki devlet artık birbirinin şehirlerine ve birliklerine saldırabilecek.</p>
        <div class="mp-actions">${button('Vazgeç', 'ArrowLeft', () => showPanel(root, p, s, sel, actions, n), 'mp-flat')}
          ${button('Savaş ilan et', 'Swords', () => actions.dispatch(() => diplomacy(s, me, n, 'war')), 'mp-danger')}</div></div>`,
      )
    }
    const barter = `<div class="mp-trade"><h3>Karum Antlaşması</h3>
      <p>${r ? (r.active ? 'Kervan yolda.' : 'Kervan stok bekliyor.') : 'İki ülke her tur üçer birim kaynak takas eder.'}
        Her seferde iki taraf da 2 gümüş kazanır.</p>
      <div class="mp-fields">${field('give', give, me)} ${icon('Route', 22)} ${field('get', get, n)}</div>
      ${
        r
          ? button('Antlaşmayı bitir', 'X', () => actions.dispatch(() => cancelTrade(s, me, n)), 'mp-flat')
          : button('Karum kur', 'Handshake', () =>
              actions.dispatch(() => trade(s, me, n, value('give'), value('get'))),
            )
      }</div>`
    draw(
      'Diplomasi ve ticaret',
      stamp,
      'Scale',
      `
      <nav class="mp-rivals">${rivals
        .map(
          (v) => `<button ${click(() => showPanel(root, p, s, sel, actions, v))} aria-pressed="${n === v}">
        ${crest(v)}<span>${profiles[v].name}<small>${state(v)}</small></span></button>`,
        )
        .join('')}</nav>
      <div class="mp-contact"><h3>${ally.ruler} · ${ally.name}</h3>
      ${pill('Castle', owner.length + ' şehir')} ${pill('Swords', army.length + ' birlik')}</div>
      ${
        owner.length === 0
          ? '<p>Bu devlet tüm şehirlerini yitirdi.</p>'
          : rel === 'war'
            ? `<div class="mp-trade"><h3>Savaş sürüyor</h3><p>Ticaret yapabilmek için önce barış imzalayın.</p>
          ${button('Barış yap', 'Handshake', () => actions.dispatch(() => diplomacy(s, me, n, 'peace')))}</div>`
            : barter +
              `<div class="mp-actions">${button('Savaş ilan et', 'Swords', declare, 'mp-danger')}</div>`
      }`,
    )
    root.querySelectorAll<HTMLSelectElement>('.mp-fields select').forEach((select) => {
      select.onchange = () => {
        select.previousElementSibling!.innerHTML = gem(select.value as Resource)
        const other = root.querySelector<HTMLSelectElement>(
          select.id === 'mp-give' ? '#mp-get' : '#mp-give',
        )!
        if (other.value === select.value) {
          other.value = goods.find((g) => g !== select.value)!
          other.previousElementSibling!.innerHTML = gem(other.value as Resource)
        }
      }
    })
  } else {
    const items: [Icon, string, string][] = [
      [
        'Crown',
        'Hanedanınızı kurun',
        'Sol üstteki devlet adından medeniyet seçebilirsiniz. On bir şehrin tümünü yöneterek kazanın. Son şehrinizi kaybederseniz oyun sona erer.',
      ],
      [
        'Map',
        'Haritada gezinin',
        'Haritayı sürükleyin veya WASD tuşlarını kullanın. Tekerlekle yakınlaşın. Q ve E ile bakış açısını değiştirin. Home başkenti ortalar. L katmanları, T diplomasiyi, B birlikleri, C şehirleri, G günlüğü açar.',
      ],
      [
        'Wheat',
        'Şehirleri besleyin',
        'Bir şehir seçip sulama kanalı inşa edin. Tuzlanma arttıkça verim düşer. Kanalı kapatarak toprağı dinlendirin. Dört turda bir nüfus artışı için en az 20 arpa biriktirin.',
      ],
      [
        'Scale',
        'Karum kurun',
        'Diplomasiden bir ticaret ortağı seçin. Kervanlar her tur iki şehir arasında üçer birim kaynak taşır. Kervan yollarını harita katmanlarından izleyin.',
      ],
      [
        'Swords',
        'Ordunuzu yönetin',
        'Şehrinizde birlik eğitin. Birliği seçip hedef hücreye tıklayın. Başka bir devlete saldırmak için önce diplomasi üzerinden savaş ilan edin. Koçbaşıyla surları yıkın. Fetih için bitişik hücreden saldırın. Esc ile seçimi kaldırın.',
      ],
      [
        'Landmark',
        'Nüfuzunuzu genişletin',
        'Ziggurat, tapınak ve arşiv yakın şehirlere kültür yayar. Sadakati sıfıra düşen şehir en güçlü kültüre katılır. Şehrinizde bir birlik tutarak el değiştirmesini önleyin.',
      ],
      [
        'Hourglass',
        'Turu bitirin',
        'Tur sonunda üretim, ticaret ve diğer devletlerin hamleleri gerçekleşir. Altı turda bir gelen Amurru ve Guti akınlarına karşı sınırlarınızı koruyun. Gelişmeleri olay günlüğünden takip edin.',
      ],
    ]
    draw(
      'Nasıl oynanır?',
      stamp,
      'BookOpen',
      items
        .map(
          ([i, h, t]) => `<div class="mp-row">
      <div class="mp-medal">${icon(i, 21)}</div><div class="mp-copy"><h3>${h}</h3>${t}</div>
    </div>`,
        )
        .join(''),
    )
  }
}
