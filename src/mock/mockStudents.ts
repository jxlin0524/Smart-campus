import { AlertLevel, HandleStatus, Result, State, type ScopedStudentStatus } from '../types'
import { mockBuildings } from './mockBuildings'
import { mockEvidence } from './mockEvidence'
export const MOCK_PERIOD = '2026-10-15 23:00 — 2026-10-16 06:00'
export const mockStudents: ScopedStudentStatus[] = Array.from({ length: 50 }, (_, i) => {
  const building = mockBuildings[Math.floor(i / 10)]!
  const floor = building.floors[i % 3]!
  const room = floor.rooms[i % 4]!
  const state = [State.A, State.B, State.C, State.D][i % 4]!
  const student_id = 'MOCK2026' + String(i + 1).padStart(4, '0')
  const hasAlert = state === State.B || state === State.C
  const handle_status = hasAlert
    ? [HandleStatus.Pending, HandleStatus.Processing, HandleStatus.Closed][Math.floor(i / 4) % 3]!
    : null
  return {
    student_id,
    name: '示例学生' + String(i + 1).padStart(2, '0'),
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
    evidence_chain: mockEvidence[student_id]!,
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
