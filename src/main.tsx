import { createRoot } from 'react-dom/client'
import { useState, useEffect } from 'react'
import {
  CircleHelp,
  Share2,
  Copy,
  Ellipsis,
  ChevronDown,
  Bookmark,
  BookOpen,
  FlaskConical,
} from 'lucide-react'
import Story from './Story'
import { save } from './store'
import { useApp, tabs, defaults } from './store'
import { Icon, Dialog } from './Tools'
import Free from './Free'
import Plane from './Atlas'
import Connect from './Connect'
import Studio from './Studio'
import Library from './Library'
import 'katex/dist/katex.min.css'
import './style.css'
import './v2.css'
function App() {
  const { s, set, tip, notify } = useApp(),
    [dialog, D] = useState(''),
    [menu, M] = useState(0)
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') M(0)
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [])
  function go(page: number) {
    M(0)
    window.scrollTo(0, 0)
    set({
      page,
      ...(page === 1 ? { planeMode: 0 } : {}),
      ...(page === 3 && (s.a.length !== 8 || !s.closed)
        ? { a: defaults.a, selected: 0, preset: 0, closed: true }
        : {}),
      zoom: 1,
    })
  }
  const link = location.href.split(/[?#]/)[0] + '#' + encodeURIComponent(JSON.stringify(s))
  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      notify('分享链接已复制')
      D('')
    } catch {
      D('分享实验')
    }
  }
  return (
    <>
      <nav className="topNav">
        <button className="brand" onClick={() => go(6)}>
          <img src="./logo.svg" alt="" />
          Tangle Lab
        </button>
        <div className="sections">
          <button className={s.page === 6 ? 'here' : ''} onClick={() => go(6)}>
            探索故事
          </button>
          {['数学实验室', '延伸阅读'].map((t, k) => (
            <div key={t}>
              <button
                aria-expanded={menu === k + 1}
                className={s.page !== 6 && s.page < 4 === (k === 0) ? 'here' : ''}
                onClick={() => M(menu === k + 1 ? 0 : k + 1)}
              >
                {t}
                <ChevronDown />
              </button>
              {menu === k + 1 && (
                <div className="fly">
                  {(k ? [4, 5] : [0, 1, 2, 3]).map((i) => (
                    <button key={i} onClick={() => go(i)}>
                      {k ? <BookOpen /> : <FlaskConical />}
                      {tabs[i]}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="navActions">
          <button className="share" onClick={() => D('分享实验')}>
            <Share2 />
            分享
          </button>
          <Icon label="更多" onClick={() => M(menu === 3 ? 0 : 3)}>
            <Ellipsis />
          </Icon>
          {menu === 3 && (
            <div className="fly">
              <button
                onClick={() => {
                  save()
                  M(0)
                }}
              >
                <Bookmark />
                保存书签
              </button>
              <button
                onClick={() => {
                  D('分享实验')
                  M(0)
                }}
              >
                <Share2 />
                分享实验
              </button>
              <button
                onClick={() => {
                  M(0)
                  D('操作帮助')
                }}
              >
                <CircleHelp />
                操作帮助
              </button>
            </div>
          )}
        </div>
      </nav>
      {!!menu && <div className="menuBack" onClick={() => M(0)} />}
      {s.page === 6 ? (
        <Story />
      ) : s.page === 0 ? (
        <Free />
      ) : s.page === 1 ? (
        <Plane />
      ) : s.page === 2 ? (
        <Connect />
      ) : s.page === 3 ? (
        <Free space />
      ) : s.page === 4 ? (
        <Studio />
      ) : (
        <Library />
      )}
      {tip && (
        <div role="status" className="toast">
          {tip}
        </div>
      )}
      {dialog && (
        <Dialog title={dialog} close={() => D('')}>
          {dialog === '分享实验' ? (
            <>
              <p>链接包含当前实验的构型和视角。局域网外的朋友需要能访问同一个网站。</p>
              <input aria-label="分享链接" readOnly value={link} onFocus={(e) => e.target.select()} />
              <button className="primary" onClick={copy}>
                <Copy />
                复制链接
              </button>
            </>
          ) : (
            <>
              <h3>从转动一个关节开始</h3>
              <p>
                按住白色圆点，左右拖动即可扭转。拖动画布调整视角，滚动鼠标或用双指缩放。也可以在工具栏选中关节，使用方向键调整滑块。
              </p>
              <h3>播放与保存</h3>
              <p>
                空格播放或暂停，左右键调节进度。使用 Ctrl + Z 撤销，Ctrl + Shift + Z
                重做。书签会把当前构型存入本机资料库。
              </p>
              <h3>继续探索</h3>
              <p>
                在平面构型里挑战展平，或到连通性实验里寻找最短路径。八节闭环在构型空间里可以留下自己的轨迹。
              </p>
            </>
          )}
        </Dialog>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
