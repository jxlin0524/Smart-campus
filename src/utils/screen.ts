import { State } from '../types'
import type { ScreenStudent } from '../types/screen'
export const stateLabels = { A: '已归寝', B: '在楼内未归寝', C: '未归/外出或失联', D: '待定' }
export const stateColors = { A: '#32d6aa', B: '#ffc65b', C: '#ff667c', D: '#839bbd' }
export const collegeNames: Record<string, string> = { C01: '信息工程学院', C02: '管理学院' }
export const frameTimes = ['23:00', '23:10', '23:20', '23:30']
export const demoNow = '2026-10-15 23:42:00'
export const percent = (n: number | null) => (n === null ? '—' : (n * 100).toFixed(1) + '%')
export function counts(rows: { state: State }[]) {
  const c = { A: 0, B: 0, C: 0, D: 0 }
  rows.forEach((r) => c[r.state]++)
  return c
}
export const priority = (state: State) => ({ C: 0, B: 1, D: 2, A: 3 })[state]
export function sop(state: State) {
  return {
    A: {
      reason: '已归寝，静默留存',
      receivers: '仅台账可见',
      minutes: 0,
      action: '无需人工干预',
      closure: '静默记录',
    },
    B: {
      reason: '晚归线后仍有办公实验区活动，无归寝确认',
      receivers: '辅导员',
      minutes: 30,
      action: '消息/电话提醒，核实去向',
      closure: '回填结果，必要时记录',
    },
    C: {
      reason: '晚归线后未归；最近记录为离开楼栋',
      receivers: '辅导员、宿管、值班学工',
      minutes: 10,
      action: '立即联系本人/室友/家长，现场核查，必要时启动应急预案',
      closure: '全过程留痕，确认闭环',
    },
    D: {
      reason: '证据不足，暂不能确认归寝状态',
      receivers: '宿管',
      minutes: 0,
      action: '当晚滚动核查，核实后转码',
      closure: '记录核查依据与原因',
    },
  }[state]
}
export function overdue(row: Pick<ScreenStudent, 'state' | 'triggered_at' | 'handle_status'>) {
  if (row.handle_status === '已闭环' || !sop(row.state).minutes) return false
  return (
    (Date.parse(demoNow.replace(' ', 'T') + '+08:00') -
      Date.parse(row.triggered_at.replace(' ', 'T') + '+08:00')) /
      60000 >
    sop(row.state).minutes
  )
}
