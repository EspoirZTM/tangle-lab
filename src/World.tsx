import { useMemo, useRef, useState } from 'react'
import { Seg } from './Tools'
import { pi, collision, correct, regular, distance, names, wrap } from './space'
type XYZ = [number, number, number]
function useCamera() {
  const [[a, b], set] = useState([-0.39, 0.53])
  const drag = useRef<number[]>([])
  const handlers = {
    onPointerDown(e: React.PointerEvent<SVGSVGElement>) {
      drag.current = [e.clientX, e.clientY, a, b]
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerMove(e: React.PointerEvent<SVGSVGElement>) {
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
      const [x, y, az, el] = drag.current
      set([az + (e.clientX - x) / 100, el + (e.clientY - y) / 100])
    },
  }
  function project([x, y, z]: XYZ): XYZ {
    const s = x * Math.sin(a) + z * Math.cos(a)
    return [
      x * Math.cos(a) - z * Math.sin(a),
      y * Math.cos(b) - s * Math.sin(b),
      y * Math.sin(b) + s * Math.cos(b),
    ]
  }
  return { project, handlers }
}
const seq = (n: number) => Array.from({ length: n }, (_, i) => i)
function Sheet({ t }: { t: number }) {
  const { project, handlers } = useCamera()
  const k = Math.min(t, 1),
    h = Math.max(t - 1, 0)
  function point(i: number, j: number) {
    const u = pi * (i / 24 - 1),
      v = pi * (j / 10 - 1),
      offset = k ? (0.62 * (Math.cos(k * v) - 1)) / k : 0,
      R = 2.15 + offset
    return project([
      R * (h ? Math.sin(h * u) / h : u),
      0.62 * (k ? Math.sin(k * v) / k : v),
      offset + (h ? (R * (Math.cos(h * u) - 1)) / h : 0),
    ])
  }
  const cells = seq(48)
    .flatMap((i) =>
      seq(20).map((j) => {
        const corners = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)]
        return { i, j, corners, z: corners.reduce((s, p) => s + p[2], 0) / 4 }
      }),
    )
    .sort((a, b) => a.z - b.z)
  const bounds = (d: number) => {
    const values = cells.flatMap((p) => p.corners.map((q) => q[d]))
    return [Math.min(...values), Math.max(...values)]
  }
  const [x, X] = bounds(0),
    [y, Y] = bounds(1),
    scale = Math.min(510 / (X - x), 325 / (Y - y), 130)
  return (
    <svg viewBox="0 0 540 360" className="rotatePlot" {...handlers}>
      <g
        transform={
          'translate(270 180) scale(' + scale + ') translate(' + -(x + X) / 2 + ' ' + -(y + Y) / 2 + ')'
        }
      >
        {cells.map(({ i, j, corners }) => (
          <polygon
            key={i * 20 + j}
            points={corners.map(([x, y]) => x + ',' + y).join(' ')}
            fill={
              i === 0 || i === 47
                ? '#ff925f'
                : j === 0 || j === 19
                  ? '#326bc9'
                  : 'hsl(172 55% ' + (73 + 11 * Math.cos((j * pi) / 10) + 5 * Math.sin((i * pi) / 24)) + '%)'
            }
            stroke="#186263"
            strokeWidth=".65"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>
    </svg>
  )
}
export function AngleWorld() {
  const [mode, M] = useState(0),
    [x, X] = useState(0.32),
    [t, T] = useState(0)
  const a = x * pi
  return (
    <>
      <div className="art">
        {mode ? (
          <Sheet t={t} />
        ) : (
          <svg viewBox="0 0 500 360">
            <circle cx="250" cy="150" r="111" fill="#e6f5f230" stroke="#008b78" strokeWidth="4" />
            <path d="M139 150H361M250 39V261" stroke="#98b2b6" />
            <path
              d={'M250 150l' + 111 * Math.cos(a) + ' ' + -111 * Math.sin(a)}
              stroke="#f46d32"
              strokeWidth="3"
            />
            <circle cx={250 + 111 * Math.cos(a)} cy={150 - 111 * Math.sin(a)} r="8" fill="#f46d32" />
            <path d="M80 315H420" stroke="#008b78" strokeWidth="4" />
            <circle cx={250 + x * 170} cy="315" r="8" fill="#f46d32" />
            <g fontSize="16" fill="#15374c" textAnchor="middle">
              <text x="90" y="155">
                −π = π
              </text>
              <text x="380" y="155">
                0
              </text>
              <text x="250" y="24">
                π / 2
              </text>
              <text x="80" y="344">
                −π
              </text>
              <text x="420" y="344">
                π
              </text>
              <text x="250" y="344">
                {Math.round(180 * x)}°
              </text>
            </g>
          </svg>
        )}
      </div>
      <div className="labStrip">
        <Seg labels={['一个角', '两个角']} value={mode} change={M} />
        <input
          type="range"
          aria-label={mode ? '卷起参数纸' : '角度'}
          min={mode ? 0 : -1}
          max={mode ? 2 : 1}
          step=".01"
          value={mode ? t : x}
          onChange={(e) => (mode ? T : X)(+e.target.value)}
        />
      </div>
      <div className="experimentNote">
        {!mode
          ? '把滑块拉到两端，看看圆上的点。'
          : t < 1
            ? '向右拖动滑块，让两条蓝边重合。'
            : t < 2
              ? '继续拖动，把橙色的两端也接起来。'
              : '两个独立角构成环面。八节闭环还需满足额外约束。'}
      </div>
    </>
  )
}
type Props = { a: number[]; samples: number[][]; choose: (b: number[]) => void }
export function Cloud({ a, samples, choose }: Props) {
  const { project, handlers } = useCamera()
  const data = useMemo(
    () =>
      samples.map((p, i) => ({
        p,
        i,
        color: !regular(p) ? '#b34ee5' : collision(p) ? '#dc9334' : '#008b78',
      })),
    [samples],
  )
  function pos(p: number[]) {
    const [x, y, z] = project([p[0], -p[1], p[2]])
    return { cx: 140 + x * 24, cy: 135 + y * 24, z }
  }
  const start = useRef([0, 0])
  return (
    <>
      <svg
        className="rotatePlot"
        viewBox="0 0 280 270"
        {...handlers}
        onPointerDown={(e) => {
          start.current = [e.clientX, e.clientY]
          handlers.onPointerDown(e)
        }}
        onPointerUp={(e) => {
          if (Math.hypot(e.clientX - start.current[0], e.clientY - start.current[1]) > 5) return
          const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(
            e.currentTarget.getScreenCTM()!.inverse(),
          )
          let d = 8,
            p: number[] = []
          for (const b of samples) {
            const { cx, cy } = pos(b),
              r = Math.hypot(cx - q.x, cy - q.y)
            if (r < d) {
              d = r
              p = b
            }
          }
          if (p.length) choose(p)
        }}
      >
        {[0, 1, 2].map((j) => {
          const { cx, cy } = pos(seq(3).map((i) => (i === j ? 3.8 : 0)))
          return (
            <g key={j}>
              <path d={'M140 135L' + cx + ' ' + cy} stroke="#a1b8b7" />
              <text x={cx} y={cy} fontSize={12}>
                θ{j + 1}
              </text>
            </g>
          )
        })}
        {data
          .map((b) => ({ ...b, ...pos(b.p) }))
          .sort((a, b) => a.z - b.z)
          .map(({ cx, cy, color, i }) => (
            <circle key={i} cx={cx} cy={cy} r="1.9" fill={color} opacity=".72" />
          ))}
        {samples.slice(0, 7).map((p, i) => (
          <text
            key={i}
            x={pos(p).cx}
            y={pos(p).cy - 4}
            fontSize={12}
            stroke="white"
            strokeWidth="2"
            paintOrder="stroke"
          >
            {i + 1}
            <title>{names[i]}</title>
          </text>
        ))}
        <circle cx={pos(a).cx} cy={pos(a).cy} r="5" fill="coral" stroke="white" />
      </svg>
      <p>
        拖动旋转前三个角度的投影，点选样本。数字对应七个预设，黄色表示管径碰撞，紫色表示约束降秩。投影可能重叠。
      </p>
    </>
  )
}
export function Patch({ a, choose }: Omit<Props, 'samples'>) {
  const points = useMemo(() => {
    if (!regular(a)) return null
    const dirs = a.map(
      (_, i) =>
        correct(a.map((v, j) => v + (i === j ? 0.001 : 0)))?.map((v, j) => wrap(v - a[j]) / 0.001) ??
        a.map(() => 0),
    )
    let best = 0,
      x = 0,
      y = 1
    for (let i = 0; i < 8; i++)
      for (let j = i + 1; j < 8; j++) {
        const det = dirs[i][i] * dirs[j][j] - dirs[i][j] * dirs[j][i]
        if (det > best) {
          best = det
          x = i
          y = j
        }
      }
    if (best < 0.001) return null
    const grid = seq(9).flatMap((i) =>
      seq(9).map((j) => {
        const p = correct(a.map((v, k) => v + 0.09 * ((i - 4) * dirs[x][k] + (j - 4) * dirs[y][k])))
        if (!p || distance(a, p) > 0.7 || !regular(p)) return null
        return { p, u: wrap(p[x] - a[x]), v: -wrap(p[y] - a[y]) }
      }),
    )
    const radius = Math.max(0.01, ...grid.map((q) => (q ? Math.max(Math.abs(q.u), Math.abs(q.v)) : 0)))
    for (const q of grid)
      if (q) {
        q.u = 140 + (q.u * 104) / radius
        q.v = 130 + (q.v * 104) / radius
      }
    return { grid, x, y, radius }
  }, [a])
  if (!points) return <p>这里的约束可能退化，暂时无法画出可靠的二维网格。试试其他构型。</p>
  return (
    <>
      <svg viewBox="0 0 280 260" className="patch" aria-label="邻近闭环采样">
        <path d="M13 130H265M140 12V246" stroke="#bdd4d0" />
        <g fontSize="12" fill="#385963">
          <text x="249" y="123">
            Δθ{points.x + 1}
          </text>
          <text x="145" y="16">
            Δθ{points.y + 1}
          </text>
        </g>
        {points.grid.map(
          (q, i) =>
            q && (
              <g key={i}>
                {[i + 9, ...(i % 9 === 8 ? [] : [i + 1])].map((k) => {
                  const r = points.grid[k]
                  return r && distance(q.p, r.p) < 0.16 ? (
                    <line key={k} x1={q.u} y1={q.v} x2={r.u} y2={r.v} stroke="#96bcbe" />
                  ) : null
                })}
                <circle
                  cx={q.u}
                  cy={q.v}
                  r={i === 40 ? 6 : 4}
                  fill={i === 40 ? 'coral' : '#008b78'}
                  onClick={() => choose(q.p)}
                  style={{ cursor: 'pointer' }}
                />
              </g>
            ),
        )}
      </svg>
      <p>
        用关节 {points.x + 1}、{points.y + 1} 的角度变化显示邻近闭环。每轴范围约为 ±
        {((points.radius * 180) / pi).toFixed(1)}°。点选网格重新计算，空缺表示样本未通过检查。
      </p>
    </>
  )
}
