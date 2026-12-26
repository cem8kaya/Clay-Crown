import {
  createElement,
  type IconNode,
  Volume2,
  VolumeX,
  Settings,
  ChevronDown,
  Landmark,
  BookOpen,
  ScrollText,
  Hammer,
  Swords,
  Handshake,
  X,
  Layers,
  Plus,
  Minus,
  LocateFixed,
  ChevronRight,
  Shield,
  Heart,
  Users,
  Wheat,
  Droplets,
  Sun,
  Castle,
  Flag,
  Pickaxe,
  Footprints,
  Crosshair,
  Trophy,
  Bell,
  ArrowUpDown,
  Mountain,
  MapPin,
  Route,
  Construction,
  Menu,
  House,
  Upload,
  Play,
  Save,
  Trash2,
  Download,
  Info,
  CircleHelp,
  Check,
  ArrowLeft,
  CircleAlert,
  Wind,
  CloudRain,
  Grid2x2,
  Focus,
  Tent,
  ShieldHalf,
  Store,
  Calendar,
  Compass,
  Crown,
  BicepsFlexed,
  Move,
  Coins,
  Sailboat,
  Map as MapIcon,
  BowArrow,
  Sword,
  Flame,
  Scale,
  Hourglass,
  ChevronUp,
  ChevronsRight,
  List,
  Undo2,
  NotebookText,
  Sparkles,
  Scroll,
  Leaf,
  RotateCcw,
  Bird,
  Target,
  Dices,
  FlagTriangleRight,
  ShieldCheck,
  Waves,
  Factory,
  LandPlot,
  Drama,
  Library,
  Warehouse,
} from 'lucide'
import type { Resource, Side, Troop } from '../types'

const icons = {
  Volume2,
  VolumeX,
  Settings,
  ChevronDown,
  Landmark,
  BookOpen,
  ScrollText,
  Hammer,
  Swords,
  Handshake,
  X,
  Layers,
  Plus,
  Minus,
  LocateFixed,
  ChevronRight,
  Shield,
  Heart,
  Users,
  Wheat,
  Droplets,
  Sun,
  Castle,
  Flag,
  Pickaxe,
  Footprints,
  Crosshair,
  Trophy,
  Bell,
  ArrowUpDown,
  Mountain,
  MapPin,
  Route,
  Construction,
  Menu,
  House,
  Upload,
  Play,
  Save,
  Trash2,
  Download,
  Info,
  CircleHelp,
  Check,
  ArrowLeft,
  CircleAlert,
  Wind,
  CloudRain,
  Grid2x2,
  Focus,
  Tent,
  ShieldHalf,
  Store,
  Calendar,
  Compass,
  Crown,
  BicepsFlexed,
  Move,
  Coins,
  Sailboat,
  Map: MapIcon,
  BowArrow,
  Sword,
  Flame,
  Scale,
  Hourglass,
  ChevronUp,
  ChevronsRight,
  List,
  Undo2,
  NotebookText,
  Sparkles,
  Scroll,
  Leaf,
  RotateCcw,
  Bird,
  Target,
  Dices,
  FlagTriangleRight,
  ShieldCheck,
  Waves,
  Factory,
  LandPlot,
  Drama,
  Library,
  Warehouse,
}
export type Icon = keyof typeof icons
export const typeIcon: Record<Troop, Icon> = {
  spear: 'Sword',
  archer: 'BowArrow',
  chariot: 'ShieldHalf',
  ram: 'Hammer',
}
const cache = new Map<string, string>()
export function icon(key: Icon, size = 20) {
  const id = key + size
  if (!cache.has(id))
    cache.set(
      id,
      createElement(icons[key] as IconNode, {
        width: size,
        height: size,
        'aria-hidden': 'true',
        'stroke-width': 1.8,
      }).outerHTML,
    )
  return cache.get(id)!
}
function vector(content: string, view = '0 0 48 48', cl = 'gem') {
  return `<svg class="${cl}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="${view}" fill="currentColor">${content}</svg>`
}
export const star =
  Array.from(
    { length: 8 },
    (_, i) =>
      `<g transform="rotate(${i * 45} 24 24)"><path d="M24 1L29 17L24 22L19 17Z"/><path d="M24 2L24 21L29 17Z" fill="#956129"/><path d="M30 8L29.5 15L34 10L30 17L33 12L31 18L30 18L28 16Z"/></g>`,
  ).join('') +
  '<circle cx="24" cy="24" r="7.3" fill="#9d6c34" stroke="currentColor" stroke-width="1.8"/><circle cx="24" cy="24" r="4"/>'
const wing = `<path d="M37 17Q21 11 3 14Q6 17 12 17L35 22ZM36 23L9 18Q12 22 20 23L35 27ZM36 28L16 24Q19 28 26 29L38 32ZM39 33L23 30Q27 34 34 35L40 36Z"/><path d="M38 38L30 48L40 45L44 38L43 47L50 51V38Z"/>`
export const logo = vector(
  `${wing}<g transform="translate(100) scale(-1 1)">${wing}</g><g transform="translate(30 3) scale(.83)"><circle fill="#32251b" stroke="currentColor" stroke-width="2" cx="24" cy="24" r="24"/>${star}</g>`,
  '0 0 100 53',
  'logo',
)
export function seal(civ: Side) {
  return vector(
    {
      babylon: star,
      assyria: `<g transform="translate(0 10) scale(.48)">${wing}<g transform="translate(100) scale(-1 1)">${wing}</g></g><circle cx="24" cy="21" r="8" stroke="currentColor" stroke-width="3" fill="none"/><circle cx="24" cy="21" r="4"/><path d="M21 30L18 41H30L27 30Z"/>`,
      hatti:
        '<g stroke="currentColor" stroke-width="3" fill="none"><circle cx="24" cy="21" r="15"/><circle cx="24" cy="21" r="11"/><path d="M24 9V33M12 21H36M15 12L33 30M15 30L33 12M20 36L16 44M28 36L32 44"/></g>',
      egypt:
        '<path d="M24 5C14 5 10 16 24 24C38 16 34 5 24 5ZM9 24H39M24 24V44" stroke="currentColor" fill="none" stroke-width="5"/>',
      elam: '<path d="M23 3L16 16L23 34L30 16ZM11 11L4 10L8 25L21 36ZM36 11L43 10L39 25L26 36ZM4 26L7 35L23 39L40 35L44 26L24 38ZM11 39L23 45L37 39L24 41Z"/>',
      raider: '<path d="M4 5L11 7L41 41L37 44ZM44 5L37 7L7 41L11 44Z"/>',
    }[civ],
    '0 0 48 48',
    'seal',
  )
}

const ear = `<path d="M23 10L22 46" fill="none" stroke="#edb345" stroke-width="2"/>
<path d="M23 13Q17 8 23 1Q29 8 23 13" fill="#fff3a5"/>
${[0, 1, 2, 3].map((n) => `<g transform="translate(0 ${n * 5.6})"><path d="M22 18Q14 17 15 8L21 13Z" fill="#fadc75"/><path d="M24 18Q30 17 31 8L25 12Z" fill="#edb646"/><path d="M16 12L22 17M26 14L29 12" stroke="#ffefb0" stroke-width="1.1"/></g>`).join('')}`
const ingot = (x: number, y: number, tin: boolean) =>
  `<g transform="translate(${x} ${y})"><path d="M1 10L3 4L17 0L27 4L28 10L11 16Z" fill="${tin ? '#6e879b' : '#ad4b2c'}"/><path d="M3 4L17 0L27 4L11 10Z" fill="${tin ? '#cddce3' : '#ffa263'}"/><path d="M3 4L11 10V16L1 10Z" fill="${tin ? '#8faabd' : '#db6833'}"/><path d="M4 4L11 9L25 4M11 9L11 14" stroke="${tin ? '#eff5ff' : '#ffca80'}" stroke-width="1.3" fill="none"/></g>`
const log = (x: number, y: number) =>
  `<g transform="translate(${x} ${y})"><path d="M-3 -6L21 -17Q28 -17 29 -7L4 6" fill="#986034"/><path d="M0 -4L24 -15M3 0L27 -12" stroke="#c3874c" stroke-width="2"/><path d="M4 4L28 -8" stroke="#63391f" stroke-width="3"/><ellipse fill="#e6b06e" stroke="#6a4020" rx="6" ry="7"/><ellipse fill="none" stroke="#a27140" rx="3.7" ry="4.6"/></g>`
const coin = (x: number, y: number) =>
  `<g transform="translate(${x} ${y})"><ellipse cy="3" rx="12" ry="6" fill="#858892"/><path d="M-10 4L-1 7L5 6" stroke="#c0bcb1" stroke-width="2"/><ellipse rx="12" ry="6" fill="#ddd9d3" stroke="#aaaeb4"/><ellipse rx="8" ry="3.5" fill="#b2b2b4" stroke="#fff4dc"/><path d="M0 -2L5 1L-2 2Z" fill="#fdf5e7"/></g>`
const resources: Record<Resource | 'pop' | 'salt' | 'culture' | 'loyalty', string> = {
  barley: `<g transform="rotate(-9 23 42) translate(-6 6) scale(.88)">${ear}</g><g transform="rotate(27 22 23)">${ear}</g>`,
  wood: log(8, 35) + log(21, 40) + log(14, 27),
  copper: ingot(2, 22, false) + ingot(16, 27, false) + ingot(9, 13, false),
  tin: ingot(2, 22, true) + ingot(16, 27, true) + ingot(9, 13, true),
  clay: `<g fill="#c5623b" stroke="#692f1f" stroke-linejoin="round"><path d="M3 21L28 14L45 20V35L20 43L3 36Z"/><path d="M3 28L20 35L45 27M3 21L20 27L45 20M20 27V43M11 25V31M31 32V39M37 22V29" fill="none"/><path d="M3 21L28 14L45 20L20 27Z" fill="#eb9360"/><path d="M3 14L23 8L36 13V20L16 26L3 21Z" fill="#bd5738"/><path d="M3 14L23 8L36 13L16 19Z" fill="#ffa875"/><path d="M16 19V26"/></g><path d="M4 14L16 19L35 13M4 28L20 34L44 27" fill="none" stroke="#ffbf80" stroke-width="1.5"/>`,
  silver:
    coin(16, 35) +
    coin(16, 30) +
    coin(16, 25) +
    coin(16, 20) +
    coin(16, 15) +
    coin(32, 36) +
    coin(32, 31) +
    coin(32, 26),
  pop: `<path d="M4 36Q4 24 15 24Q26 24 26 36Z" fill="#bb9461"/><circle cx="15" cy="17" r="6" fill="#ddb97e"/><path d="M15 41Q15 25 30 25Q44 25 44 41Z" fill="#ead4a0"/><circle cx="30" cy="15" r="8" fill="#f8e1ac"/><path d="M30 27L37 29L39 40H28Z" fill="#c79f63"/>`,
  salt: '<path d="M2 37L10 20L18 24L24 7L35 31L40 21L46 37L21 43Z" fill="#f8f3e5" stroke="#8b806a"/><path d="M24 7L35 31L22 42L27 28ZM10 20L18 24L14 36ZM40 21L46 37L38 38Z" fill="#ada799"/>',
  culture:
    '<path d="M6 12L24 2L42 12V16H6ZM10 18H17V35H10ZM21 18H27V35H21ZM31 18H38V35H31ZM5 37H43V43H5Z" fill="#845587"/>',
  loyalty:
    '<path d="M24 3L42 9V22Q42 34 24 45Q6 34 6 22V9Z" fill="#54835e" stroke="#2d5736" stroke-width="2"/><path d="M24 6L39 11V21Q39 33 24 41Z" fill="#386344"/><path d="M14 21L21 28L34 14" fill="none" stroke="#f6de8d" stroke-width="4"/>',
}
export const gem = (name: keyof typeof resources) => vector(resources[name])
