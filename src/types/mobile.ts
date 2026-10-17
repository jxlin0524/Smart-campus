import type { Stats, State } from './index'
import type { ScreenStudent } from './screen'
export type AppealStatus = '待辅导员核实' | '核实通过' | '未通过'
export interface Appeal {
  id: string
  student_id: string
  name: string
  college_id: string
  reason: string
  description: string
  time: string
  status: AppealStatus
  reply: string
  review_time: string | null
  reviewer: string | null
  corrected_state: State | null
}
export interface AppealInput {
  reason: string
  description: string
  acknowledged: boolean
}
export interface AppealReviewInput {
  id: string
  approved: boolean
  reply: string
  corrected_state?: State
}
export interface MobileSnapshot {
  time: string
  students: ScreenStudent[]
  stats: Stats | null
  appeals: Appeal[]
  scope: string
  closed: number
  alert_total: number
}
