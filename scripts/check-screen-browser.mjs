import { chromium } from '@playwright/test'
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
  assert.ok(
    await page
      .locator('.building-card')
      .last()
      .evaluate(
        (el) =>
          el.getBoundingClientRect().bottom <
          el.closest('.campus-map').getBoundingClientRect().bottom,
      ),
    'All building cards must be fully visible',
  )
  assert.ok(
    await page
      .locator('.overview-summary .panel-note')
      .evaluate(
        (el) =>
          el.getBoundingClientRect().bottom <
          el.closest('.screen-panel').getBoundingClientRect().bottom,
      ),
    'Summary must stay inside its panel',
  )
  await page.getByRole('button', { name: '23:00', exact: true }).click()
  await page.getByText('历史快照 · 只读').waitFor()
  await page.getByRole('button', { name: '回到最新' }).click()
  await page.locator('.building-card').first().click()
  await page.locator('.room-grid').waitFor()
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
  await page.locator('.student-row').first().click()
  await page.locator('.evidence-timeline').waitFor()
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
  await page.locator('.acceptance-card').first().waitFor()
  assert.equal(await page.locator('.acceptance-card').count(), 7)
  assert.ok(
    await page.locator('.screen-main').evaluate((el) => el.scrollHeight <= el.clientHeight + 2),
    'Acceptance should fit at 1920x1080',
  )
  await page.screenshot({ path: 'artifacts/screen-acceptance.png', fullPage: true })
  await page.locator('.role-switcher .el-select').click()
  await page.getByRole('option', { name: '宿管', exact: true }).click()
  await page.waitForURL('**/#/screen/overview')
  assert.equal(await page.locator('.building-card').count(), 1)
  await page.getByRole('button', { name: '暂停模拟推送' }).click()
  await page.getByRole('button', { name: '开启模拟推送' }).click()
  await page.locator('.alert-popup').waitFor()
  await page.screenshot({ path: 'artifacts/screen-alert-popup.png', fullPage: true })
  await page.getByRole('button', { name: '进入处置工作台 →' }).click()
  await page.waitForURL('**/#/screen/alerts?student=*')
  assert.equal(await page.locator('tbody tr').count(), 1)
  await page.locator('.screen-toolbar').getByRole('link', { name: '三维楼宇总览' }).click()
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.screenshot({ path: 'artifacts/screen-overview-1280.png', fullPage: true })
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    'No horizontal overflow',
  )
  assert.deepEqual(errors, [])
  console.log(
    'PASS: six pages, 1920x1080 layout, replay, device layers, role switching, validated handling and 1280 layout. Screenshots in artifacts/.',
  )
} finally {
  await browser?.close()
  await server.close()
}
