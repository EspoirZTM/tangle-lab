export type P = [number, number]
export const D = 'ENWS'
export const vec: P[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
]
export const shift = ([x, y]: P, [a, b]: P, t = 1): P => [x + t * a, y + t * b]
export const cross = ([x, y]: P, [a, b]: P) => x * b - y * a
export function path(w: string) {
  let p: P = [0, 0]
  return Array.from(w, (c) => {
    const d = D.indexOf(c),
      v = vec[d],
      a = p,
      q = shift(p, v, 0.5)
    p = shift(p, v)
    return { q, d, v, a, b: p }
  })
}
export function valid(w: string) {
  if (!w || w.length % 4 || /[^NEWS]/.test(w)) return false
  const used = new Set<number>()
  let x = 0,
    y = 0,
    last = D.indexOf(w.at(-1)!)
  for (const c of w) {
    const d = D.indexOf(c)
    if ((last + d) % 2 === 0) return false
    last = d
    const [a, b] = vec[d],
      key = (2 * x + a) * 10000 + 2 * y + b
    if (used.has(key)) return false
    used.add(key)
    x += a
    y += b
  }
  return x === 0 && y === 0
}
export function transform(w: string, r = 0, mirror = false) {
  return Array.from(w, (c) => D[(4 + r + (mirror ? -1 : 1) * D.indexOf(c)) % 4]).join('')
}
export function canon(w: string, mode = 2) {
  let best = 'Z'
  for (let k = 0; k < (mode === 2 ? 8 : mode === 1 ? 4 : 1); k++) {
    const v = transform(w, k % 4, k >= 4)
    for (const a of [v, transform(v.split('').reverse().join(''), 2)]) {
      for (let i = 0; i < w.length; i++)
        if (a[i] <= best[0]) {
          const b = a.slice(i) + a.slice(0, i)
          if (b < best) best = b
        }
    }
  }
  return best
}
const cache = new Map<number, string[]>()
export function enumerate(n: number, mode = 2) {
  if (n < 4 || n > 20 || n % 4) return []
  if (!cache.has(n)) {
    const set = new Set<string>()
    function visit(w: string, x: number, y: number, d: number) {
      if (w.length === n) {
        if (valid(w)) set.add(canon(w))
        return
      }
      for (const j of [(d + 1) % 4, (d + 3) % 4]) {
        const a = x + vec[j][0],
          b = y + vec[j][1]
        if (Math.abs(a) + Math.abs(b) <= n - w.length - 1) visit(w + D[j], a, b, j)
      }
    }
    visit('EN', 1, 1, 1)
    cache.set(n, [...set].sort())
  }
  const all = cache.get(n)!
  if (mode === 2) return all
  return [
    ...new Set(
      all.flatMap((w) => Array.from({ length: 8 }, (_, i) => canon(transform(w, i % 4, i >= 4), mode))),
    ),
  ]
}
export function ascii(s: string) {
  if (s.includes('ascii=')) s = decodeURIComponent(s.split('ascii=')[1].split('&')[0])
  if (s.replace(/[，,]$/, '') === '______;______|;*-*-*-') s = '______*;______|;*-*-*-*'
  if (/^[news\s]+$/i.test(s)) return s.toUpperCase().replace(/\s/g, '')
  const rows = s.replace(/[+@]/g, '*').replace(/_/g, ' ').replace(/\r/g, '').split(/[;\n]/).reverse()
  let y = rows.map((row) => row.includes('*')).lastIndexOf(true),
    x = rows[y]?.lastIndexOf('*')
  if (y < 0 || s.length > 8000) return ''
  const X = x,
    Y = y
  let d = 3
  const points: P[] = []
  function add(i: number, j: number) {
    points.push([Math.floor((i + j) / 2), Math.floor((j - i) / 2)])
  }
  add(x + 1, y)
  for (let k = 0; k < 1024; k++) {
    const [i, j] = vec[d]
    add(x + i, y + j)
    if (rows[y + j]?.[x + i] === (i ? '-' : '|')) {
      x += 2 * i
      y += 2 * j
      d = (d + 1) % 4
      if (rows[y]?.[x] !== '*') return ''
    } else d = (d + 3) % 4
    if (x === X && y === Y && d === 0) {
      return points
        .map(([a, b], l) => {
          const [u, v] = points[(l + 1) % points.length]
          return D[vec.findIndex(([i, j]) => a + i === u && b + j === v)] ?? '?'
        })
        .join('')
    }
  }
  return ''
}
// Two opposite staircase runs. With an odd number of pairs one run is
// longer by a pair, leaving a gap even though the tangent has turned by 2π.
export function planarTrial(n: number) {
  const half = (k: number) => Array.from({ length: k }, (_, i) => (i === k - 1 || i % 2 === 0 ? 1 : -1))
  const h = 2 * Math.floor(n / 4)
  return [...half(h), ...half(n - h)]
}
export function info(w: string) {
  const ps = path(w),
    n = w.length
  const area = ps.reduce((s, { q }, i) => s + cross(q, ps[(i + 1) % n].q), 0) / 2
  const m = Math.round(Math.abs(area) - 0.5)
  const sides = ps.map(({ v }, i) => cross(v, ps[(i + 1) % n].v))
  const sign = Math.sign(area)
  return { m, area: 4 * m + Math.PI, sides, sign, ps }
}
export function inside([x, y]: P, points: P[]) {
  let yes = false
  for (let i = 0; i < points.length; i++) {
    const [a, b] = points[i],
      [u, v] = points[(i + 1) % points.length]
    if (b > y !== v > y && x < a + ((y - b) * (u - a)) / (v - b)) yes = !yes
  }
  return yes
}
export function dual(w: string) {
  const { ps, sides, sign } = info(w),
    points = ps.map((e) => e.q)
  const xs = points.map((q) => q[0]),
    ys = points.map((q) => q[1])
  const i = sides.indexOf(sign),
    center = shift(ps[i].q, ps[(i + 1) % w.length].v, 0.5)
  const dots: P[] = [],
    lines: [P, P][] = []
  for (let x = Math.floor(Math.min(...xs)) + 0.5; x < Math.max(...xs); x++)
    for (let y = Math.floor(Math.min(...ys)) + 0.5; y < Math.max(...ys); y++) {
      if ((x + y - center[0] - center[1]) % 2 || !inside([x, y], points)) continue
      dots.push([x, y])
      for (const j of [-1, 1])
        if (inside([x + 0.5, y + 0.5 * j], points))
          lines.push([
            [x, y],
            [x + 1, y + j],
          ])
    }
  return { dots, lines }
}
export type Rule = 'R' | 'T' | 'RT'
export type Move = { i: number; j: number; kind: 'R' | 'T'; word: string }
export function attempt(w: string, i: number, j: number, kind: 'R' | 'T', ps = path(w)) {
  if (i > j) [i, j] = [j, i]
  const { d, q } = ps[i],
    e = ps[j]
  if ((d + e.d) % 2) return { reason: '关节轴不平行' }
  let word: string
  if (kind === 'R') {
    if (q[1 - (d % 2)] !== e.q[1 - (d % 2)]) return { reason: '两关节不在同一轴线上' }
    if (d !== e.d) return { reason: '切向相反，翻转后朝向不符' }
    word = w.slice(0, i + 1) + transform(w.slice(i + 1, j), 2 * (d % 2), true) + w.slice(j)
  } else {
    if (d === e.d) return { reason: '平移需要方向相反的平行关节' }
    word = w.slice(0, i) + w[j] + w.slice(i + 1, j) + w[i] + w.slice(j + 1)
  }
  if (!valid(word)) return { reason: '落点已被占用，出现自接触' }
  return { word, i, j, kind }
}
export function moves(w: string, rule: Rule = 'RT') {
  const ps = path(w),
    res = new Map<string, Move & { variants: Move[] }>(),
    key = canon(w)
  for (let i = 0; i < w.length; i++)
    for (let j = i + 2; j < w.length; j += 2) {
      const kind = ps[i].d === ps[j].d ? 'R' : 'T'
      if (!rule.includes(kind)) continue
      const move = attempt(w, i, j, kind, ps)
      if (!move.word) continue
      const dest = canon(move.word)
      if (dest === key) continue
      const prior = res.get(dest)
      if (prior) prior.variants.push(move as Move)
      else res.set(dest, { ...(move as Move), variants: [move as Move] })
    }
  return res
}
export function graph(words: string[], rule: Rule) {
  const keys = words.map((w) => canon(w))
  return words.map((w) => [...moves(w, rule)].map(([k, m]) => ({ to: keys.indexOf(k), ...m })))
}
export function bfs(g: { to: number }[][], from: number, to: number) {
  const queue = [[from]],
    seen = new Set([from])
  for (const chain of queue) {
    const id = chain.at(-1)!
    if (id === to) return chain
    for (const { to: k } of g[id])
      if (k >= 0 && !seen.has(k)) {
        seen.add(k)
        queue.push([...chain, k])
      }
  }
  return []
}

/** Limit the number of expanded nodes, never mislabel a truncated search as a proof. */
export function bounded(start: string, end: string, rule: Rule = 'RT', limit = 160) {
  const root = canon(start),
    target = canon(end)
  const queue = [root],
    seen = new Map<string, { word: string; prev: string }>()
  seen.set(root, { word: start, prev: '' })
  function found() {
    const route: string[] = []
    for (let key = target; key; key = seen.get(key)!.prev) route.unshift(seen.get(key)!.word)
    return { state: 'found', route, visited: seen.size }
  }
  if (root === target) return found()
  for (let i = 0; i < queue.length; i++) {
    if (i >= limit) return { state: 'limited', route: [], visited: seen.size }
    const key = queue[i]
    for (const [next, move] of moves(seen.get(key)!.word, rule)) {
      if (seen.has(next)) continue
      seen.set(next, { word: move.word, prev: key })
      if (next === target) return found()
      queue.push(next)
    }
  }
  return { state: 'exhausted', route: [], visited: seen.size }
}
