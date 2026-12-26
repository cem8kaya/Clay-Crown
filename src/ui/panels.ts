import type { Building, Cost, Resource, ShowPanel, Troop } from '../types'
import { showCouncil } from './council'
import { showEmbassy } from './embassy'
import { build, buildings, canAfford, profiles, resources } from '../engine'
import { recruit, troops } from '../simulation'
import { gem, icon, typeIcon, type Icon } from './icons'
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
const goods = Object.keys(resources) as Resource[]
const pill = (i: Icon, text: string) => `<span class="mp-pill">${icon(i, 15)} ${text}</span>`

export const showPanel: ShowPanel = (root, p, s, sel, actions, target) => {
  const me = s.player,
    nation = profiles[me],
    cash = s.stocks[me]
  const city = s.cities.find((c) => c.id === sel.city && c.owner === me)
  const stamp = p === 'help' ? 'Mesopotamia' : `${nation.name} · ${s.turn}. tur`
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
  if (p === 'build' || p === 'train') {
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
    const policy = [
      ...(s.stele ? [pill('Scale', 'Hukuk steli · +2 sadakat / tur')] : []),
      ...s.treaties
        .filter((t) => t.a === me || t.b === me)
        .map((t) => {
          const other = profiles[t.a === me ? t.b : t.a].name
          if (t.kind === 'alliance') return pill('ShieldCheck', other + ' · İttifak')
          if (t.kind === 'marriage') return pill('Heart', other + ' · Evlilik · +2 gümüş / tur')
          return pill('Crown', other + (t.a === me ? ' · Vasal' : ' · Hami'))
        }),
      ...s.truces
        .filter((t) => t.a === me || t.b === me)
        .map((t) =>
          pill(
            'Hourglass',
            profiles[t.a === me ? t.b : t.a].name + ' · Mütareke · ' + (t.until - s.turn) + ' tur',
          ),
        ),
    ]
    draw(
      'Olay günlüğü',
      stamp,
      'ScrollText',
      (policy.length
        ? `<section class="mp-policies"><h3>Yürürlükte</h3><div class="mp-stats">${policy.join('')}</div></section>`
        : '') +
        s.log
          .map(
            (e, i) => `
      ${s.log[i - 1]?.turn !== e.turn ? `<h3 class="mp-date">${e.turn}. tur</h3>` : ''}
      <p class="mp-entry">${e.text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')}</p>`,
          )
          .join(''),
    )
  } else if (p === 'diplomacy') {
    showEmbassy(root, s, actions, target)
  } else if (p === 'council') {
    showCouncil(root, s, actions)
  } else {
    const items: [Icon, string, string][] = [
      [
        'Crown',
        'Hanedanınızı kurun',
        'Yeni Oyun ekranından medeniyetinizi, zorluğu ve akın sıklığını seçin. On bir şehrin tümünü yöneterek kazanın. Son şehrinizi kaybederseniz oyun sona erer.',
      ],
      [
        'Save',
        'İlerlemenizi koruyun',
        'Her emir ve tur sonunda oyun otomatik kaydedilir. Esc ile oyun menüsünü açıp Oyunu Kaydet ile ayrı bir kayıt oluşturun. Kayıtlı Oyunlar üzerinden JSON dosyası indirebilir veya yükleyebilirsiniz.',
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
        'Handshake',
        'Tableti mühürleyin',
        'T ile diplomasiyi açın. Bir savunma ittifakı kurun veya Karum ortağınızla hanedan evliliği yapın. Savaşta ordunuzun toplam canı daha yüksekse ve bir düşman şehrinin savunmasına zarar verdiyseniz haraç ya da vasallık talep edebilirsiniz.',
      ],
      [
        'Scroll',
        'Halkı dinleyin',
        'Üçüncü turdan itibaren taşkın, kuraklık, lonca ve hukuk konularında karar verin. Haritaya dönerseniz Karar Ver düğmesiyle görüşmeyi yeniden açın. Sonuçları G ile günlükten okuyun.',
      ],
      [
        'Swords',
        'Ordunuzu yönetin',
        'Şehrinizde birlik eğitin. Birliği seçip hedef hücreye tıklayın. Başka bir devlete saldırmak için önce diplomasi üzerinden savaş ilan edin. Koçbaşıyla surları yıkın. Fetih için bitişik hücreden saldırın.',
      ],
      [
        'Landmark',
        'Nüfuzunuzu genişletin',
        'Ziggurat, tapınak ve arşiv yakın şehirlere kültür yayar. Sadakati sıfıra düşen şehir en güçlü kültüre katılır. Şehrinizde bir birlik tutarak el değiştirmesini önleyin.',
      ],
      [
        'Hourglass',
        'Turu bitirin',
        'Tur sonunda üretim, ticaret ve diğer devletlerin hamleleri gerçekleşir. Akınları açtıysanız Amurrulara ve Gutilere karşı sınırlarınızı koruyun. Gelişmeleri olay günlüğünden takip edin.',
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
