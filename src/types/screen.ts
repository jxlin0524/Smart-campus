import type { Building, HandleStatus, Result, ScopedStudentStatus, State, Stats } from './index'
export interface AuditEntry {
  time: string
  actor: string
  action: string
  note: string
}
export interface ScreenStudent extends ScopedStudentStatus {
  initial_state: State
  counselor: string
  class_id: string
  class_name: string
  floor: number
  room: string
  triggered_at: string
  history: { time: string; state: State; reason: string }[]
  audit: AuditEntry[]
}
export interface BuildingSummary extends Building {
  alert_total: number
  closed: number
  counts: Record<State, number>
  total: number
  rooms_summary: { floor: number; room: string; counts: Record<State, number>; total: number }[]
}
export interface GroupStat {
  name: string
  total: number
  returned: number
  late: number
  alerts: number
  closed: number
}
export interface ScreenSnapshot {
  time: string
  students: ScreenStudent[]
  buildings: BuildingSummary[]
  stats: Stats
  groups: GroupStat[]
  closed: number
  alert_total: number
}
export interface HandleInput {
  student_id: string
  result: Result
  status: HandleStatus
  note: string
  reason: string
  new_state?: State
}
export interface ReportPoint {
  label: string
  returned: number
  late: number
  alerts: number
  closed: number
}
