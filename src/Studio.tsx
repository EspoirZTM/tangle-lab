import { useMemo, useState, useRef } from 'react'
import { ArrowRight, Download } from 'lucide-react'
import { useApp } from './store'
import { Lab, Seg, Toggle, Dock, useTime } from './Tools'
import { Drawing, DesignButtons, saveGraphic } from './Atlas'
import { Flight } from './Connect'
import fonts from './fonts.json'
import route from './route.json'
import { ascii, canon, moves, info } from './plane'
export default function Studio() {
  const { s, set } = useApp(),
    clock = useTime(29000, false)
  const mode = s.studio,
    M = (studio: number) => set({ studio }),
    [letter, L] = useState('Q'),
    [guess, G] = useState('')
  const [show, S] = useState(false)
  const font = fonts[s.font] as Record<string, string>,
    word = s.word || 'TANGLE'
  const time = clock.progress * (route.length - 1),
    idx = Math.min(route.length - 2, Math.floor(time))
  const current =
    mode === 1
      ? route[clock.progress === 1 ? route.length - 1 : idx]
      : mode === 2
        ? ascii(font[letter])
        : mode === 3
          ? s.w
          : ascii(font[s.letter])
  const move = useMemo(
    () => (mode === 1 && clock.progress !== 1 ? moves(route[idx]).get(canon(route[idx + 1])) : undefined),
    [mode, idx, current],
  )
  const ref = useRef<HTMLDivElement>(null)
  function pick(mode: number) {
    clock.seek(0)
    M(mode)
    G('')
  }
  function next() {
    L(String.fromCharCode(65 + Math.floor(Math.random() * 26)))
    G('')
  }
  function exportFile(format: string, phrase = false, poster = false) {
    if (!phrase) {
      saveGraphic(ref.current!.querySelector('svg')!, format)
      return
    }
    const root = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    const width = Math.max(540, Math.min(8, word.length) * 180 + 100),
      height = 200 + 240 * Math.ceil(word.length / 8)
    root.setAttribute('viewBox', poster ? '0 0 ' + width + ' ' + height : '0 0 ' + word.length * 180 + ' 240')
    if (poster) {
      const rect = document.createElementNS(root.namespaceURI, 'rect')
      rect.setAttribute('width', '100%')
      rect.setAttribute('height', '100%')
      rect.setAttribute('fill', '#fbfaf5')
      root.appendChild(rect)
      const caption = (y: number, label: string, color: string) => {
        const t = document.createElementNS(root.namespaceURI, 'text')
        t.setAttribute('x', '50')
        t.setAttribute('y', String(y))
        t.setAttribute('fill', color)
        t.setAttribute('font-size', '24')
        t.setAttribute('font-family', 'sans-serif')
        t.textContent = label
        root.appendChild(t)
      }
      caption(65, 'TANGLE LAB   /   ' + s.font + ' 节字体', '#008c80')
      caption(
        height - 48,
        word.trim().replaceAll(' ', '').length + ' 个字母   ·   每个字母均由 ' + s.font + ' 段圆弧组成',
        '#183345',
      )
    }
    document.querySelectorAll('.letters button').forEach((b, i) => {
      const svg = b.querySelector('svg')?.cloneNode(true) as SVGSVGElement
      if (!svg) return
      svg.setAttribute('x', String(poster ? 50 + (i % 8) * 180 : i * 180))
      if (poster) svg.setAttribute('y', String(95 + Math.floor(i / 8) * 240))
      svg.setAttribute('width', '180')
      svg.setAttribute('height', '240')
      root.appendChild(svg)
    })
    saveGraphic(root, format)
  }
  return (
    <Lab
      leftTitle="创意工坊"
      left={
        <>
          <label>实验模式</label>
          <select value={mode} onChange={(e) => pick(+e.target.value)}>
            <option value="0">字母排印</option>
            <option value="1">从 R 到 Z</option>
            <option value="2">猜字母</option>
            <option value="3">自由绘制</option>
          </select>
          {mode === 3 ? (
            <>
              <hr />
              <DesignButtons />
              <p>绘制或导入一个对偶图，生成自己的作品。</p>
            </>
          ) : mode !== 1 ? (
            <>
              <label className="spaced">字体系列</label>
              <Seg
                labels={['52 节', '56 节']}
                value={s.font === 52 ? 0 : 1}
                change={(i) => set({ font: i ? 56 : 52 })}
              />
              {mode === 0 ? (
                <>
                  <label className="spaced">输入英文单词</label>
                  <input
                    aria-label="英文单词"
                    value={s.word}
                    placeholder="TANGLE"
                    maxLength={24}
                    onChange={(e) => {
                      const word = e.target.value.toUpperCase().replace(/[^A-Z ]/g, '')
                      set({ word, letter: word.replaceAll(' ', '')[0] || 'T' })
                    }}
                  />
                  <p>点选下方字母检查它的构造。</p>
                  <div className="alphabet">
                    {Object.keys(font).map((c) => (
                      <button
                        className={'gridBtn ' + (s.letter === c ? 'active' : '')}
                        key={c}
                        onClick={() => set({ letter: c })}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div className="challenge">
                  <h3>轮廓里藏了哪个字母？</h3>
                  <input
                    aria-label="猜字母"
                    maxLength={1}
                    value={guess}
                    onChange={(e) => G(e.target.value.toUpperCase())}
                  />
                  <p>{guess === letter ? '猜对了！' : guess ? '再观察一下' : '输入一个英文字母'}</p>
                  <button onClick={next}>换一个</button>
                </div>
              )}
            </>
          ) : (
            <>
              <h3 className="spaced">18 次局部移动</h3>
              <p>这条路线从 56 节的 R 出发，逐渐拉成一条长形，再折到 Z。播放时留意橙色的连接弧。</p>
              <button className="primary" onClick={clock.play}>
                {clock.playing ? '暂停' : '播放变形'}
              </button>
            </>
          )}
          {mode !== 1 && (
            <>
              <hr />
              <Toggle label="显示对偶图" value={show} change={() => S(!show)} />
              <label className="spaced">导出当前图形</label>
              <div className="row">
                {['svg', 'png'].map((f) => (
                  <button className="secondary" key={f} onClick={() => exportFile(f)}>
                    <Download />
                    {f.toUpperCase()}
                  </button>
                ))}
              </div>
              {mode === 0 && (
                <>
                  <button className="textBtn spaced" onClick={() => exportFile('svg', true)}>
                    导出整行文字 SVG <Download />
                  </button>
                  <div className="row posterBtns">
                    {['svg', 'png'].map((f) => (
                      <button key={f} className="textBtn" onClick={() => exportFile(f, true, true)}>
                        海报 {f.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </>
      }
      right={
        <>
          <h2>
            {mode === 0 ? '字母 ' + s.letter : mode === 1 ? 'R → Z' : mode === 2 ? '神秘字母' : '我的图形'}
          </h2>
          <p>
            {current.length} 节圆弧 · {info(current).m} 条对偶边
          </p>
          <h3>方向密码</h3>
          <code>{current}</code>
          <p>从某个关节出发，依次记录切线朝向。N、E、W、S 分别对应北、东、西、南。</p>
          <button className="textBtn" onClick={() => set({ w: current, page: 1, planeMode: 0 })}>
            在图鉴中检查 <ArrowRight />
          </button>
          <hr />
          <h3>能把 A 扭成 B 吗？</h3>
          <p>
            同一套字体里的字母用相同数量的链节。原论文提出，能否只靠反射和平移就让同一套里的任意两个字母互相转化？
          </p>
          <button className="primary" onClick={() => pick(mode === 1 ? 0 : 1)}>
            {mode === 1 ? '返回排印' : '观察 R → Z'}
          </button>
          <details>
            <summary>数据来源与调整</summary>
            <p>
              字形来自 Demaine、Demaine 与 Taylor 的 Tangle Font。原站 56 节 H 的编码实为 52
              节，这里在右上方补一条对偶边。R → Z 由本项目独立搜索，复现论文的变形思路。
            </p>
          </details>
        </>
      }
    >
      {mode === 0 && (
        <div className="letters card">
          {Array.from(word, (c, i) => (
            <button
              key={i}
              aria-label={'字母 ' + c}
              disabled={c === ' '}
              className={s.letter === c ? 'chosen' : ''}
              onClick={() => set({ letter: c })}
            >
              {c !== ' ' && <Drawing w={ascii(font[c])} tiny angle={45} />}
            </button>
          ))}
        </div>
      )}
      <div className="float caption">
        {mode === 1
          ? 'R → Z · 第 ' + (idx + 1) + ' / 18 步'
          : mode === 0
            ? s.letter + ' · ' + s.font + ' 节'
            : current.length + ' 节'}
      </div>
      {move && time % 1 !== 0 ? (
        <Flight word={current} move={move} t={time - idx} />
      ) : (
        <div className="stage studio" ref={ref}>
          <Drawing
            w={clock.progress === 1 && mode === 1 ? route.at(-1)! : current}
            angle={45}
            network={show}
            progress={mode === 1 ? undefined : clock.progress}
          />
        </div>
      )}
      <Dock
        {...clock}
        before={mode === 1 ? () => clock.seek(Math.max(0, (Math.round(time) - 1) / 18)) : undefined}
        after={mode === 1 ? () => clock.seek(Math.min(1, (Math.round(time) + 1) / 18)) : undefined}
        customReset={() => clock.seek(0)}
      />
    </Lab>
  )
}
