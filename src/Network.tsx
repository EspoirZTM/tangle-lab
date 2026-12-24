import { useState, useEffect, useMemo, type ReactNode } from 'react'
import { wave, type Circuit } from './circuit'
import { routeFocus } from './routing'
import { GraphView } from './GraphView'
import { Drawing } from './Atlas'
import { bfs, type Move } from './plane'
import { useApp } from './store'
import { Seg } from './Tools'
export default function Network({
  data,
  words,
  choose,
  hover,
  challenge,
  active,
  done,
  preview,
}: {
  data: Circuit
  words: string[]
  choose: (i: number) => void
  hover: (p: null | { source: number; m: Move & { to: number } }) => void
  active: number
  challenge: boolean
  done: () => void
  preview: ReactNode
}) {
  const { g, nodes, links, groups } = data,
    {
      s: { from, to },
      set,
    } = useApp()
  const [under, highlight] = useState<string>()
  const [mode, M] = useState(0),
    [layer, L] = useState(-1),
    [play, P] = useState(false)
  const dist = useMemo(() => wave(g, from), [g, from]),
    route = bfs(g, from, to)
  const depth = dist[to] < 0 ? Math.max(...dist) : dist[to],
    end = depth + Math.max(0, route.length - 1)
  useEffect(() => {
    L(-1)
    P(false)
    highlight(undefined)
  }, [from, to, challenge])
  useEffect(() => {
    M(0)
  }, [challenge])
  useEffect(() => {
    if (!play) return
    const id = setTimeout(() => {
      if (layer < end) L(layer + 1)
      else {
        P(false)
        if (route.length > 1) done()
      }
    }, 850)
    return () => clearTimeout(id)
  }, [play, layer, end])
  const tools = (
    <div className="netTools">
      <Seg
        labels={['邻域', '路径', '全图', '分量']}
        value={mode}
        change={(i) => {
          M(i)
          L(-1)
          P(false)
        }}
      />
      {!challenge && nodes.length > 1 && (
        <div className="wave">
          <button
            onClick={() => {
              if (layer < 0 || layer >= end) L(0)
              P(!play)
            }}
          >
            {play ? '暂停' : layer < 0 ? '逐层找路' : layer >= end ? '重播' : '继续'}
          </button>
          {layer >= 0 && (
            <>
              <button
                onClick={() => {
                  P(false)
                  L(Math.max(0, layer - 1))
                }}
              >
                ‹
              </button>
              <span aria-live="polite">{layer > depth ? '回溯 ' + (layer - depth) : layer + ' 步'}</span>
              <button
                onClick={() => {
                  P(false)
                  L(Math.min(end, layer + 1))
                }}
              >
                ›
              </button>
              <button
                onClick={() => {
                  P(false)
                  L(-1)
                }}
              >
                退出
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
  const path = (a: number, b: number) =>
    !challenge &&
    route.some(
      (v, i) =>
        (layer < 0 || i >= route.length - 1 - (layer - depth)) &&
        ((v === a && route[i + 1] === b) || (v === b && route[i + 1] === a)),
    )
  const visible = useMemo(() => {
    const shown = links
      .filter(({ source: a, target: b }) => {
        if (layer >= 0)
          return (
            [a, b].every((p) => dist[p.i] >= 0 && dist[p.i] <= layer) && Math.abs(dist[a.i] - dist[b.i]) === 1
          )
        return mode >= 2 || path(a.i, b.i) || ((mode === 0 || challenge) && (a.i === from || b.i === from))
      })
      .sort((a, b) => Number(path(a.source.i, a.target.i)) - Number(path(b.source.i, b.target.i)))
    return mode >= 2 || layer >= 0 ? shown : routeFocus(nodes, [...shown].reverse()).reverse()
  }, [mode, layer, from, to, challenge, links, nodes])
  return (
    <GraphView
      tools={tools}
      points={nodes}
      focus={[from, to]}
      clearHover={() => {
        hover(null)
        highlight(undefined)
      }}
      preview={preview}
      summary={
        <div className="row">
          <h3>{groups} 个连通分量</h3>
          <span className="muted">
            {nodes.length} 点 · {links.length} 边
          </span>
        </div>
      }
    >
      {(zoom, large) => {
        const r = (nodes.length > 10 ? 10 : 17) * Math.min(1, Math.pow(zoom, -0.58))
        const detail = zoom >= 1.5
        return (
          <>
            {[...visible]
              .sort((a, b) => Number(under === a.d) - Number(under === b.d))
              .map(({ source: a, target: b, move: m, d }) => {
                const hot = path(a.i, b.i),
                  both = m.variants.some((v) => v.kind !== m.kind)
                const color =
                  mode === 3
                    ? 'hsl(' + ((165 + a.group * 71) % 360) + ' 52% 39%)'
                    : m.kind === 'R'
                      ? '#356fd1'
                      : '#008b78'
                const weight = (large ? 1.6 : 1.15) * (mode === 2 && !hot ? 0.68 : 1)
                return (
                  <g
                    key={a.i + '-' + b.i}
                    className="wire"
                    onMouseEnter={() => {
                      hover({ source: a.i, m })
                      highlight(d)
                    }}
                    onMouseLeave={() => {
                      hover(null)
                      highlight(undefined)
                    }}
                    onClick={() => {
                      if (!challenge) {
                        hover(null)
                        set({ from: a.i, to: b.i })
                      }
                    }}
                  >
                    <title>
                      #{a.i + 1} ↔ #{b.i + 1} · {both ? '反射和平移' : m.kind === 'R' ? '反射' : '平移'} ·{' '}
                      {m.variants.length} 种操作
                    </title>
                    <path d={d} stroke="#f7fbfb" strokeWidth={weight + (hot ? 7 : both ? 5 : 2)} />
                    {hot && <path d={d} stroke="#ff873d" strokeWidth={weight + (both ? 6 : 4)} />}
                    {both && <path d={d} stroke="#356fd1" strokeWidth={weight + 2.6} />}
                    {both && <path d={d} stroke="white" strokeWidth={weight + 0.9} />}
                    <path d={d} stroke={both ? '#008b78' : color} strokeWidth={weight} />
                    <path
                      d={d}
                      stroke="transparent"
                      strokeWidth={mode >= 2 ? (large ? 4 : 2) : large ? 8 : 4}
                    />
                  </g>
                )
              })}
            {nodes.map(({ x, y, i, group: c }) => {
              const hot = i === active,
                near = g[from]?.some((m) => m.to === i),
                target = i === to
              const lit =
                layer >= 0
                  ? dist[i] >= 0 && dist[i] <= layer
                  : mode >= 2 || hot || target || (near && mode === 0) || (!challenge && route.includes(i))
              const color = mode === 3 ? 'hsl(' + ((165 + c * 71) % 360) + ' 55% 40%)' : '#008b78'
              return (
                <g
                  key={i}
                  tabIndex={0}
                  role="button"
                  aria-label={'构型 ' + (i + 1)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') choose(i)
                  }}
                  onClick={() => choose(i)}
                  className="node"
                  transform={'translate(' + x + ' ' + y + ')'}
                >
                  <title>
                    构型 #{i + 1} · {g[i].length} 个邻居
                  </title>
                  <circle
                    r={r * (zoom < 0.8 ? 0.55 : 1)}
                    fill={hot && !detail ? color : target ? '#ffedce' : '#fff'}
                    stroke={target ? '#e69c13' : lit ? color : '#b7c9cd'}
                    strokeWidth={hot || target ? 2.6 : 1.2}
                    vectorEffect="non-scaling-stroke"
                  />
                  {detail && (
                    <svg viewBox="0 0 100 100" x={-r * 0.73} y={-r * 0.84} width={r * 1.46} height={r * 1.36}>
                      <Drawing w={words[i]} tiny />
                    </svg>
                  )}
                  {zoom >= 0.8 && (
                    <text
                      textAnchor="middle"
                      y={detail ? r * 1.47 : r * 0.33}
                      fontSize={r * (detail ? 0.81 : 0.97)}
                      fontWeight="bold"
                      stroke={detail ? 'white' : 'none'}
                      strokeWidth={r * 0.24}
                      paintOrder="stroke"
                      fill={hot && !detail ? 'white' : lit ? '#183345' : '#80989f'}
                    >
                      {layer >= 0 ? (dist[i] >= 0 && dist[i] <= layer ? dist[i] : '·') : i + 1}
                      {zoom >= 3 ? ' · ' + g[i].length + '邻' : ''}
                    </text>
                  )}
                </g>
              )
            })}
          </>
        )
      }}
    </GraphView>
  )
}
