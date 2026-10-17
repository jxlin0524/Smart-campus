import type { AlertLevel, HandleStatus, Result, Role, State, Zone } from './index'
export interface LedgerRow {
  id: string
  student: string
  student_id: string
  building: string
  college: string
  operator: string
  time: string
  state: State
  level: AlertLevel | null
  status: HandleStatus | null
  result: Result | null
  events: { time: string; actor: string; action: string; note: string }[]
}
export interface RuleConfig {
  late: string
  interval: number
  confidence: number
  dwell: number
  buildings: { building: string; weekday: string; weekend: string }[]
  whitelist: string[]
}
export interface Version<T> {
  id: string
  time: string
  actor: string
  reason: string
  config: T
}
export interface OperationLog {
  id: string
  time: string
  actor: string
  role: Role
  action: string
  detail: string
}
export interface MonitorAlert {
  id: string
  type: string
  device: string
  severity: string
  status: '待处理' | '重试中' | '死信队列' | '已恢复'
  retries: number
  backlog: number
  time: string
}
export interface Device {
  id: string
  name: string
  type: string
  building: string
  floor: number
  zone: Zone
  grid: string
  x: number
  y: number
  online: boolean
}
export interface SpatialConfig {
  grids: { id: string; building: string; floor: number; zone: Zone; boundary: string }[]
  weights: { ap: string; dorm: number; office: number; public: number }[]
}
export interface AdminSnapshot {
  ledger: LedgerRow[]
  rules: Version<RuleConfig>[]
  spatial: Version<SpatialConfig>[]
  devices: Device[]
  monitors: MonitorAlert[]
  reconciliation: {
    time: string
    missing: number
    wrong: number
    compensated: number
    runs: number
  }
  logs: OperationLog[]
}
export type AdminAction =
  | { kind: 'rules'; config: RuleConfig; reason: string; base: string }
  | { kind: 'spatial'; config: SpatialConfig; reason: string; base: string }
  | { kind: 'rollback-rules' | 'rollback-spatial'; id: string; reason: string }
  | { kind: 'retry' | 'replay'; id: string }
  | { kind: 'reconcile' | 'compensate' }
  | { kind: 'device'; device: Device }
  | { kind: 'export'; ids: string[] }
