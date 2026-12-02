import { chromium, expect } from '@playwright/test'
import { createServer } from 'vite'
import { mkdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const server = await createServer({ server: { host: '127.0.0.1', port: 5178, strictPort: true } })
let browser
try {
  await mkdir('artifacts', { recursive: true })
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const go = async (name) => {
    await page.getByRole('menuitem', { name }).click()
  }
  const shot = async (name) => {
    await expect(page.locator('.el-message')).toHaveCount(0)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.screenshot({
      path: 'artifacts/admin-' + name + '.png',
      fullPage: true,
      animations: 'disabled',
    })
  }
  const role = async (name) => {
    await page.locator('.role-switcher .el-select').click()
    await page.getByRole('option', { name, exact: true }).click()
    await page.keyboard.press('Escape')
  }
  await page.goto('http://127.0.0.1:5178/#/admin/ledger')
  await expect(page.getByRole('heading', { name: '全流程电子台账' })).toBeVisible()
  assert.equal(await page.getByRole('menuitem').count(), 5)
  await page.getByLabel('学生筛选').fill('0003')
  await expect(page.locator('.el-table__body-wrapper tbody tr')).toHaveCount(1)
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: '导出筛选结果' }).click()
  const download = await downloadPromise
  const csv = await readFile(await download.path(), 'utf8')
  assert.ok(csv.includes('LED-0003') && !csv.includes('LED-0001') && !csv.includes('MOCK'))
  await page.getByRole('button', { name: '详情', exact: true }).click()
  await expect(page.getByRole('dialog')).toContainText('推送')
  await page.getByRole('dialog').locator('.el-dialog__headerbtn').click()
  await page.getByRole('button', { name: '重置', exact: true }).click()
  await shot('ledger')
  await go('规则配置')
  await page.getByRole('spinbutton').first().fill('20')
  await page.getByRole('button', { name: '发布新版本', exact: true }).click()
  await page.getByRole('button', { name: '确认发布', exact: true }).click()
  await expect(page.getByText('请填写 5–300 字的变更原因', { exact: true })).toBeVisible()
  await page.getByPlaceholder('变更原因（5–300 字）').fill('按试点要求调整复判间隔')
  await page.getByRole('button', { name: '确认发布', exact: true }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.locator('.a-version')).toHaveText('RULE-002')
  await page.getByRole('button', { name: '对比 / 回滚', exact: true }).click()
  await page.getByPlaceholder('回滚原因（5–300 字）').fill('恢复初始试点配置参数')
  await page.getByRole('button', { name: '确认回滚' }).click()
  await expect(page.locator('.a-version')).toHaveText('RULE-003')
  await shot('rules')
  await go('数据质量与运维监控')
  const first = page.locator('.el-table__body-wrapper tbody tr').first()
  for (let i = 0; i < 3; i++) await first.getByRole('button', { name: '模拟重试周期' }).click()
  await expect(first).toContainText('死信队列')
  await first.getByRole('button', { name: '重放死信' }).click()
  await expect(first).toContainText('已恢复')
  await page.getByRole('button', { name: '补偿漏数 / 错数' }).click()
  await expect(page.getByRole('button', { name: '补偿漏数 / 错数' })).toBeDisabled()
  assert.ok((await page.locator('canvas').count()) > 0)
  await shot('operations')
  await go('空间标定与设备台账')
  await page.getByRole('button', { name: '维护', exact: true }).first().click()
  await page
    .getByRole('dialog')
    .locator('.el-input__inner')
    .first()
    .fill('东1舍 首层 摄像头（已核查）')
  await page.getByRole('button', { name: '保存维护记录' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.getByRole('tab', { name: 'AP–区域权重表' }).click()
  await page.getByRole('button', { name: '发布空间版本' }).click()
  await page.getByPlaceholder('变更原因（5–300 字）').fill('复核本轮区域权重配置')
  await page.getByRole('button', { name: '确认发布', exact: true }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByText('SPACE-002', { exact: true }).first()).toBeVisible()
  await shot('devices')
  await go('权限与角色管理')
  await expect(page.locator('.el-table__body-wrapper').first()).toContainText('不可跨学院查看')
  await expect(page.locator('.a-content')).toContainText('发布规则')
  await expect(page.locator('.a-content')).toContainText('导出台账')
  await shot('roles')
  await role('学院/辅导员')
  await expect(page).toHaveURL(/admin\/ledger/)
  assert.equal(await page.getByRole('menuitem').count(), 1)
  assert.equal(await page.getByRole('button', { name: '导出筛选结果' }).count(), 0)
  await expect(page.locator('.el-table__body-wrapper')).not.toContainText('管理学院')
  await role('宿管')
  await expect(page.locator('.el-table__body-wrapper')).not.toContainText('东2舍')
  await role('运维人员')
  await expect(page).toHaveURL(/admin\/operations/)
  for (const title of ['当前中断 / 离线告警', '数据源健康状态', '设备点位记录'])
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
  assert.equal(await page.getByRole('menuitem').count(), 2)
  await go('空间标定与设备台账')
  assert.equal(await page.getByRole('button', { name: '发布空间版本' }).count(), 0)
  await page.setViewportSize({ width: 1280, height: 800 })
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await role('学生本人')
  await expect(page).toHaveURL(/mobile\/appeal/)
  assert.deepEqual(errors, [])
  console.log(
    'PASS admin five pages, export, publish/rollback, operations, devices, role menus, 1280px layout; screenshots artifacts/admin-*.png',
  )
} finally {
  await browser?.close()
  await server.close()
}
