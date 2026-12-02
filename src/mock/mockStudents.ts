import { AlertLevel, HandleStatus, Result, State, type ScopedStudentStatus } from '../types'
import { mockBuildings } from './mockBuildings'
import { mockEvidenceFor } from './mockEvidence'
import { demoRoster } from './accessSampleBindings'
export const MOCK_PERIOD = '2026-10-15 23:00 — 2026-10-16 06:00'
export const mockStudents: ScopedStudentStatus[] = demoRoster.map(({ student_id, name }, i) => {
  // Preserve the original room assignments and distribute the additional students across buildings.
  const building = mockBuildings[i < 50 ? Math.floor(i / 10) : (i - 50) % mockBuildings.length]!
  const floor = building.floors[i % 3]!
  const room = floor.rooms[i % 4]!
  const state = [State.A, State.B, State.C, State.D][i % 4]!
  const hasAlert = state === State.B || state === State.C
  const handle_status = hasAlert
    ? [HandleStatus.Pending, HandleStatus.Processing, HandleStatus.Closed][Math.floor(i / 4) % 3]!
    : null
  return {
    student_id,
    name,
    college_id: i % 2 ? 'C02' : 'C01',
    building_id: building.id,
    dorm_location: building.name + '-' + floor.number + '层-' + room.name,
    state,
    alert_level:
      state === State.A
        ? AlertLevel.Green
        : state === State.B
          ? AlertLevel.Yellow
          : state === State.C
            ? AlertLevel.Red
            : null,
    confidence: state === State.D ? 0.42 : 0.94,
    evidence_chain: mockEvidenceFor(i, building.name),
    judge_time: '2026-10-15 23:30:00',
    period: MOCK_PERIOD,
    version: 'mock-v1.0',
    handle_status,
    result:
      handle_status === HandleStatus.Closed
        ? [Result.Confirmed, Result.FalseAlarm, Result.Contacted, Result.Arrived][
            Math.floor(i / 4) % 4
          ]!
        : null,
  }
})
