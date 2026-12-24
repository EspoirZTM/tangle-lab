import { ascii, canon, moves, path } from '../src/plane.ts'
import fonts from '../src/fonts.json' with { type: 'json' }
import fs from 'node:fs'
function solve(letter) {
  const seed = ascii(fonts[56][letter]),
    target = canon(ascii(Array(14).fill('*').join('-')))
  let beam = [[seed]],
    seen = new Set()
  function score(w) {
    let a = path(w).map((p) => p.q)
    return Math.max(
      ...[1, -1].map((s) => {
        const b = a.map(([x, y]) => x + y * s)
        return Math.max(...b) - Math.min(...b)
      }),
    )
  }
  for (let t = 0; t < 28; t++) {
    let next = []
    for (let chain of beam) {
      for (let [k, m] of moves(chain.at(-1))) {
        if (seen.has(k)) continue
        seen.add(k)
        const v = chain.concat(m.word)
        if (k === target) return v
        next.push({ v, s: score(m.word) })
      }
    }
    next.sort((a, b) => b.s - a.s)
    console.log(letter, t, next[0]?.s)
    beam = next.slice(0, 10).map((it) => it.v)
  }
  throw Error(letter)
}
const route = solve('R').concat(solve('Z').reverse().slice(1))
fs.writeFileSync('src/route.json', JSON.stringify(route, null, 2))
