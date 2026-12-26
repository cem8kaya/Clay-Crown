import type { State, UIActions } from '../types'
import { profiles } from '../engine'
import { science, renown } from '../engine/knowledge'
import { icon } from './icons'
import './academy.css'

export function schoolFrame(
  root: HTMLElement,
  s: State,
  actions: UIActions,
  page: 'tree' | 'laws' | 'sky' | 'culture',
  body: string,
) {
  const me = s.player,
    stats = s.schools[me]
  const self = page === 'tree' || page === 'culture'
  root.setAttribute('aria-label', 'Bilgelik Evi')
  root.innerHTML = `<section class="ak-panel">
    <header class="ak-head">
      <small>${profiles[me].name} · ${s.turn}. tur</small>
      <h2>Bilgelik Evi</h2>
      <div>${icon('BookOpen', 17)} +${science(s, me)} bilgi / tur <i></i> ${icon('Landmark', 17)} ${stats.prestige} itibar (+${renown(s, me)})</div>
      <button class="mp-close" aria-label="Kapat">${icon('X', 19)}</button>
    </header>
    <nav class="ak-tabs" aria-label="Bilgelik Evi">
      <button data-academy="tree" ${self ? '' : 'data-do="academy"'} aria-pressed="${page === 'tree'}">${icon('Library', 19)}Araştırma</button>
      <button data-do="laws" aria-pressed="${page === 'laws'}">${icon('Scale', 19)}Yasalar</button>
      <button data-do="sky" aria-pressed="${page === 'sky'}">${icon('Calendar', 18)}Takvim</button>
      <button data-academy="culture" ${self ? '' : 'data-do="standings"'} aria-pressed="${page === 'culture'}">${icon('Trophy', 18)}Kültürel zafer</button>
    </nav>
    <div class="ak-body">${body}</div>
 </section>`
  root.querySelector<HTMLButtonElement>('.mp-close')!.onclick = actions.close
}
