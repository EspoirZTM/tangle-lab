import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve } from 'node:path'
const base = '/tangle-lab/'
const server = createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname
  if (!pathname.startsWith(base)) {
    res.writeHead(404).end()
    return
  }
  try {
    const file = resolve('dist', pathname.slice(base.length) || 'index.html')
    const data = await readFile(file)
    res.setHeader(
      'Content-Type',
      {
        '.js': 'text/javascript',
        '.html': 'text/html',
        '.css': 'text/css',
        '.svg': 'image/svg+xml',
        '.woff2': 'font/woff2',
      }[extname(file)] || 'application/octet-stream',
    )
    res.end(data)
  } catch {
    res.writeHead(404).end()
  }
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const url = 'http://127.0.0.1:' + server.address().port + base
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
const errors = []
page.setDefaultTimeout(7000)
page.on('pageerror', (e) => {
  console.log(e)
  errors.push(e.message)
})
page.on('console', (m) => {
  if (m.type() === 'error') {
    console.log(m.text().slice(0, 300))
    errors.push(m.text())
  }
})
const btn = (name) => page.getByRole('button', { name, exact: true })
const nav = async (name) => {
  await btn(['创意工坊', '资料库'].includes(name) ? '延伸阅读' : '数学实验室').click()
  await page.locator('nav').getByText(name, { exact: true }).click()
}
await mkdir('output/playwright', { recursive: true })
const shot = async (name) => {
  await page.waitForTimeout(420)
  await page.screenshot({ path: 'output/playwright/' + name + '.png' })
  console.log(name)
}
try {
  await page.goto(url)
  await page.locator('.hotspot').first().waitFor()
  await shot('story')
  await btn('开始探索').click()
  await btn('数箭头').click()
  await btn('走一圈').click()
  await page.getByText(/累计转角/).waitFor()
  for (const j of [2, 3, 4, 5]) {
    await page.locator('.chapterBar button').nth(j).click()
    await page.waitForFunction(
      (i) => document.querySelectorAll('.chapterBar button')[i].classList.contains('live'),
      j,
    )
    await page.waitForTimeout(500)
    if (j === 2) await page.getByLabel('面积分解').fill('1')
    if (j === 3) await page.locator('.labStrip button').first().click()
    if (j === 4) await btn('穷举出口').click()
  }
  await btn('两个角').click()
  await page.getByLabel('卷起参数纸').fill('2')
  await shot('torus')
  await nav('自由实验台')
  await page.locator('.picked').waitFor()
  await shot('desk')
  const old = await page.locator('.read').innerText()
  const joint = await page.locator('.picked').boundingBox()
  await page.mouse.move(joint.x + 16, joint.y + 16)
  await page.mouse.down()
  await page.mouse.move(joint.x + 46, joint.y + 16, { steps: 5 })
  await page.mouse.up()
  assert.notEqual(await page.locator('.read').innerText(), old)
  await btn('保存到资料库').click()
  await btn('开始挑战').click()
  await btn('翻转第 7 节').click()
  await btn('带回三维实验台').click()
  await page.getByText('✓ 挑战完成！').waitFor()
  await nav('平面构型')
  await btn('对偶图')
    .or(page.getByRole('switch', { name: '对偶图' }))
    .click()
  await shot('atlas')
  await btn('绘制').click()
  for (const x of [60, 90, 120, 150]) {
    const pad = await page.locator('svg.edit').boundingBox()
    await page.mouse.click(pad.x + (x * pad.width) / 300, pad.y + (90 * pad.height) / 300)
    await page.waitForTimeout(130)
  }
  await shot('edit')
  await btn('载入实验台').click()
  await page.getByText('共 7 种构型').waitFor()
  await btn('20').click()
  await page.getByText('共 31 种构型').waitFor()
  await page.locator('.tile').nth(3).click()
  await page.getByText('编码与导出').click()
  const download = page.waitForEvent('download')
  await btn('PNG').click()
  assert.equal((await download).suggestedFilename(), 'tangle.png')
  await page.getByText('能否展平？').click()
  await page.getByLabel('展平节数').fill('10')
  await page.getByText('该节数无法展平').waitFor()
  await shot('flat')
  await nav('连通性')
  await page.locator('.node').first().waitFor()
  await shot('graph')
  await page.setViewportSize({ width: 1158, height: 848 })
  await page.locator('.left select').first().selectOption('20')
  await page.getByText('31 点 · 136 边').waitFor()
  const net = page.locator('svg.net')
  const percent = page.locator('.graphControls output')
  await btn('放大关系图').click()
  assert.equal(await percent.innerText(), '125%')
  await btn('缩小关系图').click()
  assert.equal(await percent.innerText(), '100%')
  await net.hover()
  await page.mouse.wheel(0, -160)
  await page.waitForFunction(() => document.querySelector('.graphControls output').textContent !== '100%')
  const zoomed = await percent.innerText()
  await btn('展开大图').click()
  await page.locator('dialog[open]').waitFor()
  assert.equal(await page.locator('.node').count(), 31)
  assert.ok((await page.locator('.wire').count()) < 136)
  await btn('全图').click()
  assert.equal(await page.locator('.wire').count(), 136)
  await btn('邻域').click()
  assert.equal(await percent.innerText(), zoomed)
  const box = await net.boundingBox()
  assert.ok(box.width > 700 && box.height > 480)
  const first = page.locator('.node').nth(0)
  await first.hover()
  const before = await net.locator('> g').getAttribute('transform')
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.65, { steps: 8 })
  await page.mouse.up()
  assert.notEqual(await net.locator('> g').getAttribute('transform'), before)
  await btn('重置关系图视图').click()
  assert.equal(await percent.innerText(), '100%')
  await page.locator('.node').nth(4).click()
  await page.getByText('20 节 · 构型 #5', { exact: true }).last().waitFor()
  await shot('expanded')
  for (let j = 0; j < 2; j++) await btn('放大关系图').click()
  await page.locator('.node .drawing').first().waitFor()
  await shot('zoom-detail')
  await btn('重置关系图视图').click()
  await page.keyboard.press('Escape')
  await page.locator('dialog[open]').waitFor({ state: 'hidden' })
  assert.equal(await page.getByLabel('起点', { exact: true }).inputValue(), '4')
  await shot('compact')
  await page.locator('.left select').first().selectOption('12')
  await page.setViewportSize({ width: 1366, height: 768 })
  await btn('仅反射').or(btn('反射').first()).click()
  await page.getByText('已穷举，不可达').first().waitFor()
  await btn('全部').click()
  await btn('播放路径').click()
  await page.locator('.toy').waitFor()
  await shot('flip')
  await page.locator('.left select').first().selectOption('308')
  await page.getByText('7 点 · 6 边').waitFor()
  await shot('lock')
  await nav('构型空间')
  await page.locator('.map circle').nth(100).waitFor()
  await shot('space')
  await btn('点云').click()
  await page.locator('.rotatePlot circle').nth(100).waitFor()
  await btn('局部').click()
  await page.getByText(/这里的约束/).waitFor()
  assert.equal(await page.locator('.patch').count(), 0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.locator('.left select').first().selectOption('0')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.getByText(/用关节/).waitFor()
  await page.locator('.patch circle').nth(33).click()
  await shot('local')
  await btn('双角').click()
  await btn('标记起点').click()
  await page.getByRole('slider', { name: '关节角度' }).fill('124')
  await btn('连接到此处').click()
  await btn('暂停').waitFor()
  await btn('暂停').click()
  await page.locator('.map').click()
  await nav('创意工坊')
  await shot('font')
  const poster = page.waitForEvent('download')
  await btn('海报 PNG').click()
  assert.equal((await poster).suggestedFilename(), 'tangle.png')
  await btn('56 节').click()
  await btn('H').click()
  await page.getByText('观察 R → Z').click()
  await btn('下一步').click()
  await btn('播放变形').click()
  await page.locator('.toy').waitFor()
  await shot('route')
  await nav('资料库')
  await page.getByText('恢复实验').click()
  await page.locator('.toy').waitFor()
  await btn('分享').click()
  const href = await page.getByLabel('分享链接').inputValue()
  await page.goto(href)
  await page.reload()
  await page.locator('.toy').waitFor()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(url)
  await page.reload()
  await page.locator('.picked').waitFor()
  await shot('story-mobile')
  await nav('自由实验台')
  await shot('mobile')
  await btn('实验工具').click()
  await shot('drawer')
  await btn('收起工具').click()
  for (const name of ['平面构型', '连通性', '构型空间', '创意工坊', '资料库']) {
    await nav(name)
    await page.waitForTimeout(150)
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth), name)
  }
  await nav('连通性')
  await btn('构型关系图').click()
  await btn('展开大图').click()
  await net.waitFor()
  const mobile = await net.boundingBox()
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 })
  function touches(type, d) {
    return session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: d
        ? [-1, 1].map((sign, i) => ({
            id: i,
            x: mobile.x + mobile.width / 2 + sign * d,
            y: mobile.y + mobile.height / 2,
          }))
        : [],
    })
  }
  await touches('touchStart', 35)
  await touches('touchMove', 55)
  await touches('touchMove', 75)
  await touches('touchEnd', 0)
  await page.waitForFunction(
    () => parseInt(document.querySelector('.graphControls output').textContent) > 160,
  )
  await btn('重置关系图视图').click()
  await shot('mobile-graph')
  await btn('关闭大图').click()
  await btn('展开大图').waitFor()
  assert.deepEqual(errors, [])
  console.log('Desktop, mobile and nested base passed')
} finally {
  await browser.close()
  server.close()
}
