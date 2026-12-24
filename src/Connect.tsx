import { useMemo, useState, useEffect } from 'react'
import { type Circuit } from './circuit'
import Network from './Network'
import { ArrowRight, ArrowLeftRight } from 'lucide-react'
import { useApp } from './store'
import { Lab, Dock, Seg, Toggle, useTime, Step } from './Tools'

import { Drawing } from './Atlas'
import { Toy } from './Toy'
import cases from './cases.json'
import { canon, enumerate, attempt, bfs, moves, type Move, type Rule } from './plane'
import { flatArcs } from './space'

const rules: Rule[] = ['RT', 'R', 'T']
export const markMove = (w: string, m?: Move) =>
  !m
    ? []
    : m.kind === 'R'
      ? Array.from({ length: m.j - m.i }, (_, i) => i + m.i)
      : [(m.i + w.length - 1) % w.length, m.i, m.j - 1, m.j]
export function Flight({ word, move, t }: { word: string; move: Move; t: number }) {
  const arcs = useMemo(() => flatArcs(word, move, t), [word, move, t]),
    lit = markMove(word, move)
  return <Toy arcs={arcs} colors={arcs.map((_, i) => (lit.includes(i) ? '#ff7c43' : '#28b3a8'))} staticView />
}
export default function Connect() {
  const { s, set } = useApp(),
    { group, rule, from, to } = s
  const words = useMemo(
    () => (group > 20 ? cases.filter((w) => w.length === group) : enumerate(group)),
    [group],
  )
  const [data, G] = useState<Circuit & { tag: string }>(),
    tag = group + rule
  const [choice, Q] = useState<number[]>([]),
    [type, K] = useState<'R' | 'T'>('R')
  const [hover, H] = useState<{ source: number; m: Move & { to: number } } | null>(null)
  const [direct, Z] = useState<Move | null>(null)
  const [dual, D] = useState(false),
    [scale, S] = useState(1)
  const [challenge, P] = useState(false),
    [steps, C] = useState(0)
  const [reverse, V] = useState(false)
  const g = useMemo(() => (data?.tag === tag ? data.g : []), [data, tag])
  const [budget, limit] = useState(3)
  const route = useMemo(() => (g.length ? bfs(g, from, to) : []), [g, from, to])
  const clock = useTime(Math.max(1, direct ? 1 : route.length - 1) * 2200, false)
  useEffect(() => {
    const worker = new Worker(new URL('./calc.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e) => G({ tag, ...e.data })
    worker.postMessage({ group, rule })
    return () => worker.terminate()
  }, [group, rule, tag])
  useEffect(() => {
    clock.seek(0)
    Q([])
    Z(null)
    H(null)
    V(false)
    S(1)
  }, [from, to, tag])
  const w = words[from],
    checked =
      choice.length === 2
        ? attempt(w, choice[0], choice[1], rule === 'T' ? 'T' : rule === 'R' ? 'R' : type)
        : null
  const allowed = checked?.word && canon(checked.word) !== canon(w) ? (checked as Move) : null
  const tracks = useMemo(() => {
    if (direct && direct.word.length === w.length) return [{ word: w, m: direct }]
    let word = w
    return route.slice(1).map((id, i) => {
      const m = i === 0 ? g[from].find((m) => m.to === id)! : moves(word, rule).get(canon(words[id]))!
      const item = { word, m }
      word = m.word
      return item
    })
  }, [route, direct, w, words, g, from, rule])
  const time = (reverse ? 1 - clock.progress : clock.progress) * tracks.length
  const idx = Math.max(0, Math.min(Math.floor(time), tracks.length - 1)),
    frame = tracks[idx]
  const active = !!frame && (clock.playing || clock.progress > 0 || reverse) && !choice.length
  const preview = hover?.m || allowed || (!challenge ? frame?.m : undefined)
  const source = hover ? words[hover.source] : active ? frame.word : w
  const iNow =
    active && direct
      ? time > 0.5
        ? words.findIndex((v) => canon(v) === canon(direct.word))
        : from
      : active
        ? route[Math.round(time)]
        : from
  const select = (i: number) => {
    clock.seek(0)
    V(false)
    Z(null)
    Q(choice.length === 1 && choice[0] !== i ? [choice[0], i] : [i])
  }
  function changeGroup(n: number) {
    set({ group: n, from: 0, to: n === 308 ? 4 : n > 20 ? 0 : n === 12 ? 2 : 1 })
    P(false)
    C(0)
  }
  function moveTo(i: number) {
    if (challenge) {
      if (steps >= budget || from === to || !g[from]?.some((m) => m.to === i)) return
      C(steps + 1)
    }
    set({ from: i })
  }
  const message = !g.length
    ? '正在计算…'
    : from === to
      ? '已到达目标'
      : !route.length
        ? '已穷举，不可达'
        : '最短路径 · ' + (route.length - 1) + ' 步'
  const play = () => {
    if (!tracks.length) return
    Q([])
    clock.play()
  }
  const left = (
    <>
      <label>实验案例</label>
      <select value={group} onChange={(e) => changeGroup(+e.target.value)}>
        {[12, 16, 20, 196, 312, 308].map((n) => (
          <option key={n} value={n}>
            {n} 节 · {n === 308 ? '七个锁定构型' : n > 20 ? '刚性反例' : '全部构型'}
          </option>
        ))}
      </select>
      <label className="spaced">允许的移动</label>
      <Seg
        labels={['全部', '反射', '平移']}
        value={rules.indexOf(rule)}
        change={(i) => {
          set({ rule: rules[i] })
          P(false)
        }}
      />
      <hr />
      {words.length > 1 && (
        <>
          <div className="row">
            <label>起点</label>
            <label>终点</label>
          </div>
          <div className="row">
            {[from, to].map((v, j) => (
              <div key={j} className="endpoint">
                <Drawing w={words[v]} tiny />
                <select
                  aria-label={j ? '终点' : '起点'}
                  value={v}
                  disabled={challenge}
                  onChange={(e) => set(j ? { to: +e.target.value } : { from: +e.target.value })}
                >
                  {words.map((_, i) => (
                    <option value={i} key={i}>
                      #{i + 1}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          {challenge ? (
            <p>剩余 {budget - steps} 步 · 请点选相邻节点</p>
          ) : (
            <>
              <h3 className="spaced">{message}</h3>
              <p>{route.map((i) => '#' + (i + 1)).join(' → ')}</p>
              <div className="row">
                <button className="primary" disabled={!tracks.length} onClick={play}>
                  {clock.playing ? '暂停' : '播放路径'}
                </button>
                <button
                  className="secondary"
                  disabled={!tracks.length}
                  onClick={() => {
                    V(!reverse)
                    clock.seek(0)
                    clock.run(true)
                  }}
                >
                  <ArrowLeftRight />
                  {reverse ? '正放' : '倒放'}
                </button>
              </div>
            </>
          )}
          <hr />
        </>
      )}
      <h3>尝试一次移动</h3>
      <p>点选两个关节，或输入编号检查转轴。</p>
      {rule === 'RT' && (
        <Seg
          value={type === 'R' ? 0 : 1}
          labels={['反射', '平移']}
          change={(i) => {
            K(i ? 'T' : 'R')
            Z(null)
            clock.seek(0)
            V(false)
          }}
        />
      )}
      <div className="row spaced">
        {[0, 1].map((i) => (
          <input
            key={i}
            type="number"
            aria-label={'转轴关节' + (i + 1)}
            min="1"
            max={group}
            placeholder={'关节 ' + (i + 1)}
            value={choice[i] === undefined ? '' : choice[i] + 1}
            onChange={(e) => {
              const v = Math.max(0, Math.min(group - 1, Math.floor(+e.target.value) - 1))
              Q(i ? [choice[0] ?? 0, v] : [v, ...choice.slice(1)])
              clock.seek(0)
              V(false)
              Z(null)
            }}
          />
        ))}
      </div>
      <p>
        {checked?.reason ||
          (!checked ? '等待选择关节' : allowed ? '可以移动，点击下方预览。' : '结果与原构型等价')}
      </p>
      {allowed && (
        <button
          className="primary"
          onClick={() => {
            Z(allowed)
            Q([])
            clock.seek(0)
            V(false)
            clock.run(true)
          }}
        >
          预览这一步
        </button>
      )}
      <Toggle label="显示对偶图" value={dual} change={() => D(!dual)} />
      {group > 20 && (
        <div className="row">
          缩放
          <Step
            value={scale + '×'}
            min={scale === 1}
            max={scale === 5}
            minus={() => S(scale - 1)}
            plus={() => S(scale + 1)}
          />
        </div>
      )}
    </>
  )
  const right = (
    <>
      {data?.tag === tag ? (
        <Network
          key={tag}
          data={data}
          words={words}
          active={iNow}
          hover={H}
          choose={moveTo}
          challenge={challenge}
          done={() => {
            clock.seek(0)
            Q([])
            clock.run(true)
          }}
          preview={
            <>
              <div className="graphSample">
                <Drawing w={source} highlight={markMove(source, preview)} />
              </div>
              <div className="graphInfo">
                <h3>
                  {hover
                    ? '#' + (hover.source + 1) + ' → #' + (hover.m.to + 1)
                    : group + ' 节 · 构型 #' + (iNow + 1)}
                </h3>
                <p>{challenge ? '挑战 · 已走 ' + steps + ' 步' : message}</p>
                <strong>
                  #{from + 1} → #{to + 1}
                </strong>
              </div>
            </>
          }
        />
      ) : (
        <p>搜索中…</p>
      )}
      <p>滚轮或双指缩放，拖动平移。点击节点切换起点，悬停在边上预览。旋转与镜像等价的构型已合并。</p>
      <hr />
      {group > 20 ? (
        <>
          <h3>{group === 308 ? '走得动，却走不出去' : '为什么一步都走不了？'}</h3>
          <p>
            {group === 308
              ? '论文图 11 的七个构型，在两类移动下互相可达，所有合法出口仍在这七个节点内。'
              : '这里显示论文中的一个孤立点。指定移动无法把它变成不同的平面构型。'}
          </p>
        </>
      ) : (
        <>
          <h3>规则改变，路径也会变</h3>
          <p>反射使一段绕共轴关节翻面。平移使方向相反的两根平行切向量一起翻转，中间部分随之移动。</p>
        </>
      )}
      <details>
        <summary>这是否意味着玩具被卡住了？</summary>
        <p>
          这里穷举的是论文中的两类局部动作。更一般的三维二面角运动允许多个关节配合。单位正交闭链的平坦态连通定理采用后一种模型。动画展示理想中心线运动，未验证实体管径的连续碰撞。
        </p>
      </details>
      {words.length > 1 && (
        <div className="tasks">
          <h3>用最少的步数到终点</h3>
          {challenge ? (
            <>
              <p>
                {from === to
                  ? '到达终点！'
                  : steps >= budget
                    ? '步数已用完'
                    : '已走 ' + steps + ' / ' + budget + ' 步'}
              </p>
              {route.length > 1 && steps < budget && (
                <details key={from}>
                  <summary>提示下一步</summary>试试 #{route[1] + 1}
                </details>
              )}
              <button onClick={() => P(false)}>退出挑战</button>
            </>
          ) : (
            <>
              {[
                [12, 0, 2, 1],
                [16, 4, 6, 3],
                [20, 16, 30, 4],
                [20, 16, 30, 8],
                [308, 0, 4, 3],
              ].map(([group, from, to, n]) => (
                <button
                  className="textBtn"
                  key={group + '-' + n}
                  onClick={() => {
                    clock.seek(0)
                    C(0)
                    P(true)
                    limit(n)
                    set({ group, from, to, rule: n === 8 ? 'R' : 'RT' })
                  }}
                >
                  {group} 节 · {n} 步{n === 8 ? ' · 仅反射' : ''}
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </>
  )
  return (
    <Lab wide leftTitle="移动规则" rightTitle="构型关系图" left={left} right={right}>
      <div className="float caption">
        {active && !hover
          ? (frame.m.kind === 'R' ? '反射' : '平移') + ' · 第 ' + (idx + 1) + ' 步'
          : hover
            ? '预览 · ' + (hover.m.kind === 'R' ? '反射' : '平移')
            : group + ' 节 · 构型 #' + (from + 1)}
      </div>
      {active && !hover ? (
        <Flight word={source} move={frame.m} t={time - idx} />
      ) : (
        <div className="stage scroll">
          <div style={{ width: scale * 100 + '%', height: scale * 100 + '%' }}>
            <Drawing
              w={source}
              network={dual}
              choose={select}
              selected={choice}
              highlight={markMove(source, preview)}
            />
          </div>
        </div>
      )}
      {active && !clock.playing && clock.progress === 1 && !reverse && (
        <button
          className="accept primary"
          onClick={() => {
            if (iNow >= 0) moveTo(iNow)
            clock.seek(0)
            Z(null)
          }}
        >
          采用结果 <ArrowRight />
        </button>
      )}
      <div className="hint">
        {active
          ? '橙色标出正在变形的弧段'
          : choice.length
            ? '已选关节 ' + choice.map((i) => i + 1).join('、')
            : '点选两处关节，试试能否移动'}
      </div>
      {tracks.length && !challenge ? (
        <Dock
          {...clock}
          play={play}
          before={() => clock.seek(Math.max(0, clock.progress - 1 / tracks.length))}
          after={() => clock.seek(Math.min(1, clock.progress + 1 / tracks.length))}
          customReset={() => {
            clock.seek(0)
            V(false)
            Z(null)
            Q([])
          }}
        />
      ) : (
        <div className="float caption bottom">
          {challenge
            ? from === to
              ? '到达终点！'
              : steps >= budget
                ? '步数已用完'
                : '剩余 ' + (budget - steps) + ' 步'
            : g.length
              ? group > 20 && group !== 308
                ? '没有通向其他构型的移动'
                : message
              : '搜索中…'}
        </div>
      )}
    </Lab>
  )
}
