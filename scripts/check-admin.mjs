import assert from 'node:assert/strict'
import { createServer } from 'vite'
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
})
try {
  const { getAdmin: get, actAdmin: act } = await server.ssrLoadModule(
    '/src/mock/adminRepository.ts',
  )
  const { handleScreen } = await server.ssrLoadModule('/src/mock/screenRepository.ts')
  const { Role, Result, HandleStatus, Zone } = await server.ssrLoadModule('/src/types/index.ts')
  const admin = { role: Role.Admin, name: '管理员' },
    ops = { role: Role.Operations, name: '运维' },
    counselor = { role: Role.Counselor, name: '辅导员', college_id: 'C01' },
    dorm = { role: Role.DormManager, name: '宿管', building_id: 'D01' }
  assert.equal(get(admin).ledger.length, 62)
  assert.ok(
    get(admin).ledger.every((r) => !r.student_id.includes('MOCK') && !r.student.includes('示例')),
  )
  assert.equal(get(counselor).ledger.length, 31)
  assert.ok(get(counselor).ledger.every((r) => r.college === '信息工程学院'))
  assert.equal(get(dorm).ledger.length, 13)
  assert.deepEqual(get(ops).ledger, [])
  assert.deepEqual(get(ops).rules, [])
  assert.throws(() => get({ role: Role.Student }))
  assert.throws(() => act(counselor, { kind: 'export', ids: ['LED-0001'] }))
  assert.throws(() => act(dorm, { kind: 'compensate' }))
  const start = get(admin)
  const config = structuredClone(start.rules[0].config)
  config.interval = 20
  assert.throws(() => act(ops, { kind: 'rules', config, reason: '测试规则版本', base: 'RULE-001' }))
  assert.throws(() =>
    act(admin, {
      kind: 'rules',
      config: { ...config, confidence: 2 },
      reason: '测试规则版本',
      base: 'RULE-001',
    }),
  )
  act(admin, { kind: 'rules', config, reason: '调整复判时间间隔', base: 'RULE-001' })
  assert.equal(get(admin).rules[0].config.interval, 20)
  assert.throws(() =>
    act(admin, { kind: 'rules', config, reason: '过期版本应当拒绝', base: 'RULE-001' }),
  )
  act(admin, { kind: 'rollback-rules', id: 'RULE-001', reason: '恢复初始试点配置' })
  assert.equal(get(admin).rules.length, 3)
  assert.equal(get(admin).rules[0].config.interval, 15)
  const space = structuredClone(start.spatial[0].config)
  space.weights[0].dorm = 0.9
  assert.throws(() =>
    act(admin, { kind: 'spatial', config: space, base: 'SPACE-001', reason: '非法权重校验测试' }),
  )
  space.weights[0].dorm = 0.2
  space.grids[0].zone = Zone.Public
  act(admin, { kind: 'spatial', config: space, base: 'SPACE-001', reason: '调整首层网格区域' })
  assert.equal(get(ops).devices[0].zone, Zone.Public)
  act(admin, { kind: 'rollback-spatial', id: 'SPACE-001', reason: '恢复原始区域归属' })
  assert.equal(get(ops).devices[0].zone, Zone.Dorm)
  for (let i = 0; i < 3; i++) act(ops, { kind: 'retry', id: 'OPS-001' })
  assert.equal(get(ops).monitors[0].status, '死信队列')
  assert.throws(() => act(ops, { kind: 'retry', id: 'OPS-001' }))
  act(ops, { kind: 'replay', id: 'OPS-001' })
  assert.equal(get(ops).monitors[0].status, '已恢复')
  act(ops, { kind: 'compensate' })
  act(ops, { kind: 'reconcile' })
  assert.equal(get(ops).reconciliation.missing, 0)
  assert.equal(get(ops).reconciliation.compensated, 15)
  assert.throws(() => act(ops, { kind: 'compensate' }))
  handleScreen(counselor, {
    student_id: 'MOCK20260003',
    result: Result.Contacted,
    status: HandleStatus.Processing,
    note: '台账联动测试备注',
    reason: '',
  })
  assert.ok(
    get(counselor)
      .ledger.find((r) => r.student_id === 'MOCK20260003')
      .events.some((e) => e.note.includes('台账联动')),
  )
  assert.ok(!JSON.stringify(get(admin).ledger).includes('台账联动测试备注'))
  act(admin, { kind: 'export', ids: ['LED-0001'] })
  assert.equal(get(admin).logs[0].action, '导出台账')
  const copy = get(admin)
  copy.rules[0].config.interval = 59
  assert.equal(get(admin).rules[0].config.interval, 15)
  console.log(
    'PASS admin scopes, masked ledger, cross-end audit, export, version rollback, validation, retry/dead-letter, compensation',
  )
} finally {
  await server.close()
}
