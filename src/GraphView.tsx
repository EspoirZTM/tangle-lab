import { useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { Maximize2, Minus, Plus, Scan, X } from 'lucide-react'
import { Icon } from './Tools'

type Point = { x: number; y: number }
const center = { x: 150, y: 137 }
const initial = { ...center, scale: 1 }
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))

export function GraphView({
  children,
  tools,
  points,
  focus,
  summary,
  preview,
  clearHover,
}: {
  children: (scale: number, large: boolean) => ReactNode
  tools: ReactNode
  points: Point[]
  focus: number[]
  summary: ReactNode
  preview: ReactNode
  clearHover: () => void
}) {
  const [large, expand] = useState(false)
  const [view, setView] = useState(initial)
  const svg = useRef<SVGSVGElement>(null)
  const modal = useRef<HTMLDialogElement>(null)
  const fingers = useRef(new Map<number, Point>())
  const moved = useRef(false)
  const expandButton = useRef<HTMLButtonElement>(null)

  // Map the previous gesture center to the new one, keeping the point under the cursor fixed.
  function change(ratio: number, anchor = center, destination = anchor) {
    setView((old) => {
      const scale = clamp(old.scale * ratio, 0.5, 6)
      const axis = (key: 'x' | 'y') => {
        const c = center[key]
        const value = old[key] + (anchor[key] - c) / old.scale - (destination[key] - c) / scale
        return clamp(value, 0, 2 * c)
      }
      return { scale, x: axis('x'), y: axis('y') }
    })
  }
  function local(p: Point) {
    return new DOMPoint(p.x, p.y).matrixTransform(svg.current!.getScreenCTM()!.inverse())
  }
  useLayoutEffect(() => {
    const el = svg.current!
    function wheel(e: WheelEvent) {
      if (e.ctrlKey || e.metaKey) return
      e.preventDefault()
      const delta = clamp(e.deltaY * (e.deltaMode ? 18 : 1), -180, 180)
      change(Math.exp(-delta * 0.002), local(e))
    }
    el.addEventListener('wheel', wheel, { passive: false })
    const dialog = modal.current
    if (large) dialog?.showModal()
    const points = fingers.current
    return () => {
      el.removeEventListener('wheel', wheel)
      points.clear()
      dialog?.close()
    }
  }, [large])
  function gesture() {
    const [a, b] = fingers.current.values()
    if (!b) return { anchor: local(a), span: 1 }
    return {
      anchor: local({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }),
      span: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    }
  }
  function drag(e: PointerEvent<SVGSVGElement>) {
    const points = fingers.current,
      prev = points.get(e.pointerId)
    if (!prev || (!moved.current && Math.hypot(prev.x - e.clientX, prev.y - e.clientY) < 4)) return
    const before = gesture()
    points.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const after = gesture()
    moved.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    clearHover()
    change(after.span / before.span, before.anchor, after.anchor)
  }
  function release(e: PointerEvent<SVGSVGElement>) {
    fingers.current.delete(e.pointerId)
  }
  function close() {
    clearHover()
    expand(false)
    requestAnimationFrame(() => expandButton.current?.focus({ preventScroll: true }))
  }
  const controls = (
    <div className="graphControls">
      <Icon label="缩小关系图" disabled={view.scale <= 0.5} onClick={() => change(0.8)}>
        <Minus />
      </Icon>
      <output aria-label="关系图缩放比例">{Math.round(view.scale * 100)}%</output>
      <Icon label="放大关系图" disabled={view.scale >= 6} onClick={() => change(1.25)}>
        <Plus />
      </Icon>
      <Icon label="重置关系图视图" onClick={() => setView(initial)}>
        <Scan />
      </Icon>
      {large &&
        focus.map((i, k) => (
          <button
            key={k}
            onClick={() => points[i] && setView({ ...points[i], scale: Math.max(2, view.scale) })}
          >
            {k ? '终点' : '起点'}
          </button>
        ))}
      {!large && (
        <button
          ref={expandButton}
          className="icon graphExpand"
          title="展开大图"
          aria-label="展开大图"
          onClick={() => {
            clearHover()
            expand(true)
          }}
        >
          <Maximize2 />
        </button>
      )}
    </div>
  )
  const canvas = (
    <svg
      className="net"
      viewBox="0 0 300 274"
      ref={svg}
      aria-label="构型关系图"
      tabIndex={0}
      onPointerDown={(e) => {
        if (e.button !== 0 || fingers.current.size >= 2) return
        moved.current = fingers.current.size > 0
        fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
      }}
      onPointerMove={drag}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={release}
      onClickCapture={(e) => {
        if (moved.current && e.detail !== 0) {
          e.preventDefault()
          e.stopPropagation()
        }
      }}
      onKeyDown={(e) => {
        if (e.key === '+' || e.key === '=') change(1.25)
        else if (e.key === '-') change(0.8)
        else if (e.key === '0') setView(initial)
        else if (e.key.startsWith('Arrow')) {
          const dx = e.key === 'ArrowLeft' ? 20 : e.key === 'ArrowRight' ? -20 : 0
          const dy = e.key === 'ArrowUp' ? 20 : e.key === 'ArrowDown' ? -20 : 0
          change(1, center, { x: center.x + dx, y: center.y + dy })
        } else return
        e.stopPropagation()
        e.preventDefault()
      }}
    >
      <g transform={`translate(150 137) scale(${view.scale}) translate(${-view.x} ${-view.y})`}>
        {children(view.scale, large)}
      </g>
    </svg>
  )
  const legend = (
    <div className="legend">
      <span style={{ color: '#356fd1' }}>━ 反射</span>　━ 平移　<em>━ 路径</em>
      <br />
      双色双线表示两种移动都可用
    </div>
  )
  return (
    <>
      {summary}
      {large ? (
        <dialog
          className="graphModal"
          aria-label="构型关系图大图"
          ref={modal}
          onCancel={close}
          onClick={(e) => {
            if (e.target === e.currentTarget) close()
          }}
        >
          <div className="graphSheet">
            <div className="graphHeading">
              <h2>构型关系图</h2>
              {summary} {tools}
              <Icon label="关闭大图" onClick={close}>
                <X />
              </Icon>
            </div>
            <div className="graphBody">
              {canvas}
              <div className="graphPreview">
                {preview}
                {legend}
                <svg
                  className="mininet"
                  viewBox="0 0 300 274"
                  onClick={(e) => {
                    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
                      e.currentTarget.getScreenCTM()!.inverse(),
                    )
                    setView({ ...view, x: p.x, y: p.y })
                  }}
                >
                  {points.map(({ x, y }, i) => (
                    <circle key={i} cx={x} cy={y} r={6} fill={focus.includes(i) ? '#ed7338' : '#356876'} />
                  ))}
                  <rect
                    x={view.x - 150 / view.scale}
                    y={view.y - 137 / view.scale}
                    width={300 / view.scale}
                    height={274 / view.scale}
                    fill="#008c8014"
                    stroke="#008c80"
                    strokeWidth={4}
                  />
                </svg>
              </div>
            </div>
            <div className="graphFooter">
              {controls}
              <span>滚轮或双指缩放 · 拖动平移 · Esc 退出</span>
            </div>
          </div>
        </dialog>
      ) : (
        <>
          {tools}
          {canvas}
          {controls}
        </>
      )}
      {legend}
    </>
  )
}
