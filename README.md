<a href="https://espoirztm.github.io/tangle-lab/"><img src="docs/images/cover.png" width="100%" alt="Tangle Lab · 扭扭乐的数学世界"></a>

<div align="center">

### 一根扭扭乐，究竟有多少自由？

拖动一个关节，给一条闭环找路，看看一个形状怎样变成空间里的一个点。

**[开始六幕故事 ↗](https://espoirztm.github.io/tangle-lab/)**　 · 　[自由实验台](https://espoirztm.github.io/tangle-lab/#%7B%22page%22%3A0%7D)　 · 　[数学手册](docs/guide.md)　 · 　[本地运行](#本地运行)

[![GitHub Pages](https://github.com/EspoirZTM/tangle-lab/actions/workflows/pages.yml/badge.svg?branch=main)](https://github.com/EspoirZTM/tangle-lab/actions/workflows/pages.yml)
![React](https://img.shields.io/badge/React-19-167b95?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-326ac1?logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-WebGL-183345?logo=threedotjs&logoColor=white)

</div>

## 01　一样长，围出的面积也一样吗？

下面三条闭环都由 **12 段半径相同的四分之一圆弧**拼成。先凭直觉选一个，再数数每个形状里有几条深色线段。

[![十二节的三种平面构型及其对偶图](docs/images/twelve.svg)](https://espoirztm.github.io/tangle-lab/#%7B%22page%22%3A1%2C%22dual%22%3Atrue%7D)

<details>
<summary><b>揭晓答案　·　为什么数线段就够了？</b></summary>

**③ 最大，① 和 ② 一样大。** 深色线段是对偶图的边。设边数为 $m$，圆弧半径为 $r$，闭环围成的面积为

$$A=(4m+\pi)r^2$$

前两个形状各有两条边，第三个有四条。半径取 1 时，第三个多围出了 8 个单位面积。试着在[面积实验](https://espoirztm.github.io/tangle-lab/#%7B%22page%22%3A6%2C%22chapter%22%3A2%7D)里拖动滑块，看每条边怎样贡献一个小方块。

</details>

## 02　从一个形状到另一个，要走几步？

[打开这道 20 节挑战](https://espoirztm.github.io/tangle-lab/#%7B%22page%22%3A2%2C%22group%22%3A20%2C%22from%22%3A16%2C%22to%22%3A30%7D)，从 **#17** 走到 **#31**。先允许反射和平移，再关掉平移。你猜最短路径会变长多少？

[![放大的构型关系图，每个节点显示对应的闭环形状](docs/images/network.png)](https://espoirztm.github.io/tangle-lab/#%7B%22page%22%3A2%2C%22group%22%3A20%2C%22from%22%3A4%2C%22to%22%3A1%7D)

图中共有 **31 个构型、136 对直接连接**。蓝线表示反射，绿线表示平移，双色线表示两种动作都能到达。只有经过节点才能换线，线路交叉处不能抄近道。

<details>
<summary><b>查看步数与找路方法</b></summary>

两种动作都允许时最少走 **4 步**，只允许反射时最少走 **8 步**。点击「逐层找路」，看搜索从起点向外扩展。终点第一次亮起时的层数就是最短距离。

展开大图后，滚轮或双指可以缩放。放大到 150% 看形状，300% 看邻居数量。按 <kbd>0</kbd> 复位，按 <kbd>Esc</kbd> 退出大图。

</details>

## 03　把一个形状变成一个点

八节闭环在平面上只有一种基本形状。把它拿起来，扭动一个关节，其他关节会跟着调整。把每个关节的角度写下来，就得到一组描述形状的坐标。

| 想弄清的问题 | 可以亲手做的实验 |
| :--- | :--- |
| 转满 360°，为什么首尾还有缺口？ | [十八节展平](https://espoirztm.github.io/tangle-lab/#%7B%22page%22%3A6%2C%22chapter%22%3A1%7D) · 点「数箭头」，比较东西和南北的数量 |
| 明明能动，为什么走不出去？ | [七个锁定构型](https://espoirztm.github.io/tangle-lab/#%7B%22page%22%3A6%2C%22chapter%22%3A4%7D) · 找出 308 节闭环的全部出口 |
| 两个独立的角度能画成什么？ | [从纸到环面](https://espoirztm.github.io/tangle-lab/#%7B%22page%22%3A6%2C%22chapter%22%3A5%7D) · 选「两个角」，把滑块拖到最右端 |
| 八个关节能独立调整几个？ | [八节构型空间](https://espoirztm.github.io/tangle-lab/#%7B%22page%22%3A3%7D) · 切换「局部」，再试试花生形 |
| 字母 R 怎样变成 Z？ | [创意工坊](https://espoirztm.github.io/tangle-lab/#%7B%22page%22%3A4%2C%22studio%22%3A1%7D) · 逐步观看 18 次局部移动 |

> [!NOTE]
> 两个独立的周期角构成环面。八节闭环还要满足六个闭合方程。约束独立时，局部自由度为 $8-6=2$。仅凭二维投影或采样点云，还不能确定整个构型空间的拓扑。

## 本地运行

使用 Node.js 22.12 或更高版本。项目可在浏览器中独立运行，无需后端。

```bash
git clone https://github.com/EspoirZTM/tangle-lab.git
cd tangle-lab
npm ci
npm run dev
```

打开终端显示的本地地址。Windows PowerShell 若限制脚本执行，可用 `npm.cmd` 代替 `npm`。

<details>
<summary><b>开发、测试与部署</b></summary>

| 命令 | 用途 |
| --- | --- |
| `npm test` | 验证枚举、闭合、移动、布线与最短路径 |
| `npm run build` | 检查 TypeScript 类型并生成静态目录 `dist/` |
| `npm run test:browser` | 构建后，用已安装的 Chrome 检查桌面与手机视口 |
| `npm run preview` | 在本地预览生产构建 |

推送到 `main` 后，[GitHub Actions](.github/workflows/pages.yml) 自动测试、构建并发布到 GitHub Pages。

</details>

<details>
<summary><b>从数学问题找到源码</b></summary>

| 主题 | 实现 |
| --- | --- |
| 六幕故事与三维玩具 | [Story.tsx](src/Story.tsx) · [Toy.tsx](src/Toy.tsx) |
| 平面枚举与局部移动 | [plane.ts](src/plane.ts) · [Atlas.tsx](src/Atlas.tsx) |
| 关系图、正交走线与搜索 | [Network.tsx](src/Network.tsx) · [circuit.ts](src/circuit.ts) · [routing.ts](src/routing.ts) |
| 闭合求解与角度投影 | [space.ts](src/space.ts) · [World.tsx](src/World.tsx) · [Free.tsx](src/Free.tsx) |

</details>

## 论文与致谢

平面枚举参考 [Enumeration of Planar Tangles](https://arxiv.org/abs/1906.01541)，局部移动与锁定案例来自 [Tangled Tangles](https://erikdemaine.org/papers/Tangle_MOVES2015/)。八节预设参考 [UIC Virtual Tangle Toy](public/UIC-LICENSE.txt)，字母几何数据来自 [Tangle Font](https://erikdemaine.org/fonts/tangle/)。

[完整出处、模型边界与字体许可](docs/guide.md)　 · 　[在线资料库](https://espoirztm.github.io/tangle-lab/#%7B%22page%22%3A5%7D)　 · 　[反馈问题](https://github.com/EspoirZTM/tangle-lab/issues)

---

<div align="center">

**[回到实验台，亲手扭一扭 ↗](https://espoirztm.github.io/tangle-lab/#%7B%22page%22%3A0%7D)**

</div>
