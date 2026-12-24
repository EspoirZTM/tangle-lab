import { useState } from 'react'
import { ExternalLink, Bookmark, LibraryBig, ArrowRight, Trash2 } from 'lucide-react'
import { decode, useApp, tabs, defaults } from './store'
const refs = [
  [
    'Tangled Tangles',
    'Demaine 等 · 2017',
    '反射、平移、刚性和锁定反例。重点看图 9 至图 11 与图 14。',
    'https://erikdemaine.org/papers/Tangle_MOVES2015/',
    2,
  ],
  [
    'Enumeration of Planar Tangles',
    'Douglas A. Torrance · 2020',
    '对偶图、面积与计数。表 4.1 按边数统计到 10，20 节还需补上 12 条边的构型。',
    'https://arxiv.org/abs/1906.01541',
    1,
  ],
  [
    'Properties of Regular Tangles',
    'Bowen、Pruitt 与 Torrance · 2024',
    '四分之一圆弧与正方形铺砌，也讨论三分之一和六分之一圆弧。',
    'https://arxiv.org/abs/2405.20793',
    1,
  ],
  [
    'Flat-State Connectivity of Linkages under Dihedral Motions',
    'Aloupis 等 · 2002',
    '比较一般二面角运动与局部翻转。定理 3 涉及单位正交闭链。',
    'https://erikdemaine.org/papers/Flat2Flat_ISAAC2002/',
    2,
  ],
  [
    'Tangle Toy Moduli',
    'Ather 与 Medellin · UIC 2016',
    '八节玩具的七个对称预设、旋转矩阵与闭合约束。',
    'https://www.mcl.math.uic.edu/mcl.math.uic.edu/wp-content/uploads/2016/08/F16-TTM-poster.pdf',
    3,
  ],
  [
    'Tangled Splines',
    '2016 · arXiv',
    '从切向量构造空间曲线，用方程描述闭合条件。',
    'https://arxiv.org/abs/1610.03129',
    3,
  ],
  [
    'Tangle Designer',
    'Erik 与 Martin Demaine · 2015',
    '从方格上的对偶图生成圆弧并枚举移动。',
    'https://erikdemaine.org/fonts/tangle/tangle.html',
    1,
  ],
  [
    'Tangle Font',
    'Demaine、Demaine 与 Taylor · 2016',
    '工坊中两套字母的原始几何编码。',
    'https://erikdemaine.org/fonts/tangle/',
    4,
  ],
  [
    'A000644',
    'OEIS · 平面构型数列',
    '对照 4 至 20 节的 1、1、3、7、31 种自由构型。',
    'https://oeis.org/A000644',
    1,
  ],
] as const
export default function Library() {
  const { set } = useApp()
  const [saved, S] = useState<{ time: string; data: string }[]>(() =>
    JSON.parse(localStorage.getItem('lab') || '[]'),
  )
  return (
    <main className="library">
      <h1>
        <Bookmark />
        我的构型
      </h1>
      {!saved.length ? (
        <p>点击实验台底部的书签，就能把当前形状和参数保存在本机。</p>
      ) : (
        <div className="shelf">
          {saved.map(({ time, data }, i) => {
            const s = decode(encodeURIComponent(data))
            return (
              <div className="card" key={i}>
                <h3>
                  {tabs[s.page]} ·{' '}
                  {s.page === 2 ? s.group : s.page === 1 ? s.w.length : s.page === 4 ? s.font : s.a.length} 节
                </h3>
                <p>{time}</p>
                <div className="row">
                  <button className="textBtn" onClick={() => set(s)}>
                    恢复实验 <ArrowRight />
                  </button>
                  <button
                    aria-label="删除书签"
                    onClick={() => {
                      const a = saved.filter((_, j) => j !== i)
                      S(a)
                      localStorage.setItem('lab', JSON.stringify(a))
                    }}
                  >
                    <Trash2 />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
      <h1>
        <LibraryBig />
        论文与参考资料
      </h1>
      <div className="shelf readingList">
        {refs.map(([title, author, description, url, page], i) => (
          <article className="card" key={title}>
            <small>
              0{i + 1}　{author}
            </small>
            <h2>
              <a href={url} target="_blank" rel="noreferrer">
                {title} <ExternalLink />
              </a>
            </h2>
            <p>{description}</p>
            <button className="textBtn" onClick={() => set({ ...(page === 3 ? defaults : {}), page })}>
              {tabs[page]} <ArrowRight />
            </button>
          </article>
        ))}
      </div>
      <p>
        站内图形由几何数据重新绘制。八节预设参考 UIC Virtual Tangle Toy，
        <a href="./UIC-LICENSE.txt">查看 MIT 许可</a>。
      </p>
    </main>
  )
}
