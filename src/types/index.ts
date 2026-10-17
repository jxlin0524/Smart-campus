export enum State {
  A = 'A',
  B = 'B',
  C = 'C',
  D = 'D',
}
export enum AlertLevel {
  Green = '绿',
  Yellow = '黄',
  Red = '红',
}
export enum HandleStatus {
  Pending = '待处理',
  Processing = '处理中',
  Closed = '已闭环',
}
export enum Result {
  Confirmed = '属实',
  FalseAlarm = '误报',
  Contacted = '已联系',
  Arrived = '已到位',
}
export enum Zone {
  Dorm = 'Dorm-Zone',
  Office = 'Office-Zone',
  Public = 'Public-Zone',
}
export enum Role {
  Admin = '学工/校管理员',
  Counselor = '学院/辅导员',
  DormManager = '宿管',
  Operations = '运维人员',
  Student = '学生本人',
}
export type EvidenceSource = '门禁' | 'Wi-Fi' | '视频' | '水电'
export interface EvidenceItem {
  time: string
  source: EvidenceSource
  location: string
  event: string
  confidence: number
}
export interface StudentStatus {
  student_id: string
  name: string
  dorm_location: string
  state: State
  alert_level: AlertLevel | null
  confidence: number
  evidence_chain: EvidenceItem[]
  judge_time: string
  period: string
  version: string
  handle_status: HandleStatus | null
  result: Result | null
}
export interface ScopedStudentStatus extends StudentStatus {
  college_id: string
  building_id: string
}
export interface User {
  id: string
  name: string
  role: Role
  college_id?: string
  building_id?: string
  student_id?: string
}
export interface Room {
  id: string
  name: string
  zone: Zone
}
export interface Floor {
  id: string
  number: number
  zones: Zone[]
  rooms: Room[]
}
export interface Building {
  id: string
  name: string
  floors: Floor[]
}
export interface Alert extends ScopedStudentStatus {
  alert_id: string
  alert_level: AlertLevel
  handle_status: HandleStatus
}
export interface Stats {
  period: string
  total: number
  state_counts: Record<State, number>
  return_rate: number
  late_rate: number
  undetermined_rate: number
  false_alarm_rate: number | null
  missed_alarm_rate: number | null
  source_contribution: Record<EvidenceSource, number>
  definitions: Record<string, string>
}
