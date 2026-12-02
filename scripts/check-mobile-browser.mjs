import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const server = await createServer({ server: { host: '127.0.0.1', port: 5177, strictPort: true } })
let browser
try {
  await mkdir('artifacts', { recursive: true })
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const shot = async (name) => {
    await page.waitForFunction(() => !document.querySelector('.el-message'))
    await page.screenshot({
      path: 'artifacts/mobile-' + name + '.png',
      fullPage: true,
      animations: 'disabled',
    })
  }
  const role = async (name) => {
    await page.locator('.m-rolebar .el-select').click()
    await page.getByRole('option', { name, exact: true }).click()
    await page.locator('.m-rolebar .el-select').press('Escape')
  }
  await page.goto('http://127.0.0.1:5177/#/mobile/messages')
  await page.waitForURL('**/#/mobile/statistics')
  await page.locator('.m-state-chart canvas').waitFor()
  await role('宿管')
  await page.locator('.m-student-card').first().waitFor()
  assert.ok((await page.locator('.m-student-card').first().innerText()).includes('红码'))
  assert.ok(!(await page.locator('.m-main').innerText()).includes('MOCK20260003'))
  await shot('messages')
  assert.equal(await page.locator('.m-tabbar a').count(), 3)
  await page.locator('.m-student-card').filter({ hasText: '••••0003' }).click()
  await page.locator('.m-evidence-list').waitFor()
  assert.equal(await page.locator('.evidence-timeline').getByText('来源：真实脱敏样本').count(), 2)
  assert.equal(
    await page.locator('.m-evidence-list').getByText('来源：模拟').count(),
    await page.locator('.m-evidence-list li').count(),
  )
  await shot('detail')
  await page.getByRole('button', { name: '联系学生', exact: true }).click()
  await page.getByRole('button', { name: '知道了', exact: true }).click()
  await page.getByRole('button', { name: '已联系', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: '复核与处置回填' })
  await dialog.getByRole('button', { name: '保存模拟记录' }).click()
  await dialog.getByText('请填写现场情况或处置备注').waitFor()
  await dialog.getByRole('textbox', { name: '处置备注' }).fill('电话联系本人确认去向，继续跟进。')
  await dialog.getByRole('button', { name: '保存模拟记录' }).click()
  await dialog.waitFor({ state: 'hidden' })
  await page
    .getByRole('navigation', { name: '移动端底部导航' })
    .getByRole('link', { name: '核查', exact: true })
    .click()
  await page.getByRole('button', { name: '持续待定', exact: true }).click()
  await page.locator('.m-student-card').first().waitFor()
  await shot('checks')
  await page.locator('.m-student-card').first().click()
  await page.getByRole('button', { name: '处置回填', exact: true }).click()
  await dialog.getByRole('textbox', { name: '处置备注' }).fill('已到宿舍现场核查，确认学生在寝。')
  await dialog.getByText('已闭环', { exact: true }).click()
  await dialog
    .locator('.el-select')
    .filter({ has: page.getByRole('combobox', { name: '核实后状态' }) })
    .click()
  await page.getByRole('option', { name: 'A · 已归寝', exact: true }).click()
  await dialog.getByRole('button', { name: '保存模拟记录' }).click()
  await dialog.waitFor({ state: 'hidden' })
  await page.locator('.m-detail-status').getByText('A · 已归寝').waitFor()
  await page.evaluate(() => {
    window.location.hash = '/mobile/alerts/MOCK20260011'
  })
  await page.getByText('记录不可访问', { exact: true }).waitFor()
  await role('学生本人')
  await page.waitForURL('**/#/mobile/appeal')
  await page.locator('.m-own-status').waitFor()
  assert.equal(await page.locator('.m-tabbar a').count(), 2)
  await shot('appeal')
  await page.getByRole('button', { name: '提交申诉', exact: true }).click()
  await page
    .locator('.el-select')
    .filter({ has: page.getByRole('combobox', { name: '申诉原因' }) })
    .click()
  await page.getByRole('option', { name: '确已回寝', exact: true }).click()
  await page
    .getByRole('textbox', { name: '申诉情况说明' })
    .fill('本人已经回到宿舍，手机没电，请室友协助核实。')
  await page.getByText('我已阅读知情告知，确认说明属实', { exact: true }).click()
  assert.ok(
    await page.getByRole('checkbox', { name: '我已阅读知情告知，确认说明属实' }).isChecked(),
  )
  await page.getByRole('button', { name: '提交申诉', exact: true }).click()
  await page.getByText('申诉已提交，等待核实', { exact: true }).waitFor()
  await role('学院/辅导员')
  await page
    .getByRole('navigation', { name: '移动端底部导航' })
    .getByRole('link', { name: '核查', exact: true })
    .click()
  await page.getByRole('button', { name: /申诉审核/ }).click()
  await page.getByRole('button', { name: '核实并反馈' }).click()
  const review = page.getByRole('dialog', { name: '申诉核实与反馈' })
  await review
    .getByRole('textbox', { name: '申诉审核反馈' })
    .fill('已联系室友并现场核查，确认学生已归寝。')
  await review.getByRole('button', { name: '提交反馈' }).click()
  await review.waitFor({ state: 'hidden' })
  await role('学生本人')
  await page.locator('.m-own-status').getByText('A · 已归寝').waitFor()
  await page.getByRole('button', { name: '查看申诉进度与结果' }).click()
  await page.getByRole('button', { name: '刷新结果' }).click()
  await page.locator('.m-feedback').waitFor()
  await page.locator('.m-feedback').scrollIntoViewIfNeeded()
  await shot('appeal-result')
  await role('学院/辅导员')
  await page
    .getByRole('navigation', { name: '移动端底部导航' })
    .getByRole('link', { name: '我的', exact: true })
    .click()
  await page.getByRole('link', { name: '轻量统计', exact: true }).click()
  await page.locator('.m-state-chart canvas').waitFor()
  await shot('statistics')
  await page.getByRole('button', { name: '闭环进度', exact: true }).click()
  await page.setViewportSize({ width: 320, height: 740 })
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    'No horizontal overflow at 320px',
  )
  await role('运维人员')
  await page.waitForURL('**/#/mobile/me')
  assert.equal(await page.locator('.m-tabbar a').count(), 1)
  assert.ok(!(await page.locator('.m-main').innerText()).includes('示例学生'))
  assert.deepEqual(errors, [])
  console.log(
    'PASS: 375px H5, role tabs, red priority, masking, contact placeholder, handling, D conversion, appeals/review roundtrip, charts and 320px overflow.',
  )
} finally {
  await browser?.close()
  await server.close()
}
