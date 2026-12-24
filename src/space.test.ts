import { test, expect } from 'vitest'
import { presets, forward, collision, regular, twist, sampleMap, flatArcs, angles, bridge } from './space'
import { enumerate, moves, planarTrial } from './plane'
test('closure, singular shapes, contact and sampled map', () => {
  expect(presets.every((a) => forward(a).residual < 1e-6)).toBe(true)
  expect(presets.map(regular)).toEqual([true, false, true, true, true, true, false])
  expect(presets.map((a) => collision(a))).toEqual([false, false, false, false, false, false, true])
  const samples = sampleMap()
  expect(samples.length).toBeGreaterThan(1000)
  expect(samples.every((a) => forward(a).residual < 1e-6)).toBe(true)
})
test('drag and continuous correction', () => {
  const a = presets[0],
    b = twist(a, 3, 0.3, true)
  expect(b[3] - a[3]).toBeCloseTo(0.3)
  const route = bridge(a, b, true)
  expect(route?.length).toBeGreaterThan(2)
  expect(route?.every((v) => forward(v).residual < 1e-6 && !collision(v))).toBe(true)
})
test('motion preserves orthogonal tangents and closure at intermediate angles', () => {
  for (const n of [12, 16, 20])
    for (const w of enumerate(n))
      for (const m of [...moves(w).values()].flatMap((x) => x.variants))
        for (const t of [0, 0.25, 0.5, 0.75, 1]) {
          const arcs = flatArcs(w, m, t)
          expect(arcs.every((a) => Math.abs(a.u.dot(a.t)) < 1e-9)).toBe(true)
          expect(forward(angles(arcs)).residual).toBeLessThan(1e-6)
        }
})
test('a full turn alone does not imply positional closure', () => {
  for (let n = 4; n <= 20; n += 2) {
    const turns = planarTrial(n)
    expect(turns.reduce((a, b) => a + b, 0)).toBe(4)
    const { p, t, arcs } = forward(turns.map((v, i) => (v === turns[(i + 1) % n] ? 0 : Math.PI)))
    expect(t.x).toBeCloseTo(1)
    expect(p.length()).toBeCloseTo(n % 4 ? Math.sqrt(8) : 0)
    const vertices = [...arcs.map((a) => a.p), ...(n % 4 ? [p] : [])].map((point) =>
      point.toArray().map(Math.round).join(','),
    )
    expect(new Set(vertices).size).toBe(vertices.length)
  }
})
