import assert from 'node:assert/strict'
import { createServer } from 'vite'
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
})
try {
  const {
    getScreenSnapshot: get,
    handleScreen: save,
    resetScreen,
    getReport,
  } = await server.ssrLoadModule('/src/mock/screenRepository.ts')
  const { Role, State, Result, HandleStatus } = await server.ssrLoadModule('/src/types/index.ts')
  const admin = { role: Role.Admin, name: '管理员' }
  const counselor = { role: Role.Counselor, college_id: 'C01', name: '辅导员' }
  const dorm = { role: Role.DormManager, building_id: 'D01', name: '宿管' }
  const baseline = get(admin)
  assert.equal(baseline.stats.total, 50)
  assert.equal(baseline.students.length, 0)
  assert.equal(get(counselor).students.length, 25)
  assert.equal(get(dorm).students.length, 10)
  assert.ok(get(dorm).students.every((r) => r.building_id === 'D01'))
  assert.notDeepEqual(get(admin, 0).stats.state_counts, baseline.stats.state_counts)
  assert.throws(() => get({ role: Role.Operations }))
  const red = get(dorm).students.find(
    (r) => r.state === State.C && r.handle_status !== HandleStatus.Closed,
  )
  const input = {
    student_id: red.student_id,
    result: Result.FalseAlarm,
    status: HandleStatus.Closed,
    note: '现场确认学生在寝',
    reason: '设备离线',
    new_state: State.A,
  }
  assert.throws(() => save(admin, input))
  assert.throws(() => save({ ...dorm, building_id: 'D02' }, input))
  assert.throws(() => save(dorm, { ...input, reason: '' }))
  assert.throws(() => save(dorm, { ...input, note: '' }))
  save(dorm, input)
  const changed = get(dorm).students.find((r) => r.student_id === red.student_id)
  assert.equal(changed.state, State.A)
  assert.equal(changed.result, Result.FalseAlarm)
  assert.equal(changed.audit.length, 1)
  assert.equal(changed.history.at(-1).state, State.A)
  assert.equal(get(admin).closed, baseline.closed + 1)
  assert.equal(get(admin).alert_total, baseline.alert_total)
  assert.throws(() => save(dorm, input))
  assert.equal(get(dorm, 0).students.find((r) => r.student_id === red.student_id).result, null)
  const pending = get(dorm).students.find((r) => r.state === State.D)
  assert.throws(() =>
    save(dorm, { ...input, student_id: pending.student_id, new_state: undefined }),
  )
  save(dorm, { ...input, student_id: pending.student_id, result: Result.Arrived })
  assert.equal(get(dorm).students.find((r) => r.student_id === pending.student_id).state, State.A)
  for (const [period, len] of [
    ['day', 6],
    ['week', 7],
    ['month', 30],
  ]) {
    const report = getReport(admin, period)
    assert.equal(report.length, len)
    assert.ok(report.every((p) => p.closed <= p.alerts && p.returned + p.late <= 100))
  }
  resetScreen()
  assert.equal(get(admin).closed, baseline.closed)
  console.log(
    'PASS: scoped snapshots, replay isolation, validated handling, retained closed alerts, D conversion and report periods.',
  )
} finally {
  await server.close()
}
