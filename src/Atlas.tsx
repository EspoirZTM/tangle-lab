import { useEffect, useMemo, useState, useRef } from 'react'
import { ArrowRight, RotateCcw, Download, PenLine, Upload } from 'lucide-react'
import { useApp } from './store'
import { Lab, Toggle, MathText, Seg, Dock, useTime, Dialog } from './Tools'
import { planarTrial, bounded, dual, info, valid, ascii, enumerate, canon, shift, D, type P } from './plane'
import { angles, flatArcs, pi } from './space'
export const colors = ['#078e89', '#f37842', '#3989df', '#f3af15']
export function Drawing({
  w,
  grid = false,
  network = false,
  edgeCount = Infinity,
  fill = false,
  tiny = false,
  progress,
  duo = false,
  angle = 0,
  choose,
  selected = [],
  highlight = [],
}: {
  w: string
  grid?: boolean
  network?: boolean
  edgeCount?: number
  fill?: boolean
  tiny?: boolean
  progress?: number
  duo?: boolean
  angle?: number
  choose?: (i: number) => void
  selected?: number[]
  highlight?: number[]
}) {
  const { ps, sides, sign } = useMemo(() => info(w), [w])
  const graph = useMemo(() => (network ? dual(w) : null), [w, network])
  const n = w.length
  const xs = ps.map((e) => e.q[0]),
    ys = ps.map((e) => e.q[1])
  const l = Math.min(...xs),
    r = Math.max(...xs),
    b = Math.min(...ys),
    t = Math.max(...ys)
  const dx = r - l,
    dy = t - b,
    pad = tiny ? 0.34 : choose ? 0.7 : 0.66
  const wide = angle ? (dx + dy) * 0.707 : dx,
    high = angle ? wide : dy
  const shape = ps.map((_, i) => 'A.5 .5 0 0 ' + (sides[i] > 0 ? 1 : 0) + ' ' + ps[(i + 1) % n].q.join(' '))
  const k = progress == null ? 0 : Math.min(n - 1, Math.floor(progress * n)),
    theta = (((progress || 0) * n - k) * pi) / 2
  const { q, v } = ps[k],
    u = ps[(k + 1) % n].v,
    pt = shift(shift(q, v, Math.sin(theta) * 0.5), u, (1 - Math.cos(theta)) * 0.5)
  const dir = shift([v[0] * Math.cos(theta), v[1] * Math.cos(theta)], u, Math.sin(theta))
  const stroke = tiny ? 0.163 : n > 40 ? 0.095 : 0.128
  return (
    <svg
      className="drawing"
      xmlns="http://www.w3.org/2000/svg"
      viewBox={[-wide / 2 - pad, -high / 2 - pad, wide + 2 * pad, high + 2 * pad].join(' ')}
      role="img"
      aria-label={n + ' 节构型'}
    >
      <g
        transform={
          'rotate(' + -angle + ') scale(1,-1) translate(' + [-(l + r) / 2, -(b + t) / 2].join(' ') + ')'
        }
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {fill && <path d={'M' + ps[0].q.join(' ') + shape.join('') + 'Z'} fill="#ffdb87" fillOpacity=".6" />}
        {grid && (
          <polyline
            points={ps
              .map((e) => e.a.join(','))
              .concat('0,0')
              .join(' ')}
            fill="none"
            stroke="#7793aa"
            strokeDasharray=".09 .06"
            strokeWidth=".035"
          />
        )}
        {ps.map(({ q }, i) => (
          <path
            key={i}
            d={'M' + q.join(' ') + shape[i]}
            stroke={
              highlight.length
                ? highlight.includes(i)
                  ? '#f5703f'
                  : '#245566'
                : duo
                  ? sides[i] === sign
                    ? colors[0]
                    : colors[1]
                  : '#0c7979'
            }
            fill="none"
            strokeWidth={stroke}
          />
        ))}
        {graph && (
          <g fill="#235496" stroke="#235496" strokeWidth=".045">
            {graph.lines.map(([a, b], i) => (
              <path
                key={i}
                opacity={i < edgeCount ? 1 : 0.12}
                strokeWidth={i === edgeCount - 1 ? 0.083 : 0.045}
                d={'M' + a + 'L' + b}
              />
            ))}
            {graph.dots.map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r=".088" />
            ))}
          </g>
        )}
        {choose &&
          ps.map(({ q: [x, y] }, i) => (
            <g key={i} onClick={() => choose(i)} className="point">
              <circle cx={x} cy={y} r=".22" fill="transparent" />
              <circle
                cx={x}
                cy={y}
                r={selected.includes(i) ? 0.155 : 0.088}
                stroke="#193f53"
                strokeWidth=".028"
                fill={selected.includes(i) ? '#ffbd2b' : 'white'}
              />
            </g>
          ))}
        {progress != null && (
          <g
            transform={
              'translate(' + pt.join(' ') + ') rotate(' + (Math.atan2(dir[1], dir[0]) * 180) / pi + ')'
            }
          >
            <path d="M0 0H.65l-.11 .07v-.14l.11 .07" stroke="#19364f" strokeWidth=".045" />
            <circle r=".102" fill="#ffbd24" stroke="#19364f" strokeWidth=".028" />
          </g>
        )}
      </g>
    </svg>
  )
}
export function saveGraphic(svg: SVGSVGElement, format: string) {
  const copy = svg.cloneNode(true) as SVGSVGElement
  const { width, height } = svg.viewBox.baseVal
  copy.setAttribute('width', String(1600))
  copy.setAttribute('height', String(Math.round((1600 * height) / width)))
  const blob = new Blob([new XMLSerializer().serializeToString(copy)], {
    type: 'image/svg+xml;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  function download(src: string) {
    const a = document.createElement('a')
    a.download = 'tangle.' + format
    a.href = src
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 500)
  }
  if (format === 'svg') download(url)
  else {
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      const ctx = c.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      download(c.toDataURL())
    }
    img.src = url
  }
}
function Editor({ close }: { close: () => void }) {
  const { set, notify } = useApp()
  const [track, T] = useState<P[]>([]),
    down = useRef(false)
  const grid = Array.from({ length: 17 }, () => Array(17).fill('_'))
  let count = 0
  for (let i = 0; i < track.length; i++) {
    const [x, y] = track[i]
    grid[y * 2][x * 2] = '*'
    if (i > 0) {
      const [a, b] = track[i - 1]
      if (grid[y + b][x + a] === '_') count++
      grid[y + b][x + a] = x === a ? '|' : '-'
    }
  }
  const code = ascii(grid.map((row) => row.join('')).join(';'))
  const ok = valid(code) && info(code).m === count
  function add(x: number, y: number) {
    if (x < 0 || x > 8 || y < 0 || y > 8) return
    T((prev) => {
      if (!prev.length) return [[x, y]]
      const [u, v] = prev.at(-1)!
      if ((x !== u && y !== v) || (u === x && v === y)) return prev
      const steps = Math.abs(x - u) + Math.abs(y - v)
      return prev.concat(
        Array.from({ length: steps }, (_, i): P => [
          u + Math.sign(x - u) * (i + 1),
          v + Math.sign(y - v) * (i + 1),
        ]),
      )
    })
  }
  return (
    <Dialog title="画出对偶图" close={close}>
      <p>点选起点，再点击或拖到相邻格点。沿原边折返可添加分支。预览会自动绕出圆弧边界。</p>
      <svg
        className="edit"
        viewBox="0 0 300 300"
        onPointerDown={(e) => {
          down.current = true
          e.currentTarget.setPointerCapture(e.pointerId)
          const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
            e.currentTarget.getScreenCTM()!.inverse(),
          )
          add(Math.round((p.x - 30) / 30), Math.round((p.y - 30) / 30))
        }}
        onPointerMove={(e) => {
          if (!down.current) return
          const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
            e.currentTarget.getScreenCTM()!.inverse(),
          )
          const x = Math.round((p.x - 30) / 30),
            y = Math.round((p.y - 30) / 30)
          if (x >= 0 && x <= 8 && y >= 0 && y <= 8) add(x, y)
        }}
        onPointerUp={() => (down.current = false)}
        onPointerCancel={() => (down.current = false)}
      >
        <polyline
          points={track.map(([x, y]) => [30 + x * 30, 30 + y * 30].join(',')).join(' ')}
          stroke="#079989"
          strokeWidth="5"
          fill="none"
        />
        {Array.from({ length: 81 }, (_, i) => (
          <circle key={i} cx={30 + (i % 9) * 30} cy={30 + Math.floor(i / 9) * 30} r="4" fill="#354e68" />
        ))}
      </svg>
      <div className="row" style={{ minHeight: 82 }}>
        {ok ? (
          <>
            <div style={{ width: 86, height: 78 }}>
              <Drawing w={code} tiny angle={45} />
            </div>
            {code.length} 节
          </>
        ) : (
          <small>{track.length ? '请填满内孔或退回一步' : '等待起点'}</small>
        )}
        <button className="secondary" onClick={() => T(track.slice(0, -1))}>
          退一步
        </button>
        <button className="textBtn" onClick={() => T([])}>
          清空
        </button>
      </div>
      <button
        className="primary"
        disabled={!ok}
        onClick={() => {
          if (ok) {
            set({ w: code, planeMode: 0, mode: 2 })
            close()
            notify('已载入设计')
          }
        }}
      >
        载入实验台
      </button>
    </Dialog>
  )
}
function Search({ close }: { close: () => void }) {
  const { s, set, notify } = useApp()
  const [input, I] = useState(''),
    [busy, B] = useState(false),
    [out, O] = useState<ReturnType<typeof bounded>>()
  const ref = useRef<Worker | null>(null)
  useEffect(() => () => ref.current?.terminate(), [])
  function start() {
    let end = ''
    try {
      end = ascii(input)
    } catch {}
    if (end.length !== s.w.length || !valid(end)) {
      notify('目标必须是同节数的有效构型')
      return
    }
    const worker = new Worker(new URL('./calc.worker.ts', import.meta.url), { type: 'module' })
    ref.current = worker
    B(true)
    O(undefined)
    worker.onmessage = (e) => {
      O(e.data)
      B(false)
      worker.terminate()
    }
    worker.postMessage({ start: s.w, end, rule: s.rule })
  }
  return (
    <Dialog title="搜索变形路径" close={close}>
      <p>
        从当前 {s.w.length} 节构型出发，输入同节数目标的 NEWS 序列或 ASCII 对偶图。最多展开{' '}
        {s.w.length > 100 ? 5 : 160} 个节点。
      </p>
      <textarea rows={3} aria-label="目标编码" value={input} onChange={(e) => I(e.target.value)} />
      <p>规则与连通性实验同步 · {s.rule === 'R' ? '反射' : s.rule === 'T' ? '平移' : '反射和平移'}</p>
      <button className="primary" disabled={busy} onClick={start}>
        {busy ? '搜索中…' : '开始搜索'}
      </button>
      {out && (
        <>
          <p>
            {out.state === 'limited'
              ? '已到搜索上限，尚不能确定是否可达'
              : out.state === 'exhausted'
                ? '已穷举，不可达'
                : '最短路径为 ' + (out.route.length - 1) + ' 步'}{' '}
            · 发现 {out.visited} 个构型
          </p>
          <div className="tiles">
            {out.route.map((w, i) => (
              <button
                key={i}
                className="tile"
                onClick={() => {
                  set({ w })
                  close()
                }}
              >
                {i}
                <Drawing w={w} tiny />
              </button>
            ))}
          </div>
        </>
      )}
    </Dialog>
  )
}
export function DesignButtons() {
  const { s, set, notify } = useApp(),
    [edit, E] = useState(0),
    [data, I] = useState(s.w)
  return (
    <>
      <div className="row">
        <button className="secondary" onClick={() => E(1)}>
          <PenLine />
          绘制
        </button>
        <button
          className="secondary"
          onClick={() => {
            I(s.w)
            E(2)
          }}
        >
          <Upload />
          导入
        </button>
      </div>
      {s.w.length > 20 && s.page === 1 && (
        <button className="textBtn" onClick={() => E(3)}>
          搜索到指定目标的路径 <ArrowRight />
        </button>
      )}
      {edit === 3 && <Search close={() => E(0)} />}
      {edit === 1 && <Editor close={() => E(0)} />}
      {edit === 2 && (
        <Dialog title="导入平面构型" close={() => E(0)}>
          <p>粘贴 NEWS 方向序列、ASCII 对偶图或 Tangle Designer 链接。</p>
          <textarea rows={6} value={data} onChange={(e) => I(e.target.value)} />
          <button className="textBtn" onClick={() => I('______*;______|;*-*-*-*')}>
            填入示例
          </button>
          <br />
          <button
            className="primary"
            onClick={() => {
              try {
                const w = ascii(data)
                if (valid(w) && w.length <= 400) {
                  set({ w, planeMode: 0 })
                  E(0)
                  return
                }
              } catch {}
              notify('请检查方向、闭合、自交和节数（上限 400）')
            }}
          >
            载入构型
          </button>
        </Dialog>
      )}
    </>
  )
}
function Flatten({ go }: { go: () => void }) {
  const { s, set } = useApp(),
    clock = useTime(9000)
  const n = s.flatN
  const initial = planarTrial(n)
  const U = (v: number[] | null) => set({ turns: v ? v.map((t) => (t > 0 ? 'L' : 'R')).join('') : '' })
  const sides = s.turns ? Array.from(s.turns, (c) => (c === 'L' ? 1 : -1)) : initial
  let dir = 0
  const word = sides
    .map((x) => {
      const c = D[dir]
      dir = (dir + x + 4) % 4
      return c
    })
    .join('')
  const ok = valid(word) && dir === 0
  let p: P = [0, 0],
    total = 0
  const pos = clock.progress * n
  const list = sides.map((side) => {
    const a: P = [...p],
      angle = (total * pi) / 2,
      t: P = [Math.cos(angle), Math.sin(angle)]
    total += side
    const u: P = [Math.cos((total * pi) / 2), Math.sin((total * pi) / 2)]
    p = shift(shift(p, t), u)
    return { a, t, u, b: p, angle, side }
  })
  const k = Math.min(n - 1, Math.floor(pos)),
    { a, t, u, angle, side } = list[k],
    f = ((pos - k) * pi) / 2
  const point = shift(shift(a, t, Math.sin(f)), u, 1 - Math.cos(f)),
    theta = angle + f * side
  const xs = list.flatMap((e) => [e.a[0], e.b[0]]),
    ys = list.flatMap((e) => [-e.a[1], -e.b[1]])
  const x = Math.min(...xs),
    y = Math.min(...ys)
  return (
    <Lab
      leftTitle="展平实验"
      left={
        <>
          <button className="textBtn" onClick={go}>
            ← 返回平面图鉴
          </button>
          <hr />
          <div className="row">
            <b>链节数量</b>
            <b className="read">{n} 节</b>
          </div>
          <input
            aria-label="展平节数"
            type="range"
            min={4}
            max={20}
            step={2}
            value={n}
            onChange={(e) => {
              set({ flatN: +e.target.value, turns: '' })
              clock.seek(0)
            }}
          />
          <div className="marks">
            <span>4</span>
            <span>12</span>
            <span>20</span>
          </div>
          <hr />
          <h3>翻转弧段</h3>
          <p>点击圆弧改变转向。让起点和终点重合，且切线同向。</p>
          <p className="legend">
            <b>● 左转 {sides.filter((x) => x > 0).length}</b>　
            <em>● 右转 {sides.filter((x) => x < 0).length}</em>
          </p>
          <Toggle label="方向方格" value={s.grid} change={() => set({ grid: !s.grid })} />
          <button className="textBtn" onClick={() => U(null)}>
            <RotateCcw />
            恢复示例
          </button>
          <div className="joints">
            {sides.map((side, i) => (
              <button
                key={i}
                style={{ color: side === 1 ? colors[0] : colors[1] }}
                aria-label={'翻转第 ' + (i + 1) + ' 节'}
                onClick={() => U(sides.map((v, j) => (i === j ? -v : v)))}
              >
                {i + 1} {side === 1 ? '↶' : '↷'}
              </button>
            ))}
          </div>
          <hr />
          <h3>{ok ? '✓ 平面闭合成功' : n % 4 ? '该节数无法展平' : '继续尝试'}</h3>
          <p>
            首尾间距 {Math.hypot(...p).toFixed(2)} r<br />
            末端切向偏差 {Math.min(dir, 4 - dir) * 90}°
          </p>
          {!ok && n % 4 === 0 && (
            <button className="textBtn" onClick={() => U(null)}>
              查看一个可行解
            </button>
          )}
          {ok && (
            <button
              className="primary"
              onClick={() =>
                set({
                  page: 0,
                  planeMode: 0,
                  a: angles(flatArcs(word)),
                  selected: 0,
                  closed: n === 8,
                  preset: -1,
                })
              }
            >
              带回三维实验台
            </button>
          )}
        </>
      }
      right={
        <>
          <h3>切线转了多少？</h3>
          <svg className="compass" viewBox="-70 -67 140 134">
            <circle r="47" fill="#ebf8f5" stroke="#82c8be" />
            <path d="M-56 0H56M0 -56V56" stroke="#66878c" strokeDasharray="3 3" />
            <g transform={'rotate(' + (-theta * 180) / pi + ')'}>
              <path d="M0 0H47l-7-4v8l7-4" stroke="#00867d" fill="#00867d" strokeWidth="2" />
            </g>
          </svg>
          <h2>累计转角 {Math.round((theta * 180) / pi)}°</h2>
          <p>走完一圈共 {total * 90}°。简单闭曲线的总转角为 ±360°，但切线回到原方向时，位置未必重合。</p>
          <details open>
            <summary>为什么是 4 的倍数？</summary>
            <p>第 i 段的位移等于两端单位切向量之和乘以半径。闭合时，所有关节切向量的和为零。</p>
            <MathText tex="2r\sum_i v_i=0" />
            <p>
              水平与竖直切线交替出现，向左和向右一样多。水平切线占总数一半，又是偶数，所以总数是 4
              的倍数。反过来，从一个圆起步，每沿直线加一个对偶图叶节点，恰好多 4 节。
            </p>
          </details>
        </>
      }
    >
      <div className="float caption">跟随小球，观察切线方向</div>
      <div className="stage">
        <svg viewBox={[x - 1.4, y - 1.4, Math.max(...xs) - x + 2.8, Math.max(...ys) - y + 2.8].join(' ')}>
          <g transform="scale(1,-1)">
            {list.map(({ a, b, t, side }, i) => (
              <g key={i}>
                {s.grid && (
                  <path
                    d={'M' + a + 'L' + shift(a, t) + 'L' + b}
                    stroke="#6486a2"
                    strokeWidth=".04"
                    fill="none"
                  />
                )}
                <path
                  className="point"
                  d={'M' + a + 'A1 1 0 0 ' + (side === 1 ? 1 : 0) + ' ' + b}
                  fill="none"
                  stroke={side === 1 ? colors[0] : colors[1]}
                  strokeWidth=".32"
                  onClick={() => U(sides.map((v, j) => (i === j ? -v : v)))}
                >
                  <title>第 {i + 1} 节 · 点击翻转</title>
                </path>
              </g>
            ))}
            <circle r=".11" fill="#fff" />
            <circle cx={p[0]} cy={p[1]} r=".11" fill="#193b51" />
            <g transform={'translate(' + point + ') rotate(' + (theta * 180) / pi + ')'}>
              <path d="M0 0H1.2l-.17 .09v-.18l.17 .09" stroke="#173b52" strokeWidth=".055" />
              <circle r=".18" fill="#ffc63c" stroke="#193b51" strokeWidth=".04" />
            </g>
          </g>
        </svg>
      </div>
      <Dock
        {...clock}
        customReset={() => {
          U(null)
          clock.seek(0)
        }}
      />
    </Lab>
  )
}
export default function Atlas() {
  const { s, set } = useApp(),
    { w } = s,
    n = w.length,
    clock = useTime()
  const [filled, F] = useState(true),
    [compare, C] = useState(''),
    ref = useRef<HTMLDivElement>(null)
  const list = useMemo(() => enumerate(n, s.mode), [n, s.mode])
  const { m, area } = info(w)
  if (s.planeMode === 1) return <Flatten go={() => set({ planeMode: 0 })} />
  function pick(w: string) {
    set({ w })
    clock.seek(0)
  }
  return (
    <Lab
      leftTitle="平面图鉴"
      left={
        <>
          <button
            className="primary full"
            onClick={() =>
              set({
                planeMode: 1,
                flatN: n <= 20 ? n : 8,
                turns:
                  n <= 20
                    ? info(w)
                        .sides.map((v) => (v > 0 ? 'L' : 'R'))
                        .join('')
                    : '',
              })
            }
          >
            能否展平？ <ArrowRight />
          </button>
          <hr />
          <label>链节数量</label>
          <Seg
            labels={['4', '8', '12', '16', '20']}
            value={n / 4 - 1}
            change={(i) => {
              C('')
              pick(enumerate(4 * i + 4)[0])
            }}
          />
          <label className="spaced">计数规则</label>
          <select value={s.mode} onChange={(e) => set({ mode: +e.target.value })}>
            <option value="2">合并旋转和镜像</option>
            <option value="1">只合并旋转</option>
            <option value="0">仅合并平移</option>
          </select>
          <hr />
          <h3>{list.length ? '共 ' + list.length + ' 种构型' : '自定义构型'}</h3>
          <div className="tiles">
            {list.map((word, i) => (
              <button
                key={word}
                title={'构型 ' + (i + 1)}
                onClick={() => pick(word)}
                aria-label={'构型 ' + (i + 1)}
                className={'tile ' + (canon(w, s.mode) === word ? 'active' : '')}
              >
                <Drawing w={word} tiny />
              </button>
            ))}
          </div>
          <DesignButtons />
          {n <= 20 && (
            <button
              className="textBtn spaced"
              onClick={() =>
                set({
                  page: 0,
                  a: angles(flatArcs(w)),
                  preset: -1,
                  selected: 0,
                  closed: n === 8,
                  protect: false,
                  zoom: 1,
                })
              }
            >
              带回三维实验台 <ArrowRight />
            </button>
          )}
          <hr />
          <Toggle label="填充面积" value={filled} change={() => F(!filled)} />
          <Toggle label="方格路径" value={s.grid} change={() => set({ grid: !s.grid })} />
          <Toggle label="对偶图" value={s.dual} change={() => set({ dual: !s.dual })} />
        </>
      }
      right={
        <>
          <h2>一样长，一样大吗？</h2>
          <p>每节半径取 1。点亮对偶图，数一数蓝色连线。每条边都让面积多出 4 个单位。</p>
          <div key={w} className="areaViz">
            <span />+
            <div>
              {Array.from({ length: m }, (_, i) => (
                <i key={i} />
              ))}
            </div>
          </div>
          <MathText tex="A=(4m+\pi)r^2" />
          <h3>
            面积 {area.toFixed(3)} · {m} 条边
          </h3>
          <p>
            {compare
              ? '对比构型面积 ' +
                info(compare).area.toFixed(3) +
                '，相差 ' +
                Math.abs(area - info(compare).area).toFixed(2)
              : '固定当前构型，再点选图鉴中的另一个形状。'}
          </p>
          <button className="secondary" onClick={() => C(compare ? '' : w)}>
            {compare ? '结束比较' : '固定对比'}
          </button>
          <hr />
          <details>
            <summary>编码与导出</summary>
            <h3>NEWS 方向序列</h3>
            <code>{w}</code>
            <p>每个字母是一个关节的切线方向。播放小球，沿圆弧读一周。</p>
            <div className="row">
              {['svg', 'png'].map((f) => (
                <button
                  key={f}
                  className="secondary"
                  onClick={() => saveGraphic(ref.current!.querySelector('svg')!, f)}
                >
                  <Download />
                  {f.toUpperCase()}
                </button>
              ))}
            </div>
          </details>
          {list.length > 1 && (
            <button
              className="textBtn spaced"
              onClick={() => {
                const from = enumerate(n).indexOf(canon(w))
                set({ page: 2, group: n, from, to: from ? 0 : 1 })
              }}
            >
              探索构型之间的路径 <ArrowRight />
            </button>
          )}
        </>
      }
    >
      <div className="float caption">
        {n} 节 · {list.length ? '构型 ' + (list.indexOf(canon(w, s.mode)) + 1) : '自定义'}
      </div>
      <div className="stage" ref={ref}>
        <Drawing w={w} fill={filled} grid={s.grid} network={s.dual} progress={clock.progress} duo />
        {compare && <Drawing w={compare} fill={filled} network={s.dual} />}
      </div>
      <Dock {...clock} />
    </Lab>
  )
}
