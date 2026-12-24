import { trace, type Circuit } from './circuit'
import type { P } from './plane'
type Step = [number, number]
// In a neighbourhood reserve tracks for the visible wires only. The two states
// at a vertex represent horizontal / vertical arrival, so bends have a cost.
export function routeFocus(nodes: Circuit['nodes'], edges: Circuit['links']) {
  if (!edges.length || edges.length > 26) return edges
  const r = nodes.length > 8 ? 12 : 20
  const marks = (key: 'x' | 'y', max: number) =>
    [
      ...new Set(
        nodes.flatMap((p) =>
          [0, -4, 4, -8, 8, ...[r + 2, r + 6, r + 10, r + 14, r + 18].flatMap((k) => [k, -k])].map(
            (v) => v + p[key],
          ),
        ),
      ),
    ]
      .filter((v) => v >= 5 && v < max - 5)
      .sort((a, b) => a - b)
      .filter((v, i, arr) => !i || v - arr[i - 1] >= 2 || nodes.some((n) => n[key] === v))
  const X = marks('x', 300),
    Y = marks('y', 274),
    w = X.length,
    N = w * Y.length
  const coord = (id: number): P => [X[id % w], Y[Math.floor(id / w)]]
  const blocked = Int16Array.from({ length: N }, (_, i) => {
    const [x, y] = coord(i)
    return nodes.findIndex((p) => Math.hypot(x - p.x, y - p.y) < r)
  })
  const used = new Uint8Array(N * 2)
  return edges.map((edge) => {
    const { source: a, target: b } = edge
    const src = Y.indexOf(a.y) * w + X.indexOf(a.x),
      dst = Y.indexOf(b.y) * w + X.indexOf(b.x)
    const heap: Step[] = [],
      cost = new Float64Array(N * 2).fill(Infinity),
      back = new Int32Array(N * 2).fill(-1)
    const push = (p: Step) => {
      let i = heap.length
      while (i > 0) {
        const j = (i - 1) >> 1
        if (heap[j][0] <= p[0]) break
        heap[i] = heap[j]
        i = j
      }
      heap[i] = p
    }
    const pop = () => {
      const p = heap[0],
        last = heap.pop()!
      if (heap.length) {
        let i = 0
        while (2 * i + 1 < heap.length) {
          let j = i * 2 + 1
          if (j + 1 < heap.length && heap[j + 1][0] < heap[j][0]) j++
          if (heap[j][0] >= last[0]) break
          heap[i] = heap[j]
          i = j
        }
        heap[i] = last
      }
      return p
    }
    cost[src * 2] = cost[src * 2 + 1] = 0
    push([0, src * 2])
    push([0, src * 2 + 1])
    while (heap.length) {
      const [length, state] = pop(),
        i = state >> 1
      if (length > cost[state]) continue
      if (i === dst) {
        const pts: P[] = [],
          original: number[] = []
        for (let s = state; s >= 0; s = back[s]) {
          const j = s >> 1
          original.push(s)
          if (s === state || j === src || (s & 1) !== (original[original.length - 2] & 1))
            pts.unshift(coord(j))
        }

        for (const s of original) if (blocked[s >> 1] === -1) used[s]++
        return { ...edge, d: trace(pts), pts }
      }
      for (const k of [-w, -1, 1, w]) {
        const j = i + k,
          axis = Math.abs(k) === 1 ? 0 : 1,
          next = j * 2 + axis
        if (j < 0 || j >= N || (!axis && Math.floor(i / w) !== Math.floor(j / w))) continue
        const owner = blocked[j]
        if (owner !== -1 && owner !== a.i && owner !== b.i) continue
        const d = axis ? Math.abs(Y[Math.floor(i / w)] - Y[Math.floor(j / w)]) : Math.abs(X[i % w] - X[j % w])
        const score =
          length + d + ((state & 1) === axis ? 0 : 10) + used[next] * 90 + (used[next ^ 1] ? 6 : 0)
        if (score < cost[next]) {
          cost[next] = score
          back[next] = state
          push([score, next])
        }
      }
    }
    return edge
  })
}
