import assert from 'node:assert/strict'
import { createServer } from 'vite'
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
})
try {
  const { Role } = await server.ssrLoadModule('/src/types/index.ts')
  const { getScreenSnapshot, getMobileSnapshot, getLedger } = await server.ssrLoadModule(
    '/src/mock/screenRepository.ts',
  )
  const { getAdmin, actAdmin } = await server.ssrLoadModule('/src/mock/adminRepository.ts')
  const { filterByScope } = await server.ssrLoadModule('/src/utils/permissions.ts')
  const { maskedName, maskedPhone, maskedId } = await server.ssrLoadModule('/src/utils/privacy.ts')
  assert.equal(maskedName('张三'), '张*')
  assert.equal(maskedName('张三丰'), '张**')
  assert.equal(maskedPhone('13800121234'), '138****1234')
  assert.ok(!maskedId('MOCK20260003').includes('2026'))
  for (const role of [Role.Counselor, Role.DormManager, Role.Student])
    assert.deepEqual(filterByScope([{}], { role }), [])
  const admin = { role: Role.Admin },
    ops = { role: Role.Operations },
    counselor = { role: Role.Counselor, college_id: 'C01' },
    dorm = { role: Role.DormManager, building_id: 'D01' },
    student = { role: Role.Student, student_id: 'MOCK20260003' }
  assert.deepEqual(getScreenSnapshot(admin).students, [])
  assert.deepEqual(getMobileSnapshot(admin).students, [])
  assert.deepEqual(getMobileSnapshot(ops).students, [])
  assert.deepEqual(getAdmin(ops).ledger, [])
  assert.throws(() => getScreenSnapshot(ops))
  assert.throws(() => getLedger(ops))
  assert.throws(() => getAdmin(student))
  assert.ok(getScreenSnapshot(counselor).students.every((s) => s.college_id === 'C01'))
  assert.ok(getMobileSnapshot(counselor).students.every((s) => s.college_id === 'C01'))
  assert.ok(getScreenSnapshot(dorm).students.every((s) => s.building_id === 'D01'))
  assert.ok(getMobileSnapshot(dorm).students.every((s) => s.building_id === 'D01'))
  assert.equal(getMobileSnapshot(student).students.length, 1)
  assert.equal(getMobileSnapshot(student).students[0].student_id, student.student_id)
  for (const user of [counselor, dorm, student, ops])
    assert.throws(() => actAdmin(user, { kind: 'export', ids: ['LED-0001'] }))
  assert.ok(!JSON.stringify(getAdmin(admin).ledger).includes('示例学生'))
  const { createPinia, setActivePinia } = await server.ssrLoadModule(
    '/node_modules/pinia/dist/pinia.mjs',
  )
  setActivePinia(createPinia())
  const { useUserStore } = await server.ssrLoadModule('/src/store/user.ts')
  const { useScreenStore } = await server.ssrLoadModule('/src/store/screen.ts')
  const { useMobileStore } = await server.ssrLoadModule('/src/store/mobile.ts')
  const { useAdminStore } = await server.ssrLoadModule('/src/store/admin.ts')
  const user = useUserStore(),
    screen = useScreenStore(),
    mobile = useMobileStore(),
    backoffice = useAdminStore()
  user.switchRole(Role.Counselor)
  await screen.load()
  await mobile.load()
  await backoffice.load()
  assert.ok(
    screen.snapshot.students.length &&
      mobile.snapshot.students.length &&
      backoffice.data.ledger.length,
  )
  const oldSignal = user.requestSignal()
  user.switchRole(Role.Operations)
  assert.ok(oldSignal.aborted && !user.requestSignal().aborted)
  assert.equal(screen.snapshot, undefined)
  assert.equal(mobile.snapshot, undefined)
  assert.equal(backoffice.data, undefined)
  assert.throws(() => user.switchRole('自定义管理员'))
  console.log(
    'PASS five-role boundaries, no-scope deny, masked identities, export denial, all-store identity cache clearing',
  )
} finally {
  await server.close()
}
