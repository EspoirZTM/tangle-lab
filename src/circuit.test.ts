import { test, expect } from 'vitest'
import { graph, enumerate, bfs, info, valid } from './plane'
import { routeFocus } from './routing'
import { circuit, wave } from './circuit'
import cases from './cases.json'
test('all paths match BFS layers, action variants survive grouping', () => {
  for (const [n, m] of [
    [12, 1],
    [16, 4],
    [20, 36],
  ]) {
    const words = enumerate(n),
      all = graph(words, 'RT'),
      layout = circuit(all)
    expect(layout.links.filter((x) => x.move.variants.some((v) => v.kind !== x.move.kind))).toHaveLength(m)
    for (const rule of ['RT', 'R', 'T'] as const) {
      const g = graph(words, rule),
        { links, nodes } = circuit(g, all)
      expect(nodes.map((p) => [p.x, p.y])).toEqual(layout.nodes.map((p) => [p.x, p.y]))
      const focus = routeFocus(
        nodes,
        links.filter((x) => x.source.i === 4 || x.target.i === 4),
      )
      for (const l of [...links, ...focus]) {
        expect(
          l.move.variants.every((v) => valid(v.word) && v.word.length === n && rule.includes(v.kind)),
        ).toBe(true)
        for (let i = 1; i < l.pts.length; i++) {
          const [x, y] = l.pts[i - 1],
            [u, v] = l.pts[i]
          expect(x === u || y === v).toBe(true)
          for (const p of nodes)
            if (p.i !== l.source.i && p.i !== l.target.i) {
              const d = Math.hypot(
                Math.max(0, Math.min(x, u) - p.x, p.x - Math.max(x, u)),
                Math.max(0, Math.min(y, v) - p.y, p.y - Math.max(y, v)),
              )
              if (d < (n === 20 ? 10 : 17))
                throw Error('wire crosses node ' + JSON.stringify([n, rule, l.pts, p]))
            }
        }
      }
      for (const p of nodes) expect(wave(g, p.i)).toEqual(nodes.map((q) => bfs(g, p.i, q.i).length - 1))
    }
  }
  expect(enumerate(12).map((w) => info(w).m)).toEqual([2, 2, 4])
})
test('challenge budgets match shortest distances', () => {
  for (const [n, a, b, k] of [
    [12, 0, 2, 1],
    [16, 4, 6, 3],
    [20, 16, 30, 4],
    [20, 16, 30, 8],
    [308, 0, 4, 3],
  ]) {
    const g = graph(n === 308 ? cases.slice(2) : enumerate(n), k === 8 ? 'R' : 'RT')
    expect(wave(g, a)[b]).toBe(k)
  }
})
