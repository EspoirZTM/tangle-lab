import { Vector3 as V, Quaternion, Matrix4 } from 'three'
import { path, type Move } from './plane'
export const pi = Math.PI
export const wrap = (x: number) => Math.atan2(Math.sin(x), Math.cos(x))
export const degrees = (x: number) => Math.round((180 * x) / pi)
export type Arc = { p: V; t: V; u: V }
export function at({ p, t, u }: Arc, x: number) {
  return p
    .clone()
    .addScaledVector(t, Math.sin(x))
    .addScaledVector(u, 1 - Math.cos(x))
}
export function forward(a: number[]) {
  let p = new V(),
    t = new V(1, 0, 0),
    u = new V(0, 1, 0)
  const arcs: Arc[] = []
  for (const angle of a) {
    const arc = { p, t, u }
    arcs.push(arc)
    p = at(arc, pi / 2)
    const next = t.clone().negate().applyAxisAngle(u, angle)
    t = u
    u = next
  }
  const q = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(t, u, t.clone().cross(u)))
  const axis = new V(q.x, q.y, q.z)
  const angle = wrap(2 * Math.atan2(axis.length(), q.w))
  const error = [...p.toArray(), ...axis.normalize().multiplyScalar(angle).toArray()]
  const J = arcs.map((arc, i) => {
    const pivot = arcs[i + 1]?.p ?? p
    return [...arc.u.clone().cross(p.clone().sub(pivot)).toArray(), ...arc.u.toArray()]
  })
  return { arcs, p, t, J, error, residual: Math.hypot(...error) }
}
// Solve the damped normal equations in the six closure coordinates.
function inverse(J: number[][], error: number[], lock = -1, lambda = 1e-8) {
  const A = error.map((e, i) => [
    ...error.map((_, j) => J.reduce((v, c, k) => (k === lock ? v : v + c[i] * c[j]), i === j ? lambda : 0)),
    -e,
  ])
  for (let i = 0; i < 6; i++) {
    let pivot = i
    for (let j = i + 1; j < 6; j++) if (Math.abs(A[j][i]) > Math.abs(A[pivot][i])) pivot = j
    ;[A[i], A[pivot]] = [A[pivot], A[i]]
    if (Math.abs(A[i][i]) < 1e-11) return null
    const scale = A[i][i]
    for (let k = i; k < 7; k++) A[i][k] /= scale
    for (let j = 0; j < 6; j++)
      if (j !== i) {
        const v = A[j][i]
        for (let k = i; k < 7; k++) A[j][k] -= A[i][k] * v
      }
  }
  return J.map((c, k) => (k === lock ? 0 : c.reduce((s, t, i) => s + t * A[i][6], 0)))
}
export const regular = (a: number[]) => !!inverse(forward(a).J, [0, 0, 0, 0, 0, 0], -1, 0)
export function correct(initial: number[], lock = -1) {
  let a = initial
  for (let iter = 0; iter < 28; iter++) {
    const f = forward(a)
    if (f.residual < 1e-9) return a.map(wrap)
    const delta = inverse(f.J, f.error, lock)
    if (!delta) return null
    const step = Math.min(1, 0.36 / Math.max(...delta.map(Math.abs)))
    a = a.map((x, i) => x + step * delta[i])
  }
  return null
}
const oct = 0.635943336226123,
  b = 0.364051016828401,
  z = 0.14943861695707,
  h = 0.60380966861408
const seeds = [
  [oct, -oct, oct, -oct, oct, -oct, oct, -oct],
  [0, 0, 1, 1, 0, 0, 1, 1],
  [2 / 3, z, -h, 2 / 3, -2 / 3, h, -z, -2 / 3],
  [b, b, -b, -b, b, b, -b, -b],
  [0, 0.5, -1, 0.5, 0, -0.5, 1, -0.5],
  [0, 0.5, 0, -0.5, 0, 0.5, 0, -0.5],
  [0, 0, 1, 0, 0, 0, 1, 0],
]
export const names = ['八边形', '花生形', '五边形', '方形', 'S 形', 'U 形', '8 字形']
export const presets = seeds.map((s) => correct(s.map((x) => x * pi))!)
export function collision(a: number[], diameter = 0.61) {
  const { arcs, residual } = forward(a)
  const samples = arcs.map((arc) => Array.from({ length: 17 }, (_, i) => at(arc, (i * pi) / 32)))
  for (let i = 0; i < a.length; i++)
    for (let j = i + 2; j < a.length; j++) {
      if (i === 0 && j === a.length - 1 && residual < 1e-6) continue
      if (samples[i][8].distanceTo(samples[j][8]) > diameter + 1.54) continue
      for (const u of samples[i])
        for (const v of samples[j]) if (u.distanceToSquared(v) < diameter ** 2) return true
    }
  return false
}
export function twist(a: number[], index: number, amount: number, protect = false) {
  const count = Math.max(1, Math.ceil(Math.abs(amount) / 0.07)),
    step = amount / count
  let result = a
  for (let k = 0; k < count; k++) {
    const start = result.map((v, i) => (i === index ? v + step : v))
    let candidate = correct(start, index)
    if (!candidate)
      candidate = correct(
        start.map((v, i) => (i === index ? v : v + step * Math.sin(i + 2))),
        index,
      )
    if (
      !candidate ||
      candidate.some((x, i) => Math.abs(wrap(x - result[i])) > 0.55) ||
      (protect && collision(candidate))
    )
      break
    result = candidate
  }
  return result
}
export function flatArcs(w: string, m?: Move, progress = 0): Arc[] {
  const ps = path(w)
  const vs = ps.map(({ v }, i) => {
    const t = new V(...v, 0)
    if (!m) return t
    const axis = new V(...ps[m.i].v, 0)
    if (m.kind === 'R' && i > m.i && i < m.j) return t.applyAxisAngle(axis, progress * pi)
    if (m.kind === 'T' && (i === m.i || i === m.j))
      return t.applyAxisAngle(new V(-axis.y, axis.x, 0), progress * pi)
    return t
  })
  let p = new V(...ps[0].q, 0).multiplyScalar(2)
  if (m?.kind === 'T' && m.i === 0) p.copy(vs[0])
  return vs.map((t, i) => {
    const arc = { p, t, u: vs[(i + 1) % vs.length] }
    p = at(arc, pi / 2)
    return arc
  })
}
export function angles(arcs: Arc[]) {
  return arcs.map(({ u, t }, i) => {
    const v = arcs[(i + 1) % arcs.length].u
    return Math.atan2(u.dot(v.clone().cross(t)), -v.dot(t))
  })
}
export function sampleMap() {
  const samples = presets.map((a) => a)
  let seed = 741
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let k = 0; k < 1350; k++) {
    const a = samples[Math.floor(rand() * samples.length)]
    const b = correct(a.map((x) => x + (rand() - 0.5) * 1.5))
    if (b) samples.push(b)
  }
  return samples
}
export const distance = (a: number[], b: number[]) => Math.hypot(...a.map((x, i) => wrap(x - b[i])))
export function bridge(a: number[], b: number[], protect: boolean) {
  const chain = [a]
  for (let k = 0; k < 100; k++) {
    const p = chain.at(-1)!,
      d = distance(p, b)
    if (d < 0.07) return [...chain, b]
    const c = correct(p.map((v, i) => v + wrap(b[i] - v) * Math.min(0.15 / d, 0.5)))
    if (!c || distance(c, b) >= d - 1e-5 || distance(p, c) > 0.26 || (protect && collision(c))) break
    chain.push(c)
  }
  return null
}
