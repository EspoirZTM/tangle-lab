import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, Trophy, ChevronDown, Info } from 'lucide-react'
import {
  names,
  presets,
  pi,
  forward,
  twist,
  regular,
  collision,
  wrap,
  degrees,
  bridge,
  angles,
  flatArcs,
} from './space'
import { Cloud, Patch } from './World'
import { Seg } from './Tools'
import { enumerate } from './plane'
import { defaults, useApp, navigate } from './store'
import { Lab, Icon, Step, Toggle, Dock, Dialog, MathText, useTime } from './Tools'
import { Toy, Hint, Mode } from './Toy'
function Sketch({ index }: { index: number }) {
  return (
    <svg viewBox="0 0 246 143" className="sketch">
      <defs>
        <pattern id="dots" width="13" height="13" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r=".85" fill="#bedcd4" />
        </pattern>
        <linearGradient id="arc" x1=".2" x2=".6" y1="0" y2="1">
          <stop stopColor="#32c5b0" />
          <stop offset="1" stopColor="#00998a" />
        </linearGradient>
      </defs>
      <rect width="246" height="143" fill="url(#dots)" />
      {index === 0 ? (
        <g stroke="#29465b" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M69 21V112H167 M69 90h22v22" strokeDasharray="4 4" />
          <path d="M69 27A85 85 0 0 1 154 112" stroke="#124457" strokeWidth="24" />
          <path d="M69 27A85 85 0 0 1 154 112" stroke="url(#arc)" strokeWidth="20" />
          <path d="M72 22A90 90 0 0 1 159 108" stroke="#95edde" strokeWidth="3" />
          <path
            d="M69 16a4 11 0 1 0 .1 22a4 11 0 1 0 -.1-22M143 112a11 4 0 1 0 22 0a11 4 0 1 0 -22 0"
            fill="#9de8dc"
          />
          <path d="M69 71A41 41 0 0 1 110 112" stroke="#f37848" strokeWidth="2" />
          <circle cx="69" cy="112" r="2.7" fill="#20384a" />
          <path d="M197 37Q176 31 149 55l3-10m-3 10 10-1" />
          <g stroke="none" fill="#1d394b" fontFamily="Georgia,serif" fontStyle="italic" fontSize="17">
            <text x="52" y="77">
              r
            </text>
            <text x="111" y="130">
              r
            </text>
            <text x="188" y="27">
              ¼
            </text>
            <text x="89" y="85" fill="#df5927" fontWeight="bold">
              90°
            </text>
          </g>
        </g>
      ) : (
        <g transform="translate(123 70)">
          {Array.from({ length: 8 }, (_, i) => (
            <g transform={'rotate(' + i * 45 + ')'} key={i}>
              <path
                d="M0 -45Q35 -28 32 -32"
                fill="none"
                stroke={i % 2 ? '#ffa741' : '#08ae98'}
                strokeWidth="12"
                strokeLinecap="round"
              />
              <circle cy="-45" r="4" fill="white" stroke="#153950" strokeWidth="1.6" />
              <path
                d={'M0 -45L0 ' + (-45 + (index === 1 ? 38 : 12))}
                stroke="#244a59"
                strokeDasharray="3 2"
              />
            </g>
          ))}
        </g>
      )}
    </svg>
  )
}
const notes = [
  [
    '为什么是四分之一圆？',
    '每一节都是一段 90° 的圆弧。转动连接处，圆弧的弯曲程度不变，改变的是它所在的平面。',
    '用半径 r、起点 p 和两端互相垂直的单位切向量 u、v 表示一节。让参数 t 从 0 走到 π/2，就能画出整段弧。',
    'p(t)=p+r(u\\sin t+v(1-\\cos t))',
  ],
  [
    '几节才能平放？',
    '关节的切线在水平和竖直之间交替。想让首尾对齐，两组方向都要能两两抵消。',
    '位置闭合要求所有关节切向量之和为零。水平向左和向右一样多，竖直向上和向下一样多。两组各占一半，所以节数是 4 的倍数。',
    'n=4k,\\quad k=1,2,3,\\ldots',
  ],
  [
    '八节有多自由？',
    '闭合时，转动一个关节，其他关节也得跟着动。试着拖一拖白色圆点，观察整条链的变化。',
    '固定整体姿态后，八个扭转角满足六个闭合方程。仅在方程的导数满秩时，附近的形状可用两个独立参数描述。',
    '8-6=2',
  ],
]
export function Manual() {
  const [n, N] = useState(0),
    [dialog, open] = useState(false)
  const { s, set } = useApp()
  const note = notes[n]
  return (
    <>
      <div className="pager">
        <span>几何笔记 · 0{n + 1} / 03</span>
        <Icon label="上一篇" onClick={() => N((n + 2) % 3)}>
          <ChevronLeft />
        </Icon>
        <Icon label="下一篇" onClick={() => N((n + 1) % 3)}>
          <ChevronRight />
        </Icon>
      </div>
      <Sketch index={n} />
      <h2>{note[0]}</h2>
      <p>{note[1]}</p>
      <button className="textBtn" onClick={() => open(true)}>
        深入了解 <ArrowRight />
      </button>
      <div className="challenge">
        <h4>
          <Trophy />
          动手挑战
        </h4>
        <h3>把它变成花生形</h3>
        <p>只用 8 节，试着把扭扭乐放平，拼成两头圆鼓鼓的花生。</p>
        {s.a.length === 8 &&
        s.a.every((v) => Math.abs(Math.sin(v)) < 0.025) &&
        forward(s.a).residual < 1e-6 &&
        !collision(s.a) ? (
          <b>✓ 挑战完成！</b>
        ) : (
          <button
            onClick={() => set({ page: 1, planeMode: 1, flatN: 8, turns: 'LLRLLLLL', w: enumerate(8)[0] })}
          >
            开始挑战 <ArrowRight />
          </button>
        )}
      </div>
      {dialog && (
        <Dialog title={note[0]} close={() => open(false)}>
          <Sketch index={n} />
          <p>{note[2]}</p>
          <MathText tex={note[3]} />
          <p>{note[1]}</p>
          <button className="primary" onClick={() => navigate(n === 2 ? 3 : 1)}>
            前往相关实验 <ArrowRight />
          </button>{' '}
          <button className="secondary" onClick={() => navigate(5)}>
            查阅论文
          </button>
        </Dialog>
      )}
    </>
  )
}
function MapView({ a, choose, trail }: { a: number[]; choose: (a: number[]) => void; trail: number[][] }) {
  const [mode, M] = useState(0)
  const [samples, S] = useState<number[][]>([])
  const {
    s: { project: axes },
    set,
  } = useApp()
  const A = (project: number[]) => set({ project })
  useEffect(() => {
    const w = new Worker(new URL('./calc.worker.ts', import.meta.url), { type: 'module' })
    w.onmessage = (e) => S(e.data)
    w.postMessage({})
    return () => w.terminate()
  }, [])
  const xy = (b: number[]) => [141 + (114 * b[axes[0]]) / pi, 129 - (114 * b[axes[1]]) / pi]
  const [x, y] = xy(a)
  return (
    <>
      <Seg value={mode} change={M} labels={['双角', '点云', '局部']} />
      {mode === 1 ? (
        <Cloud a={a} samples={samples} choose={choose} />
      ) : mode === 2 ? (
        <Patch a={a} choose={choose} />
      ) : (
        <>
          <svg
            className="map"
            viewBox="0 0 280 262"
            onClick={(e) => {
              const m = e.currentTarget.getScreenCTM()!.inverse(),
                p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m)
              const d = (b: number[]) => {
                const [u, v] = xy(b)
                return Math.hypot(p.x - u, p.y - v)
              }
              if (samples.length) {
                const best = samples.reduce((a, b) => (d(a) < d(b) ? a : b))
                if (d(best) <= 7) choose(best)
              }
            }}
          >
            <path d="M27 15h228v228H27Z M141 15V243M27 129H255" fill="none" stroke="#a7c0c3" />
            {samples.map((b, i) => {
              const [u, v] = xy(b)
              return <circle key={i} cx={u} cy={v} r="2" fill="#0c9b8c" opacity=".53" />
            })}
            <path
              d={trail
                .map(
                  (b, i) =>
                    (i && axes.every((k) => Math.abs(b[k] - trail[i - 1][k]) < pi) ? 'L' : 'M') +
                    xy(b).join(' '),
                )
                .join(' ')}
              stroke="#ff763a"
              strokeWidth="2"
              fill="none"
            />
            <circle cx={x} cy={y} r="5" stroke="white" strokeWidth="2" fill="#f35529" />
            <g fontSize="11" fill="#365268">
              <text x="22" y="256">
                −π
              </text>
              <text x="250" y="256">
                π
              </text>
              <text x="11" y="22">
                π
              </text>
              <text x="7" y="244">
                −π
              </text>
            </g>
          </svg>
          <div className="row">
            {axes.map((v, i) => (
              <select
                key={i}
                value={v}
                onChange={(e) => A(axes.map((x, j) => (i === j ? +e.target.value : x)))}
              >
                {a.map((_, k) => (
                  <option key={k} value={k} disabled={k === axes[1 - i]}>
                    {i ? '纵' : '横'}轴 · 关节 {k + 1}
                  </option>
                ))}
              </select>
            ))}
          </div>
          <p>点选绿色样本还原闭环。不同形状的投影可能重叠，这张图仅显示数值采样。</p>
        </>
      )}
    </>
  )
}
export default function Free({ space = false }: { space?: boolean }) {
  const { s, set, notify } = useApp(),
    [duration, durationMs] = useState(12000),
    clock = useTime(duration, false),
    [more, M] = useState(false)
  const [trail, T] = useState<number[][]>([]),
    [replay, B] = useState(false)
  const [mark, markA] = useState<number[] | null>(null)
  const a = s.a,
    n = a.length
  const current =
    replay && trail.length && trail[0].length === n
      ? trail[Math.round(clock.progress * (trail.length - 1))]
      : a
  useEffect(() => {
    if (replay && trail.at(-1) !== a && trail.at(-1)?.some((x, i) => x !== a[i])) {
      B(false)
      T([])
      clock.seek(0)
      durationMs(12000)
    }
  }, [a])
  const data = useMemo(() => forward(current), [current])
  const closed = data.residual < 1e-6
  const turn = (i: number, dx: number) => {
    const t = useApp.getState().s
    if (!dx) return
    const base = replay ? current : t.a
    const b = t.closed ? twist(base, i, dx, t.protect) : base.map((x, j) => (j === i ? wrap(x + dx) : x))
    if (base === b || (t.protect && collision(b))) {
      notify('已停在上一个可行位置，可以换个关节试试')
      return
    }
    if (replay) {
      clock.seek(0)
      durationMs(12000)
    }
    B(false)
    set({ a: b, preset: -1, selected: i }, false)
    if (space) T((prev) => [...(prev.length && !replay ? prev.slice(-500) : [base]), b])
  }
  function choose(b: number[], preset = -1) {
    if (s.protect && collision(b)) {
      notify('检测到自接触，请先关闭碰撞限制')
      return
    }
    const animated =
      preset >= 0 && closed && current.length === 8 && !matchMedia('(prefers-reduced-motion: reduce)').matches
    const path = animated ? bridge(current, b, s.protect) : null
    if (animated && !path) notify('未找到连续路径，直接显示目标构型')
    clock.seek(0)
    durationMs(path ? Math.max(900, path.length * 42) : 12000)
    B(!!path)
    if (path) clock.run(true)
    T(path ?? [b])
    set({ a: b, preset, closed: true, selected: 0, zoom: 1 })
  }
  function count(k: number) {
    const a =
      k === 8
        ? presets[0]
        : k % 4 === 0 && k <= 20
          ? angles(flatArcs(enumerate(k)[0]))
          : Array.from({ length: k }, (_, i) => (i % 2 ? 2.4 : -2.4))
    clock.seek(0)
    B(false)
    T([])
    durationMs(12000)
    set({ a, protect: false, closed: k === 8, preset: k === 8 ? 0 : -1, selected: 0, zoom: 1 })
  }
  function tryBridge() {
    if (!mark) {
      markA(current)
      notify('已标记起点，再选一个形状')
      return
    }
    const route = bridge(mark, current, s.protect)
    markA(null)
    if (!route) {
      notify('局部延拓未找到路径，可尝试更近的两个构型')
      return
    }
    durationMs(Math.max(1800, route.length * 80))
    T(route)
    B(true)
    clock.seek(0)
    clock.run(true)
  }
  const slider = (
    <>
      <div className="row">
        <span>关节角度</span>
        <b className="read">{degrees(current[s.selected])}°</b>
      </div>
      <input
        type="range"
        style={{
          background:
            'linear-gradient(to right,var(--teal) ' +
            (degrees(current[s.selected]) + 180) / 3.6 +
            '%,#dfe6e7 0)',
        }}
        aria-label="关节角度"
        min="-180"
        max="180"
        value={degrees(current[s.selected])}
        onPointerDown={() => set({})}
        onChange={(e) => turn(s.selected, (+e.target.value * pi) / 180 - current[s.selected])}
      />
      <div className="marks">
        <span>−180°</span>
        <span>0°</span>
        <span>180°</span>
      </div>
    </>
  )
  const left = (
    <>
      {!space && (
        <>
          <div className="row">
            <strong>链节数量</strong>
            <Step value={n} min={n <= 4} max={n >= 20} minus={() => count(n - 2)} plus={() => count(n + 2)} />
          </div>
        </>
      )}
      <label>构型预设</label>
      <div className="selectBox">
        <BoxIcon />
        <select
          aria-label="构型预设"
          value={s.preset}
          onChange={(e) => choose(presets[+e.target.value], +e.target.value)}
        >
          <option value={-1} disabled>
            自定义
          </option>
          {names.map((l, i) => (
            <option key={l} value={i}>
              {l}
            </option>
          ))}
        </select>
        <ChevronDown />
      </div>
      <hr />
      <div className="row">
        <strong>选择关节</strong>
        <span className="muted">
          {s.selected + 1} / {n}
        </span>
      </div>
      <div className={'joints ' + (space ? 'large' : '')}>
        {current.map((x, i) => (
          <button
            key={i}
            className={s.selected === i ? 'active' : ''}
            onClick={() => set({ selected: i, markers: true }, false)}
          >
            {i + 1}
            {space && (
              <>
                <i className="angleTick" style={{ transform: 'rotate(' + x + 'rad)' }} />
                <small>{degrees(x)}°</small>
              </>
            )}
          </button>
        ))}
      </div>
      {slider}
      <hr />
      {!space &&
        (n === 8 ? (
          <Toggle
            label="保持闭合"
            value={s.closed}
            change={() => {
              if (!s.closed && !closed) {
                notify('请先选择一个闭合预设')
                return
              }
              set({ closed: !s.closed })
            }}
          />
        ) : (
          <button
            className="textBtn"
            onClick={() =>
              set({ page: 1, planeMode: 1, flatN: n, turns: '', w: enumerate(n % 4 === 0 ? n : n - 2)[0] })
            }
          >
            试试能否展平 <ArrowRight />
          </button>
        ))}
      <details className="cameraChoices">
        <summary>调整视角</summary>
        <div className="row">
          {['正面', '俯视', '侧面', '初始'].map((t, i) => (
            <button
              key={i}
              onClick={() => {
                clock.seek(0)
                B(false)
                set({ rotation: [[0, 0, 0], [-pi / 2, 0, 0], [0, pi / 2, 0], defaults.rotation][i], zoom: 1 })
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </details>
      <Toggle label="显示关节" value={s.markers} change={() => set({ markers: !s.markers })} />
      <Toggle label="显示切线" value={s.tangent} change={() => set({ tangent: !s.tangent })} />
      {space && (
        <Toggle
          label="限制自交"
          value={s.protect}
          change={() => {
            if (!s.protect && collision(a)) notify('当前有自接触，请先换一个构型')
            else {
              set({ protect: !s.protect })
              T([])
              markA(null)
              B(false)
            }
          }}
        />
      )}
      <hr />
      <div className="status">
        <i className={closed ? '' : 'open'} />
        {closed ? '首尾已闭合' : '首尾未闭合'}
        <Icon label="闭合详情" onClick={() => M(!more)}>
          <Info />
        </Icon>
      </div>
      {(more || space) && (
        <div className="details">
          闭合残差 {data.residual.toExponential(2)}
          <br />
          {closed
            ? regular(current)
              ? '正则点 · 局部自由度 ' + (n - 6)
              : '约束降秩 · 自由度需另行分析'
            : '自由链 · 角度未约束'}
          <br />
          {collision(current) ? '检测到近接触' : '未检测到近接触'}（管径采样）
        </div>
      )}
    </>
  )
  const right = space ? (
    <>
      <MapView
        a={current}
        choose={choose}
        trail={replay ? trail.slice(0, Math.round(clock.progress * trail.length)) : trail}
      />
      <hr />
      <h3>运动轨迹 · {trail.length} 帧</h3>
      <p>拖动关节自动记录。也可以标记两个位置，尝试沿闭合曲面连接它们。</p>
      <div className="row">
        <button className="primary" onClick={tryBridge}>
          {mark ? '连接到此处' : '标记起点'}
        </button>
        <button
          className="secondary"
          disabled={trail.length < 2}
          onClick={() => {
            B(true)
            clock.seek(0)
            clock.run(true)
          }}
        >
          回放
        </button>
      </div>
      <button
        className="textBtn"
        onClick={() => {
          T([])
          B(false)
          markA(null)
          clock.seek(0)
        }}
      >
        清除记录
      </button>
      <details>
        <summary>为什么有两个自由度？</summary>
        <p>{notes[2][2]} 这里保留关节编号。管径限制通过离散采样近似判断，不能证明整段运动无碰撞。</p>
        <MathText tex="\dim=8-6=2" />
      </details>
    </>
  ) : (
    <Manual />
  )
  return (
    <Lab left={left} right={right} rightTitle={space ? '构型地图' : '数学手册'} wide={space}>
      <Mode />
      <Toy arcs={data.arcs} drag={turn} motion={replay ? 0 : clock.progress * 2 * pi} />
      <Hint />
      <Dock
        {...clock}
        label={replay ? '回放轨迹' : '播放旋转'}
        customReset={() => {
          clock.seek(0)
          durationMs(12000)
          B(false)
          T([])
          markA(null)
          set({ ...defaults, page: s.page })
        }}
      />
    </Lab>
  )
}
function BoxIcon() {
  return (
    <svg viewBox="0 0 24 24">
      <path d="M9 3h6l6 6v6l-6 6H9l-6-6V9Z" stroke="currentColor" fill="none" strokeWidth="2" />
    </svg>
  )
}
