import { AlertLevel, type Alert } from '../types'
import { mockStudents } from './mockStudents'
// 绿码静默留存，D 待核查；仅黄红生成预警。
export const mockAlerts: Alert[] = mockStudents
  .filter(
    (row) =>
      (row.alert_level === AlertLevel.Yellow || row.alert_level === AlertLevel.Red) &&
      row.handle_status !== null,
  )
  .map((row, i) => ({
    ...row,
    alert_id: 'ALERT-' + String(i + 1).padStart(3, '0'),
    alert_level: row.alert_level!,
    handle_status: row.handle_status!,
  }))
