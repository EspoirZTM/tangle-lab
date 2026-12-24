import { test, expect } from 'vitest'
import { ascii, enumerate, valid, info, dual, graph, canon, bfs, moves, bounded } from './plane'
import cases from './cases.json'
import fonts from './fonts.json'
import route from './route.json'
test('catalog under translations, rotations, and reflections', () => {
  const counts = [
    [1, 1, 1],
    [2, 1, 1],
    [7, 3, 3],
    [32, 10, 7],
    [168, 47, 31],
  ]
  for (const [i, n] of [4, 8, 12, 16, 20].entries()) {
    expect([0, 1, 2].map((mode) => enumerate(n, mode).length)).toEqual(counts[i])
    for (const w of enumerate(n)) {
      expect(valid(w)).toBe(true)
      expect(dual(w).lines.length).toEqual(info(w).m)
      expect(Math.abs(info(w).sides.reduce((a, b) => a + b))).toEqual(4)
    }
  }
  expect(enumerate(20).filter((w) => info(w).m === 12).length).toBe(1)
})
test('font and designer input', () => {
  for (const [n, font] of Object.entries(fonts))
    for (const s of Object.values(font)) {
      const w = ascii(s)
      expect(w.length).toBe(+n)
      expect(valid(w)).toBe(true)
    }
  expect(ascii('______*;______|;*-*-*-*')).toHaveLength(20)
  expect(valid('ENEN')).toBe(false)
  expect(valid('ENWSENWS')).toBe(false)
  expect(valid(ascii('*-*'))).toBe(true)
})
test('R to Z in 18 steps', () => {
  expect(route).toHaveLength(19)
  expect(canon(route[0])).toBe(canon(ascii(fonts[56].R)))
  expect(canon(route.at(-1)!)).toBe(canon(ascii(fonts[56].Z)))
  for (let i = 1; i < route.length; i++) expect(moves(route[i - 1]).has(canon(route[i]))).toBe(true)
})
test('rigid and locked examples', () => {
  expect(cases.map((s) => s.length)).toEqual([196, 312, ...Array(7).fill(308)])
  expect(cases.every(valid)).toBe(true)
  const g = graph(cases, 'RT')
  expect(g[0]).toHaveLength(0)
  expect(g[1]).toHaveLength(0)
  for (let i = 2; i < 9; i++) {
    expect(g[i].every((m) => m.to >= 2 && m.to < 9)).toBe(true)
    expect(bfs(g, 2, i).length).toBeGreaterThan(0)
  }
  expect(new Set(cases.map((w) => canon(w))).size).toBe(9)
})
test('reversibility, shortest paths and search budgets', () => {
  for (const n of [12, 16, 20])
    for (const rule of ['RT', 'R', 'T'] as const) {
      const g = graph(enumerate(n), rule)
      expect(
        g.every((row, i) =>
          row.every((m) => g[m.to]?.some((k) => k.to === i) && valid(m.word) && m.word.length === n),
        ),
      ).toBe(true)
    }
  const [a, b] = enumerate(12)
  expect(bounded(a, b, 'R').state).toBe('exhausted')
  expect(bounded(a, b, 'T').route).toHaveLength(2)
  expect(bounded(a, b, 'RT', 0).state).toBe('limited')
})
