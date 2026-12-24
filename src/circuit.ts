import { graph, bfs, type P } from './plane'
type Graph = ReturnType<typeof graph>
export type Circuit = ReturnType<typeof circuit> & { g: Graph }
export function wave(g: Graph, start: number) {
  const dist = g.map(() => -1),
    q = [start]
  dist[start] = 0
  for (const i of q)
    for (const { to } of g[i])
      if (to >= 0 && dist[to] < 0) {
        dist[to] = dist[i] + 1
        q.push(to)
      }
  return dist
}
export function trace(points: P[]) {
  let d = 'M' + points[0]
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i],
      a = points[i - 1],
      b = points[i + 1]
    const corner = (p: P) => {
      const dx = p[0] - x,
        dy = p[1] - y,
        k = Math.min(0.45, 4 / (Math.hypot(dx, dy) || 1))
      return [x + dx * k, y + dy * k]
    }
    d += ' L' + corner(a) + ' Q' + points[i] + ' ' + corner(b)
  }
  return d + ' L' + points.at(-1)
}
// Place high-degree junctions near the centre. Keep these slots across rule changes.
export function circuit(g: Graph, all: Graph = g) {
  const n = g.length,
    cols = n === 3 ? 2 : Math.ceil(Math.sqrt(n)),
    rows = Math.ceil(n / cols)
  const slots = Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / cols),
      count = Math.min(cols, n - row * cols)
    return {
      x: 150 + ((i % cols) - (count - 1) / 2) * (n > 8 ? 46 : n === 3 ? 136 : 88),
      y: 137 + (row - (rows - 1) / 2) * (n > 8 ? 42 : n === 3 ? 128 : 83),
    }
  }).sort((a, b) => Math.hypot(a.x - 150, a.y - 137) - Math.hypot(b.x - 150, b.y - 137))
  const order = all.map((_, i) => i).sort((a, b) => all[b].length - all[a].length)
  let groups = 0
  const nodes = g.map((_, i) => ({ i, group: -1, ...slots[order.indexOf(i)] }))
  for (const p of nodes)
    if (p.group < 0) {
      for (const v of nodes) if (bfs(g, p.i, v.i).length) v.group = groups
      groups++
    }
  const links = g.flatMap((row, i) =>
    row.filter((m) => m.to > i).map((m) => ({ source: nodes[i], target: nodes[m.to], move: m })),
  )
  // Reserve separate vertical tracks for each terminal and horizontal tracks between rows.
  const lanes = new Map<number, number[]>()
  function lane(y: number, x: number, u: number, step: number) {
    for (let k = 0; k < 200; k++) {
      const h = y + step * (k % 2 ? 1 : -1) * Math.ceil(k / 2)
      const used = lanes.get(h) || []
      if (used.some((a, i) => i % 2 === 0 && Math.max(x, u) + 1 >= a && Math.min(x, u) - 1 <= used[i + 1]))
        continue
      lanes.set(h, [...used, Math.min(x, u), Math.max(x, u)])
      return h
    }
    return y
  }
  const pitch = n > 8 ? 42 : n === 3 ? 128 : 83
  const wires = links.map(({ source: a, target: b, move }) => {
    const offset = (i: number, j: number) => {
      const ns = g[i].map((e) => e.to).sort((x, y) => nodes[x].x - nodes[y].x || nodes[x].y - nodes[y].y)
      return (ns.indexOf(j) - (ns.length - 1) / 2) * Math.min(n > 8 ? 3 : 7, (n > 8 ? 10 : 20) / ns.length)
    }
    const dx = offset(a.i, b.i),
      du = offset(b.i, a.i)
    const x = a.x + dx,
      u = b.x + du,
      dir = Math.sign(b.y - a.y) || ((a.i + b.i) % 2 ? 1 : -1)
    let pts: P[]
    if (a.x === b.x && Math.abs(b.y - a.y) === pitch)
      pts = [
        [a.x, a.y],
        [b.x, b.y],
      ]
    else if (a.y === b.y && Math.abs(b.x - a.x) <= pitch + 6)
      pts = [
        [a.x, a.y],
        [b.x, b.y],
      ]
    else if (Math.abs(a.y - b.y) <= pitch) {
      const y = lane(a.y + (dir * pitch) / 2, x, u, n > 8 ? 0.68 : 3)
      pts = [
        [x, a.y],
        [x, y],
        [u, y],
        [u, b.y],
      ]
    } else {
      const base = a.x + (n > 8 ? 23 : 44) * (b.x >= a.x ? 1 : -1)
      const mid = lane(1000 + base, a.y, b.y, n > 8 ? 0.68 : 3) - 1000
      const y = lane(a.y + (dir * pitch) / 2, x, mid, n > 8 ? 0.68 : 3),
        v = lane(b.y - (dir * pitch) / 2, u, mid, n > 8 ? 0.68 : 3)
      pts = [
        [x, a.y],
        [x, y],
        [mid, y],
        [mid, v],
        [u, v],
        [u, b.y],
      ]
    }
    if (pts[0][0] !== a.x) pts.unshift([a.x, a.y])
    if (pts[pts.length - 1][0] !== b.x) pts.push([b.x, b.y])
    return { source: a, target: b, move, d: trace(pts), pts }
  })
  return { nodes, links: wires, groups }
}
