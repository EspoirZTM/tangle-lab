import { createPortal } from 'react-dom'
import { useEffect, useState, type ReactNode } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  X,
  Undo2,
  Redo2,
  RotateCcw,
  Bookmark,
  Play,
  Pause,
  PanelLeftClose,
  PanelRightClose,
  SlidersHorizontal,
  BookOpen,
  Minus,
  Plus,
} from 'lucide-react'
import { useApp, save, reset } from './store'
import katex from 'katex'
export function MathText({ tex }: { tex: string }) {
  return (
    <div
      className="formula"
      dangerouslySetInnerHTML={{ __html: katex.renderToString(tex, { throwOnError: false }) }}
    />
  )
}
export function Icon({
  label,
  onClick,
  children,
  disabled = false,
  cls = '',
}: {
  label: string
  onClick: () => void
  children: ReactNode
  disabled?: boolean
  cls?: string
}) {
  return (
    <button
      type="button"
      className={'icon ' + cls}
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
export function Toggle({ value, label, change }: { value: boolean; label: string; change: () => void }) {
  return (
    <button role="switch" aria-checked={value} className="toggle" onClick={change}>
      {label}
      <i />
    </button>
  )
}
export function Seg({
  labels,
  value,
  change,
}: {
  labels: ReactNode[]
  value: number
  change: (n: number) => void
}) {
  return (
    <div className="seg">
      {labels.map((label, i) => (
        <button key={i} className={value === i ? 'on' : ''} onClick={() => change(i)}>
          {label}
        </button>
      ))}
    </div>
  )
}
export function Step({
  value,
  minus,
  plus,
  min,
  max,
}: {
  value: ReactNode
  minus: () => void
  plus: () => void
  min?: boolean
  max?: boolean
}) {
  return (
    <div className="step">
      <Icon label="减少" disabled={min} onClick={minus}>
        <Minus />
      </Icon>
      <b>{value}</b>
      <Icon label="增加" disabled={max} onClick={plus}>
        <Plus />
      </Icon>
    </div>
  )
}
export function Dialog({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [close])
  return createPortal(
    <div className="veil" onClick={close}>
      <article role="dialog" aria-label={title} className="dialog" onClick={(e) => e.stopPropagation()}>
        <header>
          <h2>{title}</h2>
          <Icon label="关闭" onClick={close}>
            <X />
          </Icon>
        </header>
        {children}
      </article>
    </div>,
    document.body,
  )
}
export function Lab({
  left,
  right,
  children,
  leftTitle = '实验工具',
  rightTitle = '数学手册',
  wide = false,
}: {
  left: ReactNode
  right: ReactNode
  children: ReactNode
  leftTitle?: string
  rightTitle?: string
  wide?: boolean
}) {
  const [l, L] = useState(true),
    [r, R] = useState(true),
    [mobile, M] = useState(0)
  return (
    <main
      className={
        'lab ' +
        (wide ? 'wide ' : '') +
        (l ? '' : 'noLeft ') +
        (r ? '' : 'noRight ') +
        (mobile ? 'mobile' + mobile : '')
      }
    >
      {mobile > 0 && <button className="scrim" aria-label="关闭面板" onClick={() => M(0)} />}
      <aside className="panel left">
        <header>
          <SlidersHorizontal />
          {leftTitle}
          <Icon label="收起工具" onClick={() => (mobile ? M(0) : L(false))}>
            <PanelLeftClose />
          </Icon>
        </header>
        <section>{left}</section>
      </aside>
      {!l && (
        <Icon label="展开工具" cls="expandLeft" onClick={() => L(true)}>
          <ChevronRight />
        </Icon>
      )}
      <div className="center">{children}</div>
      {!r && (
        <Icon label="展开手册" cls="expandRight" onClick={() => R(true)}>
          <ChevronLeft />
        </Icon>
      )}
      <aside className="panel right">
        <header>
          <BookOpen />
          {rightTitle}
          <Icon label="收起侧栏" onClick={() => (mobile ? M(0) : R(false))}>
            <PanelRightClose />
          </Icon>
        </header>
        <section>{right}</section>
      </aside>
      <div className="mobileBar">
        <button onClick={() => M(1)}>
          <SlidersHorizontal />
          {leftTitle}
        </button>
        <button onClick={() => M(2)}>
          <BookOpen />
          {rightTitle}
        </button>
      </div>
    </main>
  )
}
export function Dock({
  playing,
  play,
  progress,
  seek,
  before,
  after,
  customReset,
  label = '播放',
  children,
}: {
  playing: boolean
  play: () => void
  progress: number
  seek: (x: number) => void
  before?: () => void
  after?: () => void
  customReset?: () => void
  label?: string
  children?: ReactNode
}) {
  const { s, set, past, future, undo } = useApp()
  useEffect(() => {
    const hot = (e: KeyboardEvent) => {
      if (
        (e.target instanceof HTMLElement && e.target.closest('input,button,select,textarea,[role=dialog]')) ||
        document.querySelector('.veil, dialog[open]')
      )
        return
      if (e.code === 'Space') {
        e.preventDefault()
        play()
      }
      if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault()
        undo(e.shiftKey)
      }
      if (e.code === 'ArrowLeft') before ? before() : seek(Math.max(0, progress - 0.03))
      if (e.code === 'ArrowRight') after ? after() : seek(Math.min(1, progress + 0.03))
    }
    window.addEventListener('keydown', hot)
    return () => window.removeEventListener('keydown', hot)
  })
  return (
    <div className="dock">
      <Icon label="撤销" disabled={!past.length} onClick={() => undo()}>
        <Undo2 />
      </Icon>
      <Icon label="重做" disabled={!future.length} onClick={() => undo(true)}>
        <Redo2 />
      </Icon>
      <Icon label="重置" onClick={customReset || reset}>
        <RotateCcw />
      </Icon>
      <i />
      {before && (
        <Icon label="上一步" onClick={before}>
          <ChevronLeft />
        </Icon>
      )}
      <Icon cls="play" label={playing ? '暂停' : label} onClick={play}>
        {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
      </Icon>
      {after && (
        <Icon label="下一步" onClick={after}>
          <ChevronRight />
        </Icon>
      )}
      <input
        aria-label="进度"
        type="range"
        min={0}
        max={1}
        step=".001"
        value={progress}
        onChange={(e) => seek(+e.target.value)}
        style={{ background: 'linear-gradient(to right,var(--teal) ' + progress * 100 + '%,#dfe6e7 0)' }}
      />
      <button
        className="speed"
        title="播放速度"
        onClick={() => set({ speed: s.speed === 2 ? 0.5 : s.speed === 0.5 ? 1 : 2 }, false)}
      >
        {s.speed}×
      </button>
      <i />
      <Icon label="保存到资料库" onClick={save}>
        <Bookmark />
      </Icon>
      {children}
    </div>
  )
}
export function useTime(duration = 8000, repeat = true) {
  const [progress, seek] = useState(0),
    [playing, run] = useState(false)
  const speed = useApp((st) => st.s.speed)
  useEffect(() => {
    if (!playing) return
    const start = performance.now() - (progress * duration) / speed
    let id = 0
    function tick(t: number) {
      const p = Math.max(0, ((t - start) * speed) / duration)
      if (!repeat && p >= 1) {
        seek(1)
        run(false)
        return
      }
      seek(p % 1)
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [playing, duration, speed, repeat])
  return {
    playing,
    progress,
    run,
    play: () => {
      if (progress === 1) seek(0)
      run(!playing)
    },
    seek: (x: number) => {
      run(false)
      seek(x)
    },
  }
}
