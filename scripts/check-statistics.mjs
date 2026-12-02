import assert from 'node:assert/strict'
import { createServer } from 'vite'
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
})
try {
  const { Role } = await server.ssrLoadModule('/src/types/index.ts')
  const { groupOptions, comparisonGroups: groups } = await server.ssrLoadModule(
    '/src/utils/statistics.ts',
  )
  const { getScreenSnapshot: get } = await server.ssrLoadModule('/src/mock/screenRepository.ts')
  const admin = { role: Role.Admin },
    dorm = { role: Role.DormManager, building_id: 'D01' },
    counselor = { role: Role.Counselor, college_id: 'C01' }
  const sum = (rows) => rows.reduce((n, r) => n + r.total, 0)
  assert.deepEqual(
    groupOptions(dorm.role).map((o) => o.value),
    ['floor', 'room'],
  )
  assert.deepEqual(
    groupOptions(counselor.role).map((o) => o.value),
    ['class'],
  )
  const snapshot = get(dorm)
  assert.deepEqual(snapshot.groups, [])
  const floors = groups(snapshot, dorm, 'floor')
  assert.deepEqual(
    floors.map((g) => g.name),
    ['1层', '2层', '3层'],
  )
  assert.deepEqual(
    floors.map((g) => g.total),
    [5, 4, 4],
  )
  assert.deepEqual(
    floors.map((g) => g.returned),
    [2, 1, 1],
  )
  assert.equal(sum(groups(snapshot, dorm, 'room')), 13)
  assert.deepEqual(groups(snapshot, dorm, 'college'), [])
  assert.deepEqual(groups(snapshot, dorm, 'building'), [])
  const staff = get(counselor)
  assert.deepEqual(staff.groups, [])
  assert.equal(groups(staff, counselor, 'class').length, 3)
  assert.equal(sum(groups(staff, counselor, 'class')), 31)
  assert.deepEqual(groups(staff, counselor, 'college'), [])
  // Even a snapshot accidentally containing all students must remain locally scoped.
  const all = {
    ...snapshot,
    students: [...get(counselor).students, ...get({ ...counselor, college_id: 'C02' }).students],
  }
  assert.equal(sum(groups(all, dorm, 'floor')), 13)
  assert.equal(sum(groups(all, counselor, 'class')), 31)
  assert.deepEqual(groups(all, { role: Role.DormManager }, 'floor'), [])
  assert.equal(sum(groups(get(admin), admin, 'college')), 62)
  assert.equal(groups(get(admin), admin, 'building').length, 5)
  for (const role of [Role.Student, Role.Operations])
    assert.deepEqual(groups(all, { role }, 'floor'), [])
  console.log(
    'PASS statistics role dimensions, same-building floor/room totals and rates, scoped classes, admin groups and contaminated-snapshot filtering',
  )
} finally {
  await server.close()
}
