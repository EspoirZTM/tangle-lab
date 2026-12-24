import { bounded, graph, enumerate, type Rule } from './plane'
import { circuit } from './circuit'
import { sampleMap } from './space'
import cases from './cases.json'
self.onmessage = ({ data }: { data: { group: number; rule: Rule; start?: string; end?: string } }) => {
  if (data.start && data.end) {
    postMessage(bounded(data.start, data.end, data.rule, data.start.length > 100 ? 5 : 160))
    return
  }
  if (!data.group) {
    postMessage(sampleMap())
    return
  }
  const words = data.group > 20 ? cases.filter((w) => w.length === data.group) : enumerate(data.group)
  const all = graph(words, 'RT')
  const g = all.map((row) =>
    row.flatMap(({ to, variants }) => {
      const list = variants.filter((m) => data.rule.includes(m.kind))
      return list.length ? [{ ...list[0], to, variants: list }] : []
    }),
  )
  postMessage({ g, ...circuit(g, all) })
}
