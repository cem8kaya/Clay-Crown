import type { Material, Object3D, Vector3, Scene } from 'three'
export type Resource = 'barley' | 'clay' | 'copper' | 'tin' | 'wood' | 'silver'
export type Stock = Record<Resource, number>
export type Cost = Partial<Stock>
export type Nation = 'babylon' | 'assyria' | 'hatti' | 'egypt' | 'elam'
export type Side = Nation | 'raider'
export type Biome = 'plain' | 'desert' | 'steppe' | 'mountain' | 'marsh' | 'sea'
export type Building =
  | 'canal'
  | 'granary'
  | 'archive'
  | 'foundry'
  | 'wall'
  | 'market'
  | 'ziggurat'
  | 'temple'
export type Troop = 'spear' | 'chariot' | 'archer' | 'ram'
export type Relation = 'peace' | 'war' | 'trade'
export type Layer = 'normal' | 'culture' | 'trade' | 'salt'
export type Weather = 'clear' | 'rain' | 'sand'
export type Sfx = 'step' | 'wheel' | 'splash' | 'battle' | 'arrow' | 'build'
export interface Tile {
  id: number
  q: number
  r: number
  x: number
  z: number
  y: number
  biome: Biome
  river: boolean
  resource?: Resource
  neighbors: number[]
}
export interface MapData {
  tiles: Tile[]
  rivers: { name: string; points: [number, number][]; width: number }[]
}
export interface Profile {
  name: string
  ruler: string
  color: string
  bonus: string
}
export type District = 'gardens' | 'bazaar' | 'barracks' | 'library'
export interface Project {
  kind: District
  remaining: number
}
export interface City {
  district?: District
  project?: Project
  id: string
  name: string
  owner: Nation
  capital: boolean
  tile: number
  pop: number
  loyalty: number
  salt: number
  hp: number
  buildings: Building[]
  irrigating: boolean
}
export interface Unit {
  fortified?: boolean
  id: string
  owner: Side
  kind: Troop
  tile: number
  hp: number
  moves: number
}
export interface Route {
  a: Nation
  b: Nation
  give: Resource
  get: Resource
  from: string
  to: string
  active: boolean
}
export type Difficulty = 'easy' | 'normal' | 'hard'
export type Scenario = 'classic' | 'collapse'
export type Aid = 'grain' | 'arms' | 'silver'
export type Strategy = 'legacy' | 'rulers'
export interface Doctrine {
  title: string
  summary: string
}
export interface MapInput {
  tap(x: number, y: number): void
  hover(x: number, y: number): void
  leave(): void
  pan(dx: number, dy: number): void
  tilt(dy: number): void
  zoom(ratio: number, x: number, y: number): void
  enabled(): boolean
}
export interface Rules {
  scenario?: Scenario
  strategy?: Strategy
  cultureVictory?: boolean
  difficulty: Difficulty
  raidPeriod: 0 | 4 | 6
}
export interface Pose {
  x: number
  z: number
  span: number
  tilt: number
}
export type TreatyKind = 'alliance' | 'marriage' | 'vassal'
export type Proposal = TreatyKind | 'tribute'
export interface Treaty {
  kind: TreatyKind
  a: Nation // suzerain for a vassal treaty
  b: Nation // tribute payer for a vassal treaty
  turn: number
}
export type DecisionKind = 'flood' | 'drought' | 'guild' | 'stele'
export interface Petition {
  kind: DecisionKind
  city: string
}
export interface DecisionOption {
  label: string
  effect: string
  disabled?: string
}
export interface Decision {
  title: string
  story: string
  options: DecisionOption[]
}
export interface Offer {
  label: string
  terms: string
  disabled?: string
}
export type Tech =
  | 'bronze'
  | 'siege'
  | 'iron'
  | 'drainage'
  | 'astronomy'
  | 'calendar'
  | 'writing'
  | 'code'
  | 'epic'
export type Law = 'granaries' | 'courts' | 'tariffs'
export interface School {
  goal: Tech | null
  progress: Partial<Record<Tech, number>>
  known: Tech[]
  prestige: number
  law: Law | null
  lawTurn: number
}
export interface Topic {
  name: string
  effect: string
  cost: number
  requires: Tech | null
}
export interface State extends Rules {
  scenario: Scenario
  strategy: Strategy
  aiDistricts: boolean
  aid: [Aid | null, Aid | null, Aid | null]
  cultureVictory: boolean
  schools: Record<Nation, School>
  culturalWinner: Nation | null
  treaties: Treaty[]
  truces: { a: Nation; b: Nation; until: number }[]
  pending: Petition | null
  stele: boolean
  map: MapData
  turn: number
  player: Nation
  cities: City[]
  units: Unit[]
  stocks: Record<Nation, Stock>
  routes: Route[]
  relations: Record<string, Relation>
  log: { turn: number; text: string }[]
  weather: Weather
  serial: number
}
export interface Info {
  name: string
  desc: string
  cost: Cost
}
export interface Stats extends Info {
  attack: number
  defense: number
  range: number
  moves: number
}
export interface BattleEvent {
  from: number
  to: number
  kind: Troop
  attacker: Side
  defender: Side
  target: Troop | 'city'
  hit: number
  reply: number
  attackerHP: number
  defenderHP: number
  outcome: 'hit' | 'capture' | 'rout' | 'plunder'
  modifiers: string[]
}
export interface Result {
  ok: boolean
  msg: string
  sfx?: Sfx
  battle?: BattleEvent
}
export interface Selection {
  city?: string
  unit?: string
  tile?: number
}
export interface CameraInfo {
  x: number
  z: number
  zoom: number
  width: number
  height: number
} // zoom 0 far to 1 close, width/height world units
export interface World {
  battle(event: BattleEvent): void
  sync(
    s: State,
    selection: Selection,
    layer: Layer,
    grid: boolean,
    reachable: number[],
    path: number[],
  ): void
  focus(tile: number, instant?: boolean): void
  zoom(direction: number): void
  tilt(direction: number): void
  projectPoint(x: number, y: number, z: number): { x: number; y: number; visible: boolean }
  project(tile: number, height?: number): { x: number; y: number; visible: boolean } // pixels from screen origin; height above tile
  camera(): CameraInfo
  pose(): Pose
  restore(pose: Pose): void
  pause(value: boolean): void
}
export interface Materials {
  terrain: Material
  sea: Material
  river: Material
  sky: Object3D
  update(time: number, sun: Vector3, target: Vector3): void
}
export type MakeMaterials = (scene: Scene) => Materials
export interface Sound {
  start(): void
  volume(v: number): void
  play(s: Sfx): void
  update(s: State, cam: CameraInfo): void
}
export interface UIActions {
  dispatch(fn: () => Result): void
  select(sel: Selection, focus?: boolean): void
  close(): void
}
export type Panel =
  | 'palace'
  | 'crisis'
  | 'build'
  | 'train'
  | 'diplomacy'
  | 'journal'
  | 'help'
  | 'council'
  | 'academy'
  | 'laws'
  | 'standings'
  | 'sky'
export type ShowPanel = (
  root: HTMLElement,
  p: Panel,
  s: State,
  sel: Selection,
  actions: UIActions,
  target?: Nation,
) => void
