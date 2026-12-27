import { yearOf } from '../engine/collapse'
import { decision, decide } from '../engine/decisions'
import type { State, UIActions, DecisionKind } from '../types'
import { icon, type Icon } from './icons'
import './council.css'

// Row in the atlas, horizontal focal point on portrait screens, choice glyphs.
const scenes: Record<DecisionKind, [number, number, Icon[]]> = {
  flood: [0, 72, ['Hammer', 'Sailboat', 'Footprints']],
  drought: [1, 21, ['Droplets', 'Wheat', 'Hourglass']],
  guild: [2, 31, ['Handshake', 'Pickaxe', 'Coins']],
  stele: [3, 40, ['Scale', 'Wheat', 'Calendar']],
}

export function showCouncil(root: HTMLElement, s: State, actions: UIActions) {
  const event = decision(s)
  if (!event || !s.pending) return
  const city = s.cities.find((c) => c.id === s.pending!.city)!
  const [row, focus, choices] = scenes[s.pending.kind]
  const year = yearOf(s)
  const date = year > 0 ? 'MÖ ' + year : 'MS ' + (1 - year)
  root.setAttribute('aria-label', event.title)
  root.innerHTML = `<section class="petition-panel">
  <div class="petition-art" style="--row:${row};--focus:${focus}%">
   <button type="button" data-defer aria-label="Haritaya dön" title="Haritaya dön">${icon('X', 20)}</button>
  </div>
  <div class="petition-sheet">
    <div class="petition-meta">${city.name} <i></i> ${date} <i></i> ${s.turn}. tur</div>
    <h2>${event.title}</h2>
    <p>${event.story}</p>
    <div class="petition-choices">
     ${event.options
       .map(
         (o, i) => `<button type="button" data-choice="${i}" ${o.disabled ? 'disabled' : ''}>
       <span class="petition-symbol">${icon(choices[i], 23)}</span>
       <span><strong>${o.label}</strong><small>${o.effect}</small>${o.disabled ? `<em>${o.disabled}</em>` : ''}</span>
       ${icon(o.disabled ? 'CircleAlert' : 'ChevronRight', 20)}
     </button>`,
       )
       .join('')}
    </div>
    <button type="button" data-defer>${icon('Map', 16)} Haritayı incele</button>
  </div>
 </section>`
  root.querySelectorAll<HTMLButtonElement>('[data-defer]').forEach((el) => (el.onclick = actions.close))
  root.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((el) => {
    el.onclick = () => actions.dispatch(() => decide(s, Number(el.dataset.choice)))
  })
}
