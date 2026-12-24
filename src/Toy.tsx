import { Canvas } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef, useState, useEffect } from 'react'
import * as T from 'three'
import { Plus, Minus, Scan, Rotate3D, Move3d, Mouse, Box, Spline } from 'lucide-react'
import { type Arc, at, pi } from './space'
import { useApp, defaults } from './store'
import { Icon, Seg } from './Tools'
type View = {
  arcs: Arc[]
  drag?: (i: number, dx: number) => void
  colors?: string[]
  motion?: number
  staticView?: boolean
  story?: boolean
  select?: (n: number) => void
}
const V = T.Vector3
const palette = ['#ff643e', '#ffb612', '#22b677', '#20aef1', '#4a73ee', '#16bbab', '#ffbd18', '#ed4a73']
function section(r: number) {
  const geo = new T.BufferGeometry(),
    coords = [],
    normals = [],
    indices = [],
    uv = []
  const profile = [
    [0.004, 0.78, -1],
    [0.004, 0.89, -0.93],
    [0.008, 0.954, -0.65],
    [0.015, 0.982, -0.38],
    [0.024, 0.996, -0.15],
  ]
  const rings = [
    ...profile,
    ...Array.from({ length: 55 }, (_, i) => [0.035 + ((pi / 2 - 0.07) * i) / 54, 1, 0]),
    ...profile
      .slice()
      .reverse()
      .map(([x, s, z]) => [pi / 2 - x, s, -z]),
  ]
  for (let i = 0; i < rings.length; i++) {
    const [a, s, z] = rings[i],
      sn = Math.sin(a),
      cs = Math.cos(a)
    for (let j = 0; j <= 56; j++) {
      const b = (j / 28) * pi,
        c = Math.cos(b),
        d = Math.sin(b),
        f = Math.sqrt(1 - z * z)
      coords.push(cs * (1 + r * s * c), sn * (1 + r * s * c), r * s * d)
      normals.push(cs * c * f - sn * z, sn * c * f + cs * z, d * f)
      uv.push(a, j / 56)
      const k = i * 57 + j
      if (i && j) indices.push(k - 58, k - 1, k, k - 58, k, k - 57)
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  return geo
}
const body = section(0.305),
  wire = section(0.035)
const vertexShader = `varying vec3 n;varying float arc;void main(){
 n=normalMatrix*normal;arc=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragmentShader = `uniform vec3 base;varying vec3 n;varying float arc;
void main(){
 vec3 v=normalize(n);float edge=min(arc,1.570796-arc);
 float l=dot(v,normalize(vec3(-.45,.78,.51)));
 float key=smoothstep(-.9,1.,l);
 float rim=pow(1.-abs(v.z),2.);
 float mainLight=pow(max(0.,dot(v,normalize(vec3(-.38,.69,1.)))),32.);
 float soft=pow(max(0.,dot(v,normalize(vec3(.45,.18,1.)))),11.);
 float spec=pow(max(0.,dot(v,normalize(vec3(.28,.65,1.)))),95.);
 vec3 rgb=base*(.32+.72*key+.19*v.z)+.48*mainLight+.085*soft+.35*spec+.15*rim;
 rgb+=base*.23*max(0.,-v.y)*rim;
 rgb*=.58+.42*smoothstep(0.,.036,edge);
 rgb*=.92+.08*smoothstep(0.,.22,edge);
 gl_FragColor=vec4(rgb,1.);
 #include <colorspace_fragment>
}`
const materialCache = new Map<string, T.ShaderMaterial>()
function plastic(hex: string) {
  if (!materialCache.has(hex))
    materialCache.set(
      hex,
      new T.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: { base: { value: new T.Color(hex) } },
        side: T.DoubleSide,
      }),
    )
  return materialCache.get(hex)!
}
function Piece({ arc: a, color, thin }: { arc: Arc; color: string; thin: boolean }) {
  const normal = a.t.clone().cross(a.u)
  const center = a.p.clone().add(a.u)
  const q = new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(a.u.clone().negate(), a.t, normal),
  )
  return (
    <group position={center} quaternion={q}>
      <mesh geometry={thin ? wire : body} material={plastic(color)} dispose={null} />
      {!thin && (
        <>
          <mesh position={[1, 0, 0]}>
            <cylinderGeometry args={[0.255, 0.255, 0.032, 40]} />
            <meshStandardMaterial color="#263848" />
          </mesh>
          <mesh position={[0, 1, 0]} rotation={[0, 0, pi / 2]}>
            <cylinderGeometry args={[0.255, 0.255, 0.032, 40]} />
            <meshStandardMaterial color="#263848" />
          </mesh>
        </>
      )}
    </group>
  )
}
let gl = false
try {
  gl = !!document.createElement('canvas').getContext('webgl2')
} catch {
  gl = false
}
type Pose = {
  arcs: Arc[]
  scale: number
  rotation: T.Quaternion
  offset: T.Vector3
  width: number
  height: number
  colors: string[]
  thin: boolean
}
function FlatRenderer({ data }: { data: Pose }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const { arcs, scale, rotation, offset, width, height, colors, thin } = data
    const c = ref.current!,
      ctx = c.getContext('2d')!
    c.width = width * 2
    c.height = height * 2
    ctx.scale(2, 2)
    const rad = scale * (thin ? 0.035 : 0.305)
    const dots = arcs.flatMap((a, i) =>
      Array.from({ length: 110 }, (_, k) => ({
        v: at(a, (k * pi) / 218)
          .multiplyScalar(scale)
          .applyQuaternion(rotation)
          .add(offset),
        i,
        k,
      })),
    )
    for (const { v, i, k } of dots.sort((a, b) => a.v.z - b.v.z)) {
      const x = v.x + width / 2,
        y = height / 2 - v.y
      const grad = ctx.createRadialGradient(x - rad * 0.28, y - rad * 0.44, 0, x, y, rad)
      const color = new T.Color(colors[i])
      grad.addColorStop(0, '#' + color.clone().lerp(new T.Color('white'), 0.4).getHexString())
      grad.addColorStop(0.43, colors[i])
      grad.addColorStop(1, '#' + color.multiplyScalar(0.48).getHexString())
      ctx.fillStyle = k === 0 ? '#365263' : grad
      ctx.beginPath()
      ctx.arc(x, y, rad, 0, pi * 2)
      ctx.fill()
    }
  }, [data])
  return <canvas ref={ref} style={{ width: '100%', height: '100%' }} />
}
export function Toy({ arcs, drag, colors, motion = 0, staticView, select, story }: View) {
  const { s, set } = useApp(),
    ref = useRef<HTMLDivElement>(null)
  const [[width, height], resize] = useState([600, 500])
  const pointer = useRef<{ x: number; y: number; id: number } | null>(null)
  const fingers = useRef(new Map<number, number[]>())
  useLayoutEffect(() => {
    const el = ref.current!
    const observer = new ResizeObserver(() => resize([el.clientWidth || 1, el.clientHeight || 1]))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  const zoom = (ratio: number) => set({ zoom: Math.min(3, Math.max(0.4, s.zoom * ratio)) }, false)
  useEffect(() => {
    const el = ref.current!
    const wheel = (e: WheelEvent) => {
      if (story) return
      e.preventDefault()
      zoom(Math.exp(-e.deltaY * 0.001))
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  })
  const frame = useRef({ id: '', scale: 1 })
  const data = useMemo(() => {
    const [x, y, z] = staticView ? [0.32, 0, 0] : s.rotation
    const rotation = new T.Quaternion().setFromEuler(new T.Euler(x, y + motion, z, 'XYZ'))
    const bounds = new T.Box3(),
      points = arcs.flatMap((a) => [a.p, at(a, pi / 4), at(a, pi / 2)])
    points.forEach((p) => bounds.expandByPoint(p.clone().applyQuaternion(rotation)))
    const size = bounds.getSize(new V()),
      center = bounds.getCenter(new V())
    const fit = Math.min(
      (width * 0.79) / (size.x + 0.61),
      (height * 0.76) / (size.y + 0.61),
      Math.min(width, height) * 0.29,
    )
    const id = [width, height, arcs.length, s.preset].join(':')
    if (frame.current.id !== id && !pointer.current) frame.current = { id, scale: fit }
    const scale = (staticView ? fit : Math.min(frame.current.scale, fit * 1.1)) * s.zoom * (story ? 1.04 : 1)
    const offset = center.multiplyScalar(-scale)
    const list = colors ?? arcs.map((_, i) => palette[i % palette.length])
    return { arcs, scale, rotation, offset, width, height, colors: list, thin: s.thin }
  }, [arcs, width, height, staticView, s.rotation, motion, s.zoom, colors, s.thin])
  const { scale, rotation, offset } = data
  const pos = (p: T.Vector3) => {
    const v = p.clone().multiplyScalar(scale).applyQuaternion(rotation).add(offset)
    return [v.x + width / 2, height / 2 - v.y, v.z]
  }
  const dist = () => {
    const [[x, y], [a, b]] = [...fingers.current.values()]
    return Math.hypot(x - a, y - b) || 1
  }
  const release = (id: number) => {
    fingers.current.delete(id)
    pointer.current = null
  }
  function spin(x: number, y: number) {
    const r = new T.Quaternion().setFromEuler(new T.Euler(y, x, 0)).multiply(rotation)
    const e = new T.Euler().setFromQuaternion(r)
    set({ rotation: [e.x, e.y, e.z] }, false)
  }
  const [ready, markReady] = useState(!gl)
  const selected = drag && s.markers ? Math.min(s.selected, arcs.length - 1) : -1
  return (
    <div
      className="toy"
      ref={ref}
      tabIndex={0}
      aria-label="三维模型，拖动旋转，滚轮缩放"
      onKeyDown={(e) => {
        if (e.key.startsWith('Arrow')) {
          e.preventDefault()
          e.stopPropagation()
          spin(
            e.key === 'ArrowRight' ? 0.12 : e.key === 'ArrowLeft' ? -0.12 : 0,
            e.key === 'ArrowUp' ? -0.12 : e.key === 'ArrowDown' ? 0.12 : 0,
          )
        }
      }}
      onPointerDown={(e) => {
        const joint = (e.target as HTMLElement).closest('[data-joint]')
        const id = joint ? Number(joint.getAttribute('data-joint')) : -1
        if (id >= 0) {
          if (select) select(id)
          else set({ selected: id }, false)
          if (drag) set({})
        }
        ref.current?.setPointerCapture(e.pointerId)
        fingers.current.set(e.pointerId, [e.clientX, e.clientY])
        pointer.current = { x: e.clientX, y: e.clientY, id }
      }}
      onPointerMove={(e) => {
        const p = pointer.current
        if (!p || !fingers.current.has(e.pointerId)) return
        if (fingers.current.size === 2) {
          if (story) return
          const old = dist()
          fingers.current.set(e.pointerId, [e.clientX, e.clientY])
          zoom(dist() / old)
          return
        }
        const dx = e.clientX - p.x,
          dy = e.clientY - p.y
        p.x = e.clientX
        p.y = e.clientY
        fingers.current.set(e.pointerId, [e.clientX, e.clientY])
        if (p.id >= 0) drag?.(p.id, (dx - dy) * 0.012)
        else if (!staticView) spin(dx * 0.009, dy * 0.009)
      }}
      onPointerUp={(e) => release(e.pointerId)}
      onPointerCancel={(e) => release(e.pointerId)}
    >
      {!s.thin && (
        <div
          className="shadow"
          style={{
            width: Math.min(width * 0.66, scale * 3.35),
            top: Math.min(height * 0.89, height / 2 + scale * 2.1),
          }}
        />
      )}
      {gl ? (
        <Canvas
          onCreated={() => requestAnimationFrame(() => markReady(true))}
          orthographic
          frameloop="demand"
          dpr={[1, 2]}
          camera={{ position: [0, 0, 2500], near: 0.1, far: 6000 }}
          gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }}
        >
          <ambientLight intensity={1.7} />
          <group position={offset} scale={scale} quaternion={rotation}>
            {arcs.map((arc, i) => (
              <Piece key={i} arc={arc} color={data.colors[i]} thin={s.thin} />
            ))}
          </group>
        </Canvas>
      ) : (
        <FlatRenderer data={data} />
      )}
      <svg
        className="overlay"
        style={{ visibility: ready ? 'visible' : 'hidden' }}
        width={width}
        height={height}
      >
        <defs>
          <marker id="arr" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M0 0 L6 3 L0 6" fill="#18324a" />
          </marker>
        </defs>
        {arcs.map((a, i) => {
          const endpoint = at(a, pi / 2),
            normal = new V(0, 0, 1).applyQuaternion(rotation.clone().invert())
          normal.addScaledVector(a.u, -normal.dot(a.u)).normalize()
          const [x, y, z] = pos(endpoint.addScaledVector(normal, s.thin ? 0 : 0.295)),
            [u, v] = pos(at(a, pi / 2).addScaledVector(a.u, 0.73))
          const hidden =
            arcs.length < 26 &&
            arcs.some(
              (o, j) =>
                Math.abs(i - j) > 1 &&
                [0.1, 0.45, 0.8, 1.2, 1.5].some((k) => {
                  const [h, b, d] = pos(at(o, k))
                  return Math.hypot(x - h, y - b) < 0.26 * scale && d > z + 0.35 * scale
                }),
            )
          if (hidden && selected !== i) return null
          return (
            <g key={i}>
              {s.tangent && i === s.selected && (
                <line x1={x} y1={y} x2={u} y2={v} stroke="#18324a" strokeWidth="2.5" markerEnd="url(#arr)" />
              )}
              {s.markers && (drag || select) && !(story && arcs.length === 2 && i > 0) && (
                <g
                  className={'hotspot ' + (selected === i ? 'picked' : '')}
                  data-joint={i}
                  transform={'translate(' + x + ' ' + y + ')'}
                >
                  {selected === i && story && (
                    <>
                      <circle r="22" fill="#ffffff33" stroke="#fff" strokeDasharray="3 4" strokeWidth="2" />
                      <circle r="11" fill="#fff" stroke="#163948" strokeWidth="2" />
                      <path
                        d="M-7 0H7M-3 -4L-7 0L-3 4M3 -4L7 0L3 4"
                        stroke="#163948"
                        strokeWidth="1.6"
                        fill="none"
                      />
                    </>
                  )}
                  <title>关节 {i + 1}</title>
                  <circle className="hit" r="19" fill="transparent" />
                  {story ? null : selected === i ? (
                    <>
                      <circle r="15" fill="#113c48" stroke="white" strokeWidth="3" />
                      <text fill="white" textAnchor="middle" y="4" fontSize="12" fontWeight="700">
                        {i + 1}
                      </text>
                    </>
                  ) : (
                    <circle r={arcs.length > 20 ? 3 : 5.5} fill="#fff" stroke="#253e46" strokeWidth="1.6" />
                  )}
                </g>
              )}
            </g>
          )
        })}
      </svg>
      <div className="axis">
        <svg viewBox="-36 -36 72 72">
          {['x', 'y', 'z'].map((c, i) => {
            const v = new V().setComponent(i, 1).applyQuaternion(rotation)
            return (
              <g key={i} color={['#e86248', '#1da788', '#4489da'][i]}>
                <line x2={v.x * 24} y2={-v.y * 24} stroke="currentColor" strokeWidth="2.2" />
                <circle cx={v.x * 24} cy={-v.y * 24} r="3" fill="currentColor" />
                <text
                  x={v.x * 33}
                  y={3 - v.y * 33}
                  textAnchor="middle"
                  fill="currentColor"
                  fontSize="11"
                  fontWeight="bold"
                >
                  {c.toUpperCase()}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
      <div className="zoom" onPointerDown={(e) => e.stopPropagation()}>
        <Icon label="放大" onClick={() => zoom(1.16)}>
          <Plus />
        </Icon>
        <Icon label="缩小" onClick={() => zoom(1 / 1.16)}>
          <Minus />
        </Icon>
        <Icon label="恢复视角" onClick={() => set({ rotation: defaults.rotation, zoom: 1 })}>
          <Scan />
        </Icon>
      </div>
    </div>
  )
}
export function Mode() {
  const { s, set } = useApp()
  return (
    <div className="viewMode">
      <Seg
        labels={[
          <>
            <Box />
            实体
          </>,
          <>
            <Spline />
            骨架
          </>,
        ]}
        value={+s.thin}
        change={(n) => set({ thin: !!n })}
      />
    </div>
  )
}
export function Hint() {
  return (
    <div className="hint">
      <span>
        <Rotate3D />
        拖动旋转
      </span>
      <span>
        <Mouse />
        滚轮缩放
      </span>
      <span>
        <Move3d />
        拖动关节扭转
      </span>
    </div>
  )
}
