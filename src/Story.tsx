import { useEffect, useRef, useState } from 'react'
import { ArrowRight, FlaskConical, RotateCcw, ChevronRight, Pause, Play, MoveHorizontal } from 'lucide-react'
import { useApp, defaults } from './store'
import { Toy } from './Toy'
import { Drawing } from './Atlas'
import { Flight } from './Connect'
import { Seg, MathText, useTime } from './Tools'
import { enumerate, planarTrial, info, graph, vec, type Move } from './plane'
import { forward, pi, presets, twist, degrees, at } from './space'
import cases from './cases.json'
import { AngleWorld } from './World'
const chapters = [
  ['自由度', '一根扭扭乐，', '有多少自由？', '每一节都能转动。首尾接成环，扭动一个关节，其他关节会怎样？'],
  [
    '展平',
    '十八节，',
    '为什么放不平？',
    '先猜一猜，哪些长度能在桌面上围成一个圈？试完后，把每个关节的切线方向排在一起。',
  ],
  ['枚举', '一样长，', '一样大吗？', '十二节能围出三种基本形状。找出它们，再看看哪一种能装下更多的面积。'],
  [
    '连通性',
    '从这里，',
    '能走到哪里？',
    '选一个动作，看看哪一段离开桌面，又落到了哪里。每发现一条路，两个形状之间就多一根线。',
  ],
  [
    '锁定',
    '明明能动，',
    '为什么走不出去？',
    '试着离开这七个形状。无论怎样组合反射和平移，你都会回到这张小小的地图里。',
  ],
  [
    '构型空间',
    '把一个形状，',
    '变成一个点。',
    '一个角度可以用圆上的一点表示。两个角度呢？试着把参数纸的两对边依次粘起来。',
  ],
]
const small = enumerate(12)
function Thumb({ id }: { id: number }) {
  if (id === 2) return <Drawing w={small[2]} tiny />
  return (
    <svg
      viewBox="0 0 54 46"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {id === 0 ? (
        <g strokeWidth="6">
          <path d="M7 27Q6 9 22 16T46 14" stroke="#ef7341" />
          <path d="M46 14Q53 32 37 32" stroke="#efb732" />
          <path d="M37 32Q27 27 19 33T7 27" stroke="#009989" />
          <path d="M24 17q6 12 13 15" stroke="#4085d5" />
        </g>
      ) : id === 1 ? (
        <>
          <path d="M5 38h44M12 36A26 26 0 0 1 38 10" strokeWidth="5" />
          <path d="M37 10v26H12M30 36v-7h7" strokeDasharray="3 3" stroke="#ea883d" />
        </>
      ) : id === 5 ? (
        <g transform="rotate(-26 27 23)" strokeWidth="1.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <ellipse key={i} cx={27} cy={23} rx={15 + 2 * i} ry={5 + i * 2.5} />
          ))}
          {Array.from({ length: 10 }, (_, i) => (
            <ellipse
              key={i}
              cx={27 + 19 * Math.cos((i * pi) / 5)}
              cy={23 + 10 * Math.sin((i * pi) / 5)}
              rx="4"
              ry="5"
            />
          ))}
        </g>
      ) : (
        <>
          <path d="M7 16L27 6L47 17L38 38L13 35Z M7 16L38 38M27 6L13 35" />
          {[
            [7, 16],
            [27, 6],
            [47, 17],
            [38, 38],
            [13, 35],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="4" fill={i === 2 ? '#ef975e' : 'white'} />
          ))}
          {id === 4 && <path d="M2 22a25 20 0 1 0 50 0a25 20 0 1 0 -50 0" strokeDasharray="2 4" />}
        </>
      )}
    </svg>
  )
}
function Start() {
  const { s, set } = useApp()
  const [mode, M] = useState(0),
    [angle, A] = useState(1.1),
    [touched, T] = useState(false)
  const a = mode === 0 ? s.a : mode === 1 ? [0] : [angle, 0]
  const drag = (i: number, step: number) => {
    T(true)
    if (mode === 2) {
      A((v) => Math.max(-pi, Math.min(pi, v + step)))
      return
    }
    const old = useApp.getState().s.a
    set({ a: twist(old, i, step), selected: i, preset: -1 }, false)
  }
  const i = Math.min(s.selected, a.length - 1)
  return (
    <>
      <div className="art heroToy">
        <Toy story arcs={forward(a).arcs} drag={mode === 1 ? undefined : drag} />
        <div className="figureNo">
          FIG. 01　/　{a.length} 节 · {mode === 0 ? '闭环' : '开放链'}
        </div>
        <button
          className="redo"
          aria-label="恢复初始构型"
          onClick={() => {
            M(0)
            T(false)
            set({ a: presets[0], preset: 0, selected: 0, zoom: 1, rotation: defaults.rotation })
          }}
        >
          <RotateCcw />
        </button>
      </div>
      <div className="labStrip">
        <Seg
          labels={['一节', '两节', '八节闭环']}
          value={mode === 0 ? 2 : mode - 1}
          change={(v) => {
            M([1, 2, 0][v])
            T(false)
            set({ selected: 0, rotation: defaults.rotation, zoom: 1 }, false)
          }}
        />
        {mode === 0 ? (
          <div className="dialRow">
            {a.map((x, j) => (
              <button
                key={j}
                aria-label={'选择关节 ' + (j + 1)}
                onClick={() => set({ selected: j }, false)}
                title={'关节 ' + (j + 1) + ' · ' + degrees(x) + '°'}
                className={i === j ? 'current' : ''}
                style={{ transform: 'rotate(' + x + 'rad)' }}
              />
            ))}
          </div>
        ) : mode === 2 ? (
          <input
            type="range"
            aria-label="两节间的转角"
            value={angle}
            min={-pi}
            max={pi}
            step={0.01}
            onChange={(e) => A(+e.target.value)}
          />
        ) : null}
      </div>
      <div className="experimentNote">
        {mode === 1 ? (
          '每一节都是四分之一圆，弯曲的角度固定为 90°。'
        ) : mode === 2 ? (
          '绕连接处的切线旋转 · ' + degrees(angle) + '°'
        ) : touched ? (
          '关节 ' + (i + 1) + ' 转到 ' + degrees(a[i]) + '°，其他关节也跟着转了。'
        ) : (
          <>
            <MoveHorizontal /> 拖动白色圆点，观察八个角度如何一起改变
          </>
        )}
      </div>
    </>
  )
}
function Flat() {
  const {
    s: { trial: n },
    set,
  } = useApp()
  const N = (trial: number) => set({ trial }, false),
    [tried, T] = useState<number[]>([]),
    [proof, P] = useState(false)
  const time = useTime(6000, false)
  const sides = planarTrial(n)
  let d = 0
  const dirs = sides.map((t) => {
    const a = d
    d = (4 + d + t) % 4
    return a
  })
  const arcs = forward(sides.map((t, i) => (t === sides[(i + 1) % n] ? 0 : pi))).arcs
  const ps = [...arcs.map((a) => a.p), at(arcs[n - 1], pi / 2)],
    xs = ps.map((p) => p.x),
    ys = ps.map((p) => p.y)
  const minX = Math.min(...xs),
    minY = Math.min(...ys),
    k = Math.min(n - 1, Math.floor(n * time.progress)),
    f = ((n * time.progress - k) * pi) / 2
  const ball = at(arcs[k], f),
    turn = (sides.slice(0, k).reduce((a, b) => a + b, 0) * pi) / 2 + f * sides[k]
  const scale = Math.min(388 / (Math.max(...xs) - minX + 2), 275 / (Math.max(...ys) - minY + 2))
  const x = (proof ? 190 : 300) - ((Math.max(...xs) + minX) * scale) / 2,
    y = 155 + ((Math.max(...ys) + minY) * scale) / 2
  const triedIt = tried.includes(n)
  return (
    <>
      <div className="art">
        <svg viewBox={proof ? '0 0 600 350' : '112 0 376 350'}>
          <g
            transform={'translate(' + x + ' ' + y + ') scale(' + scale + ' ' + -scale + ')'}
            fill="none"
            strokeWidth=".32"
          >
            {arcs.map((a, i) => (
              <path
                key={i}
                d={
                  'M' +
                  a.p.x +
                  ' ' +
                  a.p.y +
                  'A1 1 0 0 ' +
                  (sides[i] > 0 ? 1 : 0) +
                  ' ' +
                  ps[i + 1].x +
                  ' ' +
                  ps[i + 1].y
                }
                stroke={sides[i] > 0 ? '#008c80' : '#ee7941'}
              />
            ))}
            {n % 4 !== 0 && (
              <g fill="#fffaed" stroke="#d4562b" strokeWidth=".09">
                <circle r=".18" />
                <circle cx={ps[n].x} cy={ps[n].y} r=".18" />
              </g>
            )}
            <path
              stroke="#db5941"
              strokeDasharray=".15 .12"
              strokeWidth=".06"
              d={'M0 0L' + ps[n].x + ' ' + ps[n].y}
            />
            <g transform={'translate(' + ball.x + ' ' + ball.y + ') rotate(' + degrees(turn) + ')'}>
              <path d="M0 0H1.4l-.22 .12v-.24l.22 .12" stroke="#17374b" strokeWidth=".07" />
              <circle r=".19" fill="#ffba2c" stroke="#183345" strokeWidth=".045" />
            </g>
          </g>
          {proof && (
            <g transform="translate(388 60)" fontSize="14">
              {vec.map((_, j) => (
                <g key={j} transform={'translate(0 ' + j * 47 + ')'}>
                  <text fill="#183345">{['东', '北', '西', '南'][j]}</text>
                  {dirs.map(
                    (v, i) =>
                      v === j && (
                        <text
                          key={i}
                          x={30 + dirs.slice(0, i).filter((q) => q === j).length * 24}
                          fill={i === k ? '#f47735' : '#008c80'}
                          fontSize="22"
                        >
                          {['→', '↑', '←', '↓'][j]}
                        </text>
                      ),
                  )}
                  <text x={175}>{dirs.filter((q) => q === j).length}</text>
                </g>
              ))}
              <text y={211}>累计转角 {degrees(turn)}°</text>
            </g>
          )}
          <text x={300} y={334} textAnchor="middle" fill="#183345" fontSize={16}>
            {triedIt
              ? n % 4
                ? '方向对了，位置还差 ' + ps[n].length().toFixed(2) + ' 个半径'
                : '首尾吻合，成功闭合'
              : '试着判断这条链能否闭合'}
          </text>
        </svg>
      </div>
      <div className="labStrip">
        <Seg
          value={[8, 10, 12, 14, 16, 18].indexOf(n)}
          labels={[8, 10, 12, 14, 16, 18].map((v) => v + (tried.includes(v) ? (v % 4 ? ' ×' : ' ✓') : ''))}
          change={(i) => {
            N(8 + 2 * i)
            time.seek(0)
          }}
        />
        <button
          onClick={() => {
            T([...tried, n])
            time.play()
          }}
        >
          {time.playing ? <Pause /> : <Play />}
          {time.playing ? '暂停' : '走一圈'}
        </button>
        <button onClick={() => P(!proof)}>{proof ? '收起' : '数箭头'}</button>
      </div>
      <div className="experimentNote">
        {proof
          ? n % 4
            ? '东西、南北各差一个箭头。位置闭合要求四个方向一样多。'
            : '水平、竖直交替，东西和南北分别抵消。四个方向一样多。'
          : '红色虚线是首尾缺口。一次失败还不能证明永远无法闭合。'}
      </div>
    </>
  )
}
function Area() {
  const {
    s: { shape: idx },
    set,
  } = useApp()
  const I = (shape: number) => set({ shape }, false),
    [seen, S] = useState([idx]),
    [p, P] = useState(0)
  const w = small[idx],
    m = info(w).m
  return (
    <>
      <div className="art areaDemo">
        <Drawing
          w={w}
          fill
          network={p > 0.18}
          edgeCount={Math.max(0, Math.ceil(((p - 0.3) * m) / 0.6 - 1e-8))}
          grid={p > 0.04 && p < 0.3}
        />
        <div className="sumParts">
          <b>12 节 · 半径 1</b>
          <div className="areaViz">
            <span /> +{' '}
            <div>
              {Array.from({ length: m }, (_, i) => (
                <i
                  key={i}
                  style={{
                    opacity: p > 0.3 + (0.6 * i) / m ? 1 : 0.1,
                    transform: 'translateY(' + Math.max(0, 0.3 + (0.6 * i) / m - p) * 65 + 'px)',
                  }}
                />
              ))}
            </div>
          </div>
          {p > 0.88 ? (
            <MathText tex={'A=\\pi+' + m + '\\times4'} />
          ) : (
            <p>拖动下方滑块，看蓝色连线如何计入面积。</p>
          )}
        </div>
      </div>
      <div className="labStrip">
        <Seg
          labels={small.map((_, i) => '形状 ' + (i + 1))}
          value={idx}
          change={(i) => {
            I(i)
            S([...new Set([...seen, i])])
          }}
        />
        <input
          type="range"
          aria-label="面积分解"
          min={0}
          max={1}
          step={0.01}
          value={p}
          onChange={(e) => P(+e.target.value)}
        />
      </div>
      <div className="experimentNote">
        {seen.length === 3
          ? '前两个形状各有两条对偶边，第三个有四条。面积刚好相差 8。'
          : '已观察 ' + seen.length + ' / 3 种 · 每个小方块的面积是 4。'}
      </div>
    </>
  )
}
function Reach({ locked }: { locked: boolean }) {
  const words = locked ? cases.slice(2) : small
  const { s, set } = useApp()
  const i = locked ? s.lock : s.reach,
    I = (value: number) => set(locked ? { lock: value } : { reach: value }, false),
    [seen, S] = useState<number[]>([]),
    [m, V] = useState<(Move & { to: number }) | null>(null)
  const only = !locked && s.reflectionOnly,
    O = (reflectionOnly: boolean) => set({ reflectionOnly }, false)
  const [g, G] = useState<ReturnType<typeof graph>>([])
  const clock = useTime(1800, false)
  useEffect(() => {
    const worker = new Worker(new URL('./calc.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e) => G(e.data.g)
    worker.postMessage({ group: locked ? 308 : 12, rule: only ? 'R' : 'RT' })
    return () => worker.terminate()
  }, [only, locked])
  const hash = (a: number, b: number) => Math.min(a, b) * 10 + Math.max(a, b)
  useEffect(() => {
    if (m && clock.progress === 1) {
      S([...new Set([...seen, hash(i, m.to)])])
      I(m.to)
      V(null)
    }
  }, [clock.progress, m, i, seen])
  return (
    <>
      <div className="art reach">
        {m ? <Flight word={words[i]} move={m} t={clock.progress} /> : <Drawing w={words[i]} />}
        <svg viewBox="0 0 300 300">
          {words.map((_, j) => {
            const pos = (id: number) => [
              150 + 107 * Math.sin((id * 2 * pi) / words.length),
              150 - 107 * Math.cos((id * 2 * pi) / words.length),
            ]
            const [x, y] = pos(j)
            return (
              <g key={j}>
                {g[j]
                  ?.filter((k) => k.to > j && seen.includes(hash(j, k.to)))
                  .map((k) => (
                    <line
                      key={k.to}
                      x1={x}
                      y1={y}
                      x2={pos(k.to)[0]}
                      y2={pos(k.to)[1]}
                      stroke="#0a9789"
                      strokeWidth="3"
                    />
                  ))}
                <circle cx={x} cy={y} r="26" fill={i === j ? '#008c80' : 'white'} stroke="#008c80" />
                <text x={x} y={y + 6} textAnchor="middle" fill={i === j ? 'white' : '#183345'}>
                  {j + 1}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
      <div className="labStrip">
        {m ? (
          <>
            <button onClick={clock.play}>{clock.playing ? '暂停' : '继续'}</button>
            <input
              type="range"
              value={clock.progress}
              step=".01"
              max="1"
              onChange={(e) => clock.seek(+e.target.value)}
            />
          </>
        ) : (
          g[i]?.map((k) => (
            <button
              key={k.to}
              onClick={() => {
                V(k)
                clock.seek(0)
                clock.run(true)
              }}
            >
              {k.kind === 'R' ? '反射' : '平移'} → {k.to + 1}
            </button>
          ))
        )}
        {!m && (
          <button
            disabled={!g.length}
            onClick={() => {
              if (locked) S(g.flatMap((row, j) => row.map((k) => hash(j, k.to))))
              else {
                O(!only)
                I(0)
                S([])
                G([])
              }
            }}
          >
            {locked ? '穷举出口' : only ? '允许平移' : '只用反射'}
          </button>
        )}
      </div>
      <div className="experimentNote">
        {locked
          ? '308 节 · 已发现 ' +
            new Set(seen).size +
            ' / 6 条连接。' +
            (new Set(seen).size === 6
              ? '已查完七个形状的反射和平移，没有通往第八个形状的路。'
              : '试试反射，再穷举所有出口。')
          : only
            ? '仅靠反射，形状 1 没有出口。切换规则再试试。'
            : '点击动作连接两个节点 · 已发现 ' + seen.length + ' / 3 条连接'}
      </div>
    </>
  )
}
export default function Story() {
  const { s, set } = useApp(),
    k = s.chapter
  const container = useRef<HTMLDivElement>(null)
  const [extra, E] = useState(false)
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.target as HTMLElement).closest('button,input,select,dialog,.toy')) return
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp'].includes(e.key)) {
        e.preventDefault()
        go(k + (e.key.endsWith('Down') ? 1 : -1))
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [k])
  const go = (i: number) => {
    if (i < 0 || i > 5) return
    E(false)
    if (Math.abs(i - k) > 1 || matchMedia('(prefers-reduced-motion: reduce)').matches)
      set({ chapter: i, zoom: 1 }, false)
    container.current?.scrollTo({
      top: container.current.clientHeight * i,
      behavior:
        Math.abs(i - k) > 1 || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  useEffect(() => {
    const el = container.current!
    el.scrollTop = k * el.clientHeight
    set(
      {
        ...(s.a.length !== 8 || !s.closed ? { a: presets[0], closed: true, selected: 0, preset: 0 } : {}),
        markers: true,
        thin: false,
        tangent: false,
        zoom: 1,
      },
      false,
    )
    const watch = new ResizeObserver(() => {
      el.scrollTop = el.clientHeight * useApp.getState().s.chapter
    })
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  const lab = () =>
    set({
      page: [0, 1, 1, 2, 2, 3][k],
      ...(k === 1 ? { planeMode: 1, flatN: s.trial, turns: '' } : {}),
      ...(k === 2 ? { planeMode: 0, w: small[s.shape], mode: 2, dual: true } : {}),
      ...(k === 3
        ? {
            group: 12,
            from: s.reach,
            to: s.reach === 2 ? 0 : 2,
            rule: s.reflectionOnly ? ('R' as const) : ('RT' as const),
          }
        : {}),
      ...(k === 4 ? { group: 308, from: s.lock, to: s.lock === 4 ? 0 : 4, rule: 'RT' as const } : {}),
    })
  return (
    <main className="story">
      <div
        className="scrollBook"
        ref={container}
        onScroll={(e) => {
          const el = e.currentTarget,
            id = Math.round(el.scrollTop / el.clientHeight)
          if (id !== k && id >= 0 && id < 6) {
            set({ chapter: id, zoom: 1 }, false)
            E(false)
          }
        }}
      >
        <div className="pageSpread">
          <section className="storyText">
            <div className="kicker">
              <i /> 第 {['一', '二', '三', '四', '五', '六'][k]} 幕 <span /> {chapters[k][0]}
            </div>
            <h1>
              {chapters[k][1]}
              <br />
              {k === 0 ? (
                <>
                  有多少
                  <em>
                    自由
                    <svg viewBox="0 0 140 14">
                      <path d="M3 10Q56 -1 137 6Q85 5 31 13" fill="#ff8650" />
                    </svg>
                  </em>
                  ？
                </>
              ) : (
                chapters[k][2]
              )}
            </h1>
            <p>{chapters[k][3]}</p>
            <div className="bookActions">
              <button className="next" onClick={() => (k < 5 ? go(k + 1) : lab())}>
                {k === 0 ? '开始探索' : k === 5 ? '探索构型空间' : '下一幕'}
                <ArrowRight />
              </button>
              <button onClick={k === 0 ? lab : () => E(!extra)}>
                {k === 0 ? (
                  <>
                    <FlaskConical />
                    自由实验台
                  </>
                ) : extra ? (
                  '收起解释'
                ) : (
                  '为什么？'
                )}
              </button>
            </div>
            {extra && (
              <div className="asideNote">
                {
                  [
                    '',
                    '每节位移等于两端单位切向量之和乘以半径。闭合要求四个方向各有 k 个，所以 n = 4k。从圆开始，每添一条直线型对偶边就多四节。',
                    '先用弦代替弧，得到面积为 4m + 2 的多边形。凸弧比凹弧多四段，换回圆弧时多出一个圆减去内接正方形的面积，也就是 π − 2。',
                    '图中的每一条线只代表一步。两个点能沿线互相走到，就在同一个连通分量里。',
                    '在这两类动作下，七个形状组成锁定集合。196 和 312 节案例更极端，连通向另一种形状的第一步也没有。',
                    '八个角度受六个闭合方程约束。只有当六个约束彼此独立时，局部自由度才是 8 − 6 = 2。',
                  ][k]
                }
              </div>
            )}
            {k > 0 && k < 5 && (
              <button className="enterLab" onClick={lab}>
                进入对应实验 <ChevronRight />
              </button>
            )}
          </section>
          <div className="scene" key={k}>
            {k === 0 ? (
              <Start />
            ) : k === 1 ? (
              <Flat />
            ) : k === 2 ? (
              <Area />
            ) : k < 5 ? (
              <Reach locked={k === 4} />
            ) : (
              <AngleWorld />
            )}
          </div>
        </div>
        {chapters.map((_, i) => (
          <div className="snap" key={i} />
        ))}
      </div>
      <div className="chapterBar">
        {chapters.map(([name], j) => (
          <button
            key={name}
            aria-current={j === k ? 'step' : undefined}
            className={k === j ? 'live' : ''}
            onClick={() => go(j)}
          >
            <Thumb id={j} />
            <span>
              <small>0{j + 1}</small>
              {name}
            </span>
          </button>
        ))}
      </div>
    </main>
  )
}
