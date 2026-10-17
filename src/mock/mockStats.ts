import { Result, State, type EvidenceSource, type ScopedStudentStatus, type Stats } from '../types'
import { MOCK_PERIOD, mockStudents } from './mockStudents'
// 独立的虚构人工核验标签，用于演示漏报率；不是实际核验结果。
const mockActuallyAbsentIds = [3, 4, 7, 11, 15, 19, 27, 31, 35, 39, 43, 47].map(
  (n) => 'MOCK2026' + String(n).padStart(4, '0'),
)
export function createMockStats(rows: ScopedStudentStatus[]): Stats {
  const counts = { [State.A]: 0, [State.B]: 0, [State.C]: 0, [State.D]: 0 }
  const sources: Record<EvidenceSource, number> = { 门禁: 0, 'Wi-Fi': 0, 视频: 0, 水电: 0 }
  rows.forEach((row) => {
    counts[row.state]++
    row.evidence_chain.forEach((item) => sources[item.source]++)
  })
  const totalEvidence = Object.values(sources).reduce((sum, n) => sum + n, 0)
  const alerts = rows.filter((row) => row.state === State.B || row.state === State.C)
  const actuallyAbsent = rows.filter((row) => mockActuallyAbsentIds.includes(row.student_id))
  const rate = (n: number, total: number) => (total ? n / total : 0)
  return {
    period: MOCK_PERIOD,
    total: rows.length,
    state_counts: counts,
    return_rate: rate(counts.A, rows.length),
    late_rate: rate(counts.B + counts.C, rows.length),
    undetermined_rate: rate(counts.D, rows.length),
    false_alarm_rate: alerts.length
      ? rate(alerts.filter((row) => row.result === Result.FalseAlarm).length, alerts.length)
      : null,
    missed_alarm_rate: actuallyAbsent.length
      ? rate(actuallyAbsent.filter((row) => row.state !== State.C).length, actuallyAbsent.length)
      : null,
    source_contribution: Object.fromEntries(
      Object.entries(sources).map(([source, n]) => [source, rate(n, totalEvidence)]),
    ) as Record<EvidenceSource, number>,
    definitions: {
      return_rate: 'A / 全部样本',
      late_rate: '(B + C) / 全部样本（晚归线后快照）',
      undetermined_rate: 'D / 全部样本',
      false_alarm_rate: '已标注误报 / 全部黄红预警；无预警时为 null',
      missed_alarm_rate: '模拟核验中实际未归但非 C / 模拟实际未归；无分母为 null，非实测',
      source_contribution: '各来源证据条数 / 全部证据条数，不是算法权重',
    },
  }
}
export const mockStats = createMockStats(mockStudents)
