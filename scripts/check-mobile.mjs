import assert from 'node:assert/strict'
import { createServer } from 'vite'
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
})
try {
  const {
    getMobileSnapshot: get,
    createAppeal,
    decideAppeal,
    handleScreen,
    getScreenSnapshot,
    resetScreen,
  } = await server.ssrLoadModule('/src/mock/screenRepository.ts')
  const { Role, State, Result, HandleStatus } = await server.ssrLoadModule('/src/types/index.ts')
  const student = { role: Role.Student, student_id: 'MOCK20260003', name: '学生' }
  const counselor = { role: Role.Counselor, college_id: 'C01', name: '辅导员' }
  const otherCounselor = { ...counselor, college_id: 'C02' }
  const dorm = { role: Role.DormManager, building_id: 'D01', name: '宿管' }
  const admin = { role: Role.Admin, name: '管理员' }
  resetScreen()
  assert.equal(get(student).students.length, 1)
  assert.equal(get(student).students[0].student_id, student.student_id)
  assert.equal(get(counselor).students.length, 31)
  assert.ok(get(counselor).students.every((s) => s.college_id === 'C01'))
  assert.equal(get(dorm).students.length, 13)
  assert.ok(get(dorm).students.every((s) => s.building_id === 'D01'))
  assert.deepEqual(get(admin).students, [])
  assert.equal(get(admin).stats.total, 62)
  assert.deepEqual(get({ role: Role.Operations }).students, [])
  assert.equal(get({ role: Role.Operations }).stats, null)
  const input = {
    reason: '确已回寝',
    description: '本人已回宿舍，请联系室友核实。',
    acknowledged: true,
  }
  assert.throws(() => createAppeal(counselor, input))
  assert.throws(() => createAppeal(student, { ...input, acknowledged: false }))
  assert.throws(() => createAppeal(student, { ...input, description: '' }))
  const appeal = createAppeal(student, input)
  assert.throws(() => createAppeal(student, input))
  assert.equal(get(counselor).appeals.length, 1)
  assert.equal(get(otherCounselor).appeals.length, 0)
  assert.equal(get(dorm).appeals.length, 0)
  assert.equal(get({ ...student, student_id: 'MOCK20260004' }).appeals.length, 0)
  const review = {
    id: appeal.id,
    approved: true,
    reply: '已联系室友并现场核查，确认本人已归寝。',
    corrected_state: State.A,
  }
  assert.throws(() => decideAppeal(student, review))
  assert.throws(() => decideAppeal(otherCounselor, review))
  assert.throws(() => decideAppeal(counselor, { ...review, reply: '' }))
  assert.throws(() => decideAppeal(counselor, { ...review, corrected_state: undefined }))
  decideAppeal(counselor, review)
  assert.equal(get(student).appeals[0].status, '核实通过')
  assert.equal(get(student).students[0].state, State.A)
  assert.equal(
    getScreenSnapshot(dorm).students.find((s) => s.student_id === student.student_id).state,
    State.A,
  )
  assert.equal(get(student).students[0].handle_status, HandleStatus.Closed)
  assert.throws(() => decideAppeal(counselor, review))
  const pending = get(dorm).students.find((s) => s.state === State.D)
  handleScreen(dorm, {
    student_id: pending.student_id,
    result: Result.Arrived,
    status: HandleStatus.Closed,
    note: '现场确认已归寝',
    reason: '',
    new_state: State.A,
  })
  assert.equal(get(dorm).students.find((s) => s.student_id === pending.student_id).state, State.A)
  resetScreen()
  const declined = createAppeal(student, input)
  decideAppeal(counselor, {
    id: declined.id,
    approved: false,
    reply: '暂缺现场核验依据，请进一步说明具体时间。',
  })
  assert.equal(get(student).appeals[0].status, '未通过')
  assert.equal(get(student).students[0].state, State.C)
  console.log(
    'PASS: mobile role isolation, student-only appeals, duplicate protection, counselor review, rejection and cross-terminal correction.',
  )
} finally {
  await server.close()
}
