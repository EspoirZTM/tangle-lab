import { create } from 'zustand'
import { presets, forward } from './space'
import { enumerate, valid, ascii, type Rule } from './plane'
import cases from './cases.json'
export const tabs = ['自由实验台', '平面构型', '连通性', '构型空间', '创意工坊', '资料库', '探索故事']
export const defaults = {
  page: 0,
  chapter: 0,
  trial: 18,
  shape: 0,
  reach: 0,
  lock: 0,
  reflectionOnly: false,
  flatN: 8,
  turns: '',
  studio: 0,
  project: [0, 1],
  a: presets[0],
  preset: 0,
  selected: 0,
  closed: true,
  protect: false,
  thin: false,
  markers: true,
  tangent: false,
  rotation: window.innerWidth < 650 ? [0.16, -0.15, 0.52] : [0.3, -0.35, -0.2],
  zoom: 1,
  w: enumerate(12)[0],
  mode: 2,
  dual: false,
  grid: false,
  rule: 'RT' as Rule,
  from: 0,
  to: 2,
  group: 12,
  planeMode: 0,
  word: 'TANGLE',
  font: 56 as 52 | 56,
  letter: 'T',
  speed: 1,
}
export type Data = typeof defaults
export function decode(encoded: string): Data {
  try {
    const raw = JSON.parse(decodeURIComponent(encoded))
    const d = { ...defaults }
    for (const key of Object.keys(defaults) as (keyof Data)[])
      if (typeof raw[key] === typeof d[key] && !Array.isArray(d[key])) Object.assign(d, { [key]: raw[key] })
    for (const key of ['a', 'rotation', 'project'] as const)
      if (Array.isArray(raw[key]) && raw[key].every(Number.isFinite)) d[key] = raw[key]
    if (d.a.length > 20 || d.a.length % 2 || (d.closed && forward(d.a).residual > 1e-6)) return defaults
    if (
      d.a.length < 4 ||
      d.rotation.length !== 3 ||
      d.a.some((x) => Math.abs(x) > 4) ||
      !valid(d.w) ||
      d.w.length > 400 ||
      ![4, 8, 12, 16, 20, 196, 312, 308].includes(d.group) ||
      ![52, 56].includes(d.font) ||
      !/^[A-Z]$/.test(d.letter) ||
      !/^[A-Z ]{0,24}$/.test(d.word) ||
      ![0, 1, 2, 3].includes(d.studio) ||
      ![0, 1, 2].includes(d.mode) ||
      ![0.5, 1, 2].includes(d.speed) ||
      d.flatN < 4 ||
      d.flatN > 20 ||
      d.flatN % 2 !== 0 ||
      (d.turns !== '' && (d.turns.length !== d.flatN || /[^LR]/.test(d.turns))) ||
      d.project.length !== 2 ||
      !d.project.every((x) => Number.isInteger(x) && x >= 0 && x < 8) ||
      (d.page === 3 && (d.a.length !== 8 || !d.closed)) ||
      ![8, 10, 12, 14, 16, 18].includes(d.trial) ||
      ![d.shape, d.reach].every((i) => [0, 1, 2].includes(i)) ||
      !Number.isInteger(d.lock) ||
      d.lock < 0 ||
      d.lock > 6 ||
      !Number.isInteger(d.chapter) ||
      d.chapter < 0 ||
      d.chapter > 5 ||
      !Number.isInteger(d.page) ||
      !tabs[d.page] ||
      !['R', 'T', 'RT'].includes(d.rule) ||
      d.zoom < 0.3 ||
      d.zoom > 4
    )
      return defaults
    const size = d.group > 20 ? cases.filter((w) => w.length === d.group).length : enumerate(d.group).length
    if (
      ![d.from, d.to].every((n) => Number.isInteger(n) && n >= 0 && n < size) ||
      !Number.isInteger(d.selected) ||
      d.selected < 0 ||
      d.selected >= d.a.length
    )
      return defaults
    return d
  } catch {
    return defaults
  }
}
const params = new URLSearchParams(location.search)
const imported = ascii(params.get('ascii') || params.get('news') || '')
const initial = location.hash
  ? decode(location.hash.slice(1))
  : valid(imported) && imported.length <= 400
    ? { ...defaults, w: imported, page: 1 }
    : { ...defaults, page: 6 }
type App = {
  s: Data
  past: Data[]
  future: Data[]
  set: (patch: Partial<Data>, record?: boolean) => void
  undo: (redo?: boolean) => void
  tip: string
  notify: (msg: string) => void
}
let timer: number
export const useApp = create<App>((update, get) => ({
  s: initial,
  past: [],
  future: [],
  tip: '',
  set: (patch, record = true) =>
    update(({ s, past }) => ({
      s: { ...s, ...patch },
      ...(record ? { past: past.slice(-79).concat(s), future: [] } : {}),
    })),
  undo: (redo = false) => {
    const { s, past, future } = get()
    if (redo && future.length)
      update({ s: future.at(-1)!, past: past.concat(s), future: future.slice(0, -1) })
    if (!redo && past.length) update({ s: past.at(-1)!, future: future.concat(s), past: past.slice(0, -1) })
  },
  notify: (tip) => {
    clearTimeout(timer)
    update({ tip })
    timer = window.setTimeout(() => update({ tip: '' }), 3000)
  },
}))
export const navigate = (page: number) =>
  useApp.getState().set({
    page,
    ...(page === 3 && (useApp.getState().s.a.length !== 8 || !useApp.getState().s.closed)
      ? { a: presets[0], preset: 0, closed: true, selected: 0 }
      : {}),
  })
export function save() {
  const { s, notify } = useApp.getState()
  const entries = JSON.parse(localStorage.getItem('lab') || '[]')
  localStorage.setItem(
    'lab',
    JSON.stringify([{ time: new Date().toLocaleString(), data: JSON.stringify(s) }, ...entries].slice(0, 40)),
  )
  notify('构型已保存，可在资料库中恢复')
}
export function reset() {
  const { s, set } = useApp.getState()
  set({ ...defaults, page: s.page })
}
