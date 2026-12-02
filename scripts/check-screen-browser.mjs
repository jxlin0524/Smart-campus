import { chromium, expect } from '@playwright/test'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const server = await createServer({ server: { host: '127.0.0.1', port: 5176, strictPort: true } })
let browser
try {
  await mkdir('artifacts', { recursive: true })
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('http://127.0.0.1:5176/')
  await page.locator('.building-card').first().waitFor()
  await page.screenshot({ path: 'artifacts/screen-overview.png', fullPage: true })
  assert.equal(await page.locator('.building-card').count(), 5)
  assert.ok(
    await page.locator('.screen-main').evaluate((el) => el.scrollHeight <= el.clientHeight + 2),
    'Overview should fit at 1920x1080',
  )
  const cards = page.locator('.building-card')
  await page.getByRole('heading', { name: '最新预警动态' }).waitFor()
  await page.locator('.building-card small span').first().waitFor()
  const panelEdges = await page
    .locator('.work-panel')
    .evaluateAll((nodes) => nodes.map((el) => el.getBoundingClientRect().bottom))
  const footerTop = await page
    .locator('.screen-footer')
    .evaluate((el) => el.getBoundingClientRect().top)
  assert.ok(
    panelEdges.every((bottom) => footerTop - bottom >= 0 && footerTop - bottom <= 18),
    'panels reach footer gutter',
  )
  assert.ok(
    await page.evaluate(
      () =>
        document.documentElement.scrollHeight <= innerHeight &&
        document.documentElement.scrollWidth <= innerWidth,
    ),
  )
  const keys = await cards.evaluateAll((nodes) =>
    nodes.map((card) => [
      Number(card.querySelector('small span').textContent.match(/\d+/)[0]),
      ...['C', 'B', 'D'].map((state) =>
        Number(
          card
            .querySelector('.state-' + state)
            .textContent.trim()
            .split(/\s+/)
            .at(-1),
        ),
      ),
    ]),
  )
  assert.deepEqual(
    keys,
    [...keys].sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2] || b[3] - a[3]),
  )
  await page.locator('.role-switcher .el-select').click()
  await page.getByRole('option', { name: '学院/辅导员', exact: true }).click()
  await page.getByRole('heading', { name: '我的红黄预警' }).waitFor()
  await page.getByRole('heading', { name: '申诉待审核与待闭环' }).waitFor()
  assert.equal(await cards.count(), 0)
  assert.ok(
    await page
      .locator('.work-panel .student-list')
      .first()
      .evaluate((el) => {
        const extra = el.firstElementChild.cloneNode(true)
        extra.style.height = '1500px'
        el.append(extra)
        el.scrollTop = 25
        const ok = el.scrollTop > 0 && document.documentElement.scrollHeight <= innerHeight
        extra.remove()
        return ok
      }),
  )
  await page.locator('.role-switcher .el-select').click()
  await page.getByRole('option', { name: '学工/校管理员', exact: true }).click()
  await cards.first().waitFor()
  assert.equal(await page.locator('.overview-grid canvas, .screen-header img').count(), 0)
  await page.setViewportSize({ width: 1366, height: 768 })
  assert.ok(
    await cards.evaluateAll((nodes) =>
      nodes.every((card) => {
        const rect = card.getBoundingClientRect()
        return (
          rect.left >= 0 && rect.right <= innerWidth && card.scrollWidth <= card.clientWidth + 1
        )
      }),
    ),
  )
  await page.screenshot({ path: 'artifacts/screen-overview-1366.png', fullPage: true })
  await page.setViewportSize({ width: 1920, height: 1080 })
  const liveCounts = await page.locator('.overview-counts').innerText()
  assert.equal(await page.getByRole('dialog', { name: '历史回放' }).count(), 0)
  await page.getByRole('button', { name: '历史回放' }).click()
  await page.getByRole('button', { name: '23:00', exact: true }).click()
  await page.getByText('历史快照 · 只读').waitFor()
  await page.locator('.replay-states').waitFor()
  assert.equal(await page.locator('.overview-counts').innerText(), liveCounts)
  await page.getByRole('button', { name: '回到最新' }).click()
  await page.getByRole('button', { name: '播放回放', exact: true }).click()
  await page.locator('.replay-track button.selected').filter({ hasText: '23:10' }).waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('dialog', { name: '历史回放' }).waitFor({ state: 'hidden' })
  await page.setViewportSize({ width: 375, height: 812 })
  await page.getByRole('button', { name: '历史回放' }).click()
  const replayDialog = page.getByRole('dialog', { name: '历史回放' })
  const bounds = await replayDialog.boundingBox()
  assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= 375)
  await page.getByRole('button', { name: '23:20', exact: true }).click()
  await page.locator('.replay-states').waitFor()
  await page.screenshot({ path: 'artifacts/screen-replay-375.png', animations: 'disabled' })
  await page.keyboard.press('Escape')
  await replayDialog.waitFor({ state: 'hidden' })
  await page.setViewportSize({ width: 1920, height: 1080 })
  await cards.filter({ hasText: '东1舍' }).click()
  await page.locator('.room-grid').waitFor()
  for (const label of ['视频点位', '门禁点', 'Wi-Fi AP'])
    assert.equal(await page.getByLabel(label).isChecked(), false)
  await page.getByLabel('视频点位').check()
  await page
    .locator('.floor-plan')
    .getByText(/摄像头/)
    .first()
    .waitFor()
  await page.getByLabel('视频点位').uncheck()
  assert.equal(
    await page
      .locator('.floor-plan')
      .getByText(/摄像头/)
      .count(),
    0,
  )
  await page.screenshot({ path: 'artifacts/screen-building.png', fullPage: true })
  await page.locator('.role-switcher .el-select').click()
  await page.getByRole('option', { name: '宿管', exact: true }).click()
  await page.locator('.student-row').first().waitFor()
  await page.getByRole('button', { name: /清除房间筛选/ }).click()
  await page.locator('.floor-button').nth(1).click()
  await page.locator('.room-grid button').filter({ hasText: '202 室' }).click()
  await page.getByRole('heading', { name: '202 室学生' }).waitFor()
  await page.locator('.student-row').first().click()
  await page.getByText('暂无更多门禁记录，等待其他数据源（Wi-Fi/水电）接入').waitFor()
  assert.equal(await page.locator('.evidence-timeline li').count(), 1)
  await page.locator('.screen-toolbar').getByRole('link', { name: '预警处置工作台' }).click()
  await page.getByRole('button', { name: '张*****', exact: true }).click()
  await page.waitForURL('**/#/screen/students/MOCK20260003')
  const timeline = page.locator('.evidence-timeline')
  await timeline.waitFor()
  assert.deepEqual(await timeline.locator('time').allTextContents(), [
    '2026-11-01 23:58:46',
    '2026-11-01 23:59:56',
  ])
  assert.deepEqual(await timeline.locator('strong').allTextContents(), ['通道G04', '通道G01'])
  assert.equal(await timeline.getByText('来源：真实脱敏样本', { exact: true }).count(), 2)
  for (const width of [1920, 1366, 375]) {
    await page.setViewportSize({ width, height: width === 375 ? 812 : 1080 })
    const nav = await page.locator('.screen-toolbar nav').boundingBox()
    for (const selector of ['.page-title .eyebrow', '.page-title h2']) {
      const label = await page.locator(selector).boundingBox()
      assert.ok(nav && label && label.x >= 24 && Math.abs(label.x - nav.x) <= 1)
    }
  }
  await page.setViewportSize({ width: 1920, height: 1080 })
  await page.screenshot({ path: 'artifacts/screen-evidence.png', fullPage: true })
  await page.locator('.screen-toolbar').getByRole('link', { name: '预警处置工作台' }).click()
  await page.locator('tbody tr').first().waitFor()
  await page
    .locator('tbody tr')
    .filter({ hasText: 'MOCK••••0003' })
    .getByRole('button', { name: '处置回填' })
    .click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: '保存模拟处置' }).click()
  await dialog.getByText('请填写备注；误报必须选择原因。').waitFor()
  await dialog.locator('textarea').fill('浏览器测试：已联系学生，现场核实。')
  await dialog.getByText('已闭环', { exact: true }).click()
  await dialog.getByRole('button', { name: '保存模拟处置' }).click()
  await dialog.waitFor({ state: 'hidden' })
  assert.ok(
    (await page.locator('tbody tr').filter({ hasText: 'MOCK••••0003' }).innerText()).includes(
      '已闭环',
    ),
  )
  await page.screenshot({ path: 'artifacts/screen-alerts.png', fullPage: true })
  await page.locator('.screen-toolbar').getByRole('link', { name: '统计分析' }).click()
  await page.locator('.el-message').waitFor({ state: 'hidden' })
  await page.locator('.statistics-grid canvas').first().waitFor()
  await page.getByRole('button', { name: '月报', exact: true }).click()
  const summary = page.getByRole('complementary', { name: '真实样本概览' })
  await expect(summary).toContainText(/100\s*条.*62\s*名.*22:54\s*–\s*23:59/)
  assert.deepEqual(await page.getByLabel('统计分组').locator('option').allTextContents(), [
    '按楼层',
    '按宿舍',
  ])
  assert.equal(await page.getByLabel('统计分组').inputValue(), 'floor')
  await page.getByRole('img', { name: '按楼层对比：1层、2层、3层', exact: true }).waitFor()
  await page.getByLabel('统计分组').selectOption('room')
  await page.getByLabel('分组指标').selectOption('handling')
  assert.ok(
    await page.locator('.screen-main').evaluate((el) => el.scrollHeight <= el.clientHeight + 2),
    'Statistics should fit at 1920x1080',
  )
  await page.screenshot({ path: 'artifacts/screen-statistics.png', fullPage: true })
  await page.locator('.role-switcher .el-select').click()
  await page.getByRole('option', { name: '学院/辅导员', exact: true }).click()
  await page
    .getByRole('img', { name: '按班级对比：2026级1班、2026级2班、2026级3班', exact: true })
    .waitFor()
  assert.deepEqual(await page.getByLabel('统计分组').locator('option').allTextContents(), [
    '按班级',
  ])
  await page.locator('.role-switcher .el-select').click()
  await page.getByRole('option', { name: '学工/校管理员', exact: true }).click()
  assert.deepEqual(await page.getByLabel('统计分组').locator('option').allTextContents(), [
    '按学院',
    '按楼栋',
  ])
  assert.equal(await page.getByLabel('统计分组').inputValue(), 'college')
  await page.getByLabel('统计分组').selectOption('building')
  await page.locator('.screen-toolbar').getByRole('link', { name: '验收指标看板' }).click()
  const acceptance = page.getByRole('table', { name: '验收指标看板' })
  await acceptance.getByRole('rowheader').first().waitFor()
  assert.equal(await acceptance.getByRole('rowheader').count(), 7)
  assert.deepEqual(await acceptance.getByRole('columnheader').allTextContents(), [
    '指标名称',
    '建议目标',
    '当前模拟值',
    '状态',
  ])
  assert.equal(await page.locator('.acceptance-view canvas').count(), 0)
  for (const [width, height] of [
    [1280, 720],
    [1366, 768],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    await expect
      .poll(
        () =>
          page
            .locator('.screen-main')
            .evaluate((el) =>
              [el, document.documentElement].every(
                (node) =>
                  node.scrollHeight <= node.clientHeight + 1 &&
                  node.scrollWidth <= node.clientWidth + 1,
              ),
            ),
        { message: 'Acceptance table must fit at ' + width + 'x' + height },
      )
      .toBe(true)
    const rowHeights = await acceptance
      .getByRole('rowheader')
      .evaluateAll((cells) => cells.map((cell) => cell.getBoundingClientRect().height))
    assert.ok(Math.max(...rowHeights) - Math.min(...rowHeights) <= 1)
    const tableBounds = await acceptance.boundingBox()
    const footerBounds = await page.locator('.screen-footer').boundingBox()
    assert.ok(
      tableBounds &&
        footerBounds &&
        Math.abs(tableBounds.y + tableBounds.height - footerBounds.y) <= 1,
    )
  }
  await page.screenshot({ path: 'artifacts/screen-acceptance.png', fullPage: true })
  await page.locator('.role-switcher .el-select').click()
  await page.getByRole('option', { name: '宿管', exact: true }).click()
  await page.waitForURL('**/#/screen/overview')
  await page.getByRole('heading', { name: '本楼待核查房间' }).waitFor()
  await page.getByRole('link', { name: '现场记录 / 转码' }).waitFor()
  assert.equal(await cards.count(), 0)
  await page.getByRole('button', { name: '暂停模拟推送' }).click()
  await page.getByRole('button', { name: '开启模拟推送' }).click()
  await page.locator('.alert-popup').waitFor()
  await page.screenshot({ path: 'artifacts/screen-alert-popup.png', fullPage: true })
  await page.getByRole('button', { name: '进入处置工作台 →' }).click()
  await page.waitForURL('**/#/screen/alerts?student=*')
  assert.equal(await page.locator('tbody tr').count(), 1)
  await page.locator('.screen-toolbar').getByRole('link', { name: '宿舍楼宇总览' }).click()
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.screenshot({ path: 'artifacts/screen-overview-1280.png', fullPage: true })
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    'No horizontal overflow',
  )
  await page.locator('.role-switcher .el-select').click()
  await page.getByRole('option', { name: '运维人员', exact: true }).click()
  await page.getByRole('heading', { name: '当前中断 / 离线告警' }).waitFor()
  await page.locator('.role-switcher .el-select').click()
  await page.getByRole('option', { name: '宿管', exact: true }).click()
  await page.getByRole('heading', { name: '本楼待核查房间' }).waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'PASS: six pages, 1920x1080 layout, replay, device layers, role switching, validated handling and 1280 layout. Screenshots in artifacts/.',
  )
} finally {
  await browser?.close()
  await server.close()
}
