import assert from 'node:assert/strict'
import { createServer } from 'vite'
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
})
try {
  const { mockStudents } = await server.ssrLoadModule('/src/mock/mockStudents.ts')
  const { mockBuildings } = await server.ssrLoadModule('/src/mock/mockBuildings.ts')
  const { mockAlerts } = await server.ssrLoadModule('/src/mock/mockAlerts.ts')
  const { mockStats } = await server.ssrLoadModule('/src/mock/mockStats.ts')
  const { mockAdapter } = await server.ssrLoadModule('/src/mock/adapter.ts')
  const { Role, State, AlertLevel, HandleStatus, Result, Zone } =
    await server.ssrLoadModule('/src/types/index.ts')
  const { filterByScope } = await server.ssrLoadModule('/src/utils/permissions.ts')
  const { pageGroups, roleHome } = await server.ssrLoadModule('/src/router/pages.ts')
  assert.equal(mockStudents.length, 62)
  assert.equal(new Set(mockStudents.map((r) => r.student_id)).size, 62)
  const { accessTimeline, accessSampleSummary } = await server.ssrLoadModule(
    '/src/mock/accessEvents.ts',
  )
  const { default: events } = await server.ssrLoadModule(
    '/src/mock/fixtures/real-access-events.json',
  )
  const timelines = mockStudents.map((row) => accessTimeline(row.student_id))
  assert.deepEqual(accessSampleSummary, { records: 100, people: 62, start: '22:54', end: '23:59' })
  assert.equal(new Set(timelines.map((line) => line.personAlias)).size, 62)
  for (const { items, personAlias } of timelines) {
    assert.ok(items.length > 0)
    assert.deepEqual(
      items.map(({ timestamp, location }) => ({ timestamp, location })),
      events
        .filter((row) => row.person_alias === personAlias)
        .map(({ timestamp, location }) => ({ timestamp, location })),
    )
  }
  assert.equal(
    timelines.reduce((total, line) => total + line.items.length, 0),
    100,
  )
  assert.equal(pageGroups.flatMap((g) => g.pages).length, 19)
  assert.deepEqual(new Set(mockStudents.map((r) => r.state)), new Set(Object.values(State)))
  assert.deepEqual(
    new Set(mockStudents.map((r) => r.alert_level).filter(Boolean)),
    new Set(Object.values(AlertLevel)),
  )
  assert.deepEqual(
    new Set(mockStudents.flatMap((r) => r.evidence_chain.map((e) => e.source))),
    new Set(['门禁', 'Wi-Fi', '视频', '水电']),
  )
  for (const row of mockStudents) {
    assert.ok(row.confidence >= 0 && row.confidence <= 1)
    assert.ok(row.handle_status === null || Object.values(HandleStatus).includes(row.handle_status))
    assert.ok(row.result === null || Object.values(Result).includes(row.result))
    assert.equal(row.alert_level, { A: '绿', B: '黄', C: '红', D: null }[row.state])
    assert.ok(mockBuildings.some((b) => b.id === row.building_id))
    row.evidence_chain.forEach((e) => assert.ok(e.confidence >= 0 && e.confidence <= 1))
  }
  assert.deepEqual(
    new Set(mockBuildings.flatMap((b) => b.floors.flatMap((f) => f.zones))),
    new Set(Object.values(Zone)),
  )
  assert.ok(mockAlerts.every((a) => [State.B, State.C].includes(a.state) && a.handle_status))
  assert.equal(mockStats.total, 62)
  assert.equal(mockStats.return_rate + mockStats.late_rate + mockStats.undetermined_rate, 1)
  assert.ok(
    Math.abs(Object.values(mockStats.source_contribution).reduce((s, n) => s + n, 0) - 1) < 1e-10,
  )
  const get = async (url, user, student_id) =>
    (await mockAdapter({ method: 'get', url, params: { user, student_id }, headers: {} })).data
  for (const role of Object.values(Role)) {
    const user = {
      id: 'test',
      name: 'test',
      role,
      college_id: 'C01',
      building_id: 'D01',
      student_id: 'MOCK20260003',
    }
    const rows = filterByScope(mockStudents, user)
    const home = roleHome(role)
    assert.ok(
      pageGroups.some((g) =>
        g.pages.some((p) => g.path + '/' + p.path === home && p.roles.includes(role)),
      ),
    )
    if ([Role.Admin, Role.Operations].includes(role)) {
      assert.deepEqual(rows, [])
      await assert.rejects(get('/status', user), (e) => e.response.status === 403)
    } else {
      const returned = await get('/status', user)
      assert.equal(
        returned.length,
        role === Role.Counselor ? 31 : role === Role.DormManager ? 13 : 1,
      )
      assert.deepEqual(returned, rows)
      const outside = mockStudents.find((r) => !rows.some((x) => x.student_id === r.student_id))
      await assert.rejects(
        get('/evidence', user, outside.student_id),
        (e) => e.response.status === 404,
      )
      const copy = await get('/status', user)
      copy[0].name = 'changed'
      assert.notEqual((await get('/status', user))[0].name, 'changed')
    }
    if (role === Role.Operations)
      await assert.rejects(get('/stats', user), (e) => e.response.status === 403)
    else assert.equal((await get('/stats', user)).total, role === Role.Admin ? 62 : rows.length)
    if ([Role.Counselor, Role.DormManager].includes(role))
      assert.deepEqual(await get('/alerts', user), filterByScope(mockAlerts, user))
    else await assert.rejects(get('/alerts', user), (e) => e.response.status === 403)
  }
  await assert.rejects(get('/status', undefined), (e) => e.response.status === 401)
  await assert.rejects(get('/unknown', { role: Role.Admin }), (e) => e.response.status === 404)
  console.log(
    'PASS: 62 students, enum coverage, 19 routes, role scopes, evidence isolation and consistent mock APIs.',
  )
} finally {
  await server.close()
}
