import { AlertLevel, HandleStatus, Result, Role, State, type User } from '../types'
import type { ScreenStudent, ScreenSnapshot, HandleInput, ReportPoint } from '../types/screen'
import { mockStudents } from './mockStudents'
import { mockBuildings } from './mockBuildings'
import { createMockStats } from './mockStats'
import { filterByScope } from '../utils/permissions'
import { collegeNames, counts, demoNow, frameTimes } from '../utils/screen'
import type { MobileSnapshot, Appeal, AppealInput, AppealReviewInput } from '../types/mobile'
import { appealReasons } from '../utils/mobile'
import type { LedgerRow } from '../types/admin'
export function getLedger(user: User): LedgerRow[] {
  const rows = scoped(user, current)
  return rows.map((r) => {
    const admin = user.role === Role.Admin
    const events = [
      {
        time: r.triggered_at,
        actor: '模拟系统',
        action:
          r.initial_state === State.A
            ? '静默留存'
            : r.initial_state === State.D
              ? '待定核查'
              : '预警生成',
        note: '初始状态 ' + r.initial_state,
      },
      ...([State.B, State.C, State.D].includes(r.initial_state)
        ? [
            {
              time: r.triggered_at,
              actor: '模拟推送服务',
              action: '推送',
              note:
                r.initial_state === State.C
                  ? '辅导员 / 宿管 / 值班学工'
                  : r.initial_state === State.B
                    ? '辅导员'
                    : '宿管',
            },
          ]
        : []),
      ...r.audit.map((a) => ({
        ...a,
        note: admin ? '个人处置备注已隐藏；仅保留审计动作' : a.note,
      })),
    ].sort((a, b) => a.time.localeCompare(b.time))
    return {
      id: 'LED-' + r.student_id.slice(-4),
      student: admin ? '学生 ••••' : r.name,
      student_id: admin ? '审计对象 ' + r.student_id.slice(-4) : r.student_id,
      building: '东' + Number(r.building_id.slice(1)) + '舍',
      college: collegeNames[r.college_id] ?? r.college_id,
      operator: r.audit.at(-1)?.actor ?? '未分配',
      time: r.triggered_at,
      state: r.state,
      level: r.alert_level,
      status: r.handle_status,
      result: r.result,
      events,
    }
  })
}
const seed: ScreenStudent[] = mockStudents.map((r, i) => ({
  ...structuredClone(r),
  initial_state: r.state,
  counselor: r.college_id === 'C01' ? '陈老师' : '李老师',
  class_id: r.college_id + '-CLASS-' + ((Math.floor(i / 2) % 3) + 1),
  class_name: '2026级' + ((Math.floor(i / 2) % 3) + 1) + '班',
  floor: (i % 3) + 1,
  room: (i % 3) + 1 + '0' + ((i % 4) + 1),
  triggered_at: '2026-10-15 23:00:00',
  history: [
    { time: '2026-10-15 23:00:00', state: State.D, reason: '等待本时段结果汇总' },
    { time: r.judge_time, state: r.state, reason: '模拟结果快照' },
  ],
  audit:
    r.handle_status === HandleStatus.Closed
      ? [
          {
            time: '2026-10-15 23:25:00',
            actor: '演示值班人员',
            action: '已闭环 · ' + r.result,
            note: '预置处置记录',
          },
        ]
      : [],
}))
let current = structuredClone(seed)
let updatedAt = '2026-10-15 23:30:00'
let appeals: Appeal[] = []
export function resetScreen() {
  current = structuredClone(seed)
  updatedAt = '2026-10-15 23:30:00'
  appeals = []
}
function scoped(user: User, rows: ScreenStudent[]) {
  if (![Role.Admin, Role.Counselor, Role.DormManager].includes(user.role))
    throw new Error('无大屏数据权限')
  return user.role === Role.Admin ? rows : filterByScope(rows, user)
}
export function getScreenSnapshot(user: User, frame = 3): ScreenSnapshot {
  if (!Number.isInteger(frame) || frame < 0 || frame > 3) throw new Error('无效回放时点')
  const source =
    frame === 3
      ? current
      : seed.map((r, i) => {
          const state = i % 3 > frame ? State.D : r.state
          return {
            ...r,
            state,
            alert_level: state === State.D ? null : r.alert_level,
            handle_status: null,
            result: null,
            judge_time: '2026-10-15 ' + frameTimes[frame] + ':00',
            audit: [],
            evidence_chain: r.evidence_chain.filter(
              (e) => e.time <= '2026-10-15 ' + frameTimes[frame] + ':00',
            ),
            history: r.history.filter((h) => h.time <= '2026-10-15 ' + frameTimes[frame] + ':00'),
          }
        })
  const rows = scoped(user, source)
  const stats = createMockStats(rows)
  const isAlert = (r: ScreenStudent) =>
    [State.B, State.C].includes(frame === 3 ? r.initial_state : r.state)
  const alerts = rows.filter(isAlert)
  stats.false_alarm_rate = alerts.length
    ? alerts.filter((r) => r.result === Result.FalseAlarm).length / alerts.length
    : null
  return structuredClone({
    time: frame === 3 ? updatedAt : '2026-10-15 ' + frameTimes[frame] + ':00',
    students: user.role === Role.Admin ? [] : rows,
    stats,
    closed: alerts.filter((r) => r.handle_status === HandleStatus.Closed).length,
    alert_total: alerts.length,
    groups: Object.entries(user.role === Role.Admin ? collegeNames : {})
      .map(([id, name]) => {
        const rs = rows.filter((r) => r.college_id === id)
        return {
          name,
          total: rs.length,
          returned: rs.filter((r) => r.state === State.A).length,
          late: rs.filter((r) => [State.B, State.C].includes(r.state)).length,
          alerts: rs.filter((r) => [State.B, State.C].includes(r.initial_state)).length,
          closed: rs.filter(
            (r) =>
              [State.B, State.C].includes(r.initial_state) &&
              r.handle_status === HandleStatus.Closed,
          ).length,
        }
      })
      .filter((g) => g.total),
    buildings: mockBuildings
      .filter((b) => rows.some((r) => r.building_id === b.id))
      .map((b) => {
        const rs = rows.filter((r) => r.building_id === b.id)
        return {
          ...b,
          alert_total: rs.filter(isAlert).length,
          closed: rs.filter((r) => isAlert(r) && r.handle_status === HandleStatus.Closed).length,
          counts: counts(rs),
          total: rs.length,
          rooms_summary: b.floors.flatMap((f) =>
            f.rooms.map((room) => {
              const rr = rs.filter((r) => r.floor === f.number && r.room === room.name)
              return { floor: f.number, room: room.name, counts: counts(rr), total: rr.length }
            }),
          ),
        }
      }),
  })
}
export function handleScreen(user: User, input: HandleInput) {
  if (![Role.Counselor, Role.DormManager].includes(user.role))
    throw new Error('仅责任辅导员或宿管可处置')
  const row = filterByScope(current, user).find((r) => r.student_id === input.student_id)
  if (!row) throw new Error('记录不存在或超出责任范围')
  if (row.state === State.A) throw new Error('绿码静默留存，无需处置')
  if (row.handle_status === HandleStatus.Closed) throw new Error('记录已闭环，不可重复提交')
  if (
    !Object.values(Result).includes(input.result) ||
    !Object.values(HandleStatus).includes(input.status) ||
    input.status === HandleStatus.Pending
  )
    throw new Error('无效的处置结果')
  if (!input.note?.trim()) throw new Error('请填写处置备注')
  if (input.result === Result.FalseAlarm && !input.reason?.trim()) throw new Error('请选择误报原因')
  if (row.state === State.D && user.role !== Role.DormManager) throw new Error('待定状态由宿管核查')
  if (
    input.new_state &&
    (user.role !== Role.DormManager || !Object.values(State).includes(input.new_state))
  )
    throw new Error('仅宿管可核实转码')
  if (input.new_state === State.A && input.status !== HandleStatus.Closed)
    throw new Error('核实转为已归寝时，请同时选择已闭环')
  if (
    row.state === State.D &&
    input.status === HandleStatus.Closed &&
    (!input.new_state || input.new_state === State.D)
  )
    throw new Error('待定核查闭环前须确认归寝状态')
  row.result = input.result
  updatedAt = demoNow
  row.handle_status = input.status
  row.audit.push({
    time: demoNow,
    actor: user.name,
    action: input.status + ' · ' + input.result,
    note: [input.reason, input.note.trim()].filter(Boolean).join('；'),
  })
  if (input.new_state && input.new_state !== row.state) {
    row.state = input.new_state
    row.alert_level = { A: AlertLevel.Green, B: AlertLevel.Yellow, C: AlertLevel.Red, D: null }[
      row.state
    ]
    row.judge_time = demoNow
    row.history.push({
      time: demoNow,
      state: row.state,
      reason: '宿管现场核查：' + input.note.trim(),
    })
  }
  return structuredClone(row)
}
export function getReport(user: User, period: 'day' | 'week' | 'month'): ReportPoint[] {
  const rows = scoped(user, current)
  if (!['day', 'week', 'month'].includes(period)) throw new Error('无效统计周期')
  const size = period === 'day' ? 6 : period === 'week' ? 7 : 30
  const base = createMockStats(rows)
  return Array.from({ length: size }, (_, i) => {
    const returned = Math.min(
      rows.length,
      Math.max(0, Math.round(rows.length * (base.return_rate * (0.65 + (i / size) * 0.35)))),
    )
    const alerts = Math.min(
      rows.length - returned,
      Math.round(rows.length * base.late_rate * (0.8 + (i % 3) * 0.1)),
    )
    const day = new Date(Date.UTC(2026, 9, 15 - size + 1 + i))
    return {
      label:
        period === 'day'
          ? ['22:40', '22:50', '23:00', '23:10', '23:20', '23:30'][i]!
          : day.getUTCMonth() + 1 + '/' + day.getUTCDate(),
      returned: rows.length ? (returned / rows.length) * 100 : 0,
      late: rows.length ? (alerts / rows.length) * 100 : 0,
      alerts,
      closed: Math.round(alerts * (0.3 + (i / size) * 0.4)),
    }
  })
}

export function getMobileSnapshot(user: User): MobileSnapshot {
  const rows = user.role === Role.Admin ? current : filterByScope(current, user)
  if (user.role === Role.Operations)
    return {
      time: updatedAt,
      students: [],
      stats: null,
      appeals: [],
      scope: '仅运维身份信息，无学生权限',
      closed: 0,
      alert_total: 0,
    }
  const source = rows.filter((r) => [State.B, State.C].includes(r.initial_state))
  const stats = createMockStats(rows)
  stats.false_alarm_rate = source.length
    ? source.filter((r) => r.result === Result.FalseAlarm).length / source.length
    : null
  const visibleAppeals =
    user.role === Role.Student
      ? appeals.filter((a) => a.student_id === user.student_id)
      : user.role === Role.Counselor
        ? appeals.filter((a) => a.college_id === user.college_id)
        : []
  return structuredClone({
    time: updatedAt,
    students: user.role === Role.Admin ? [] : rows,
    stats,
    appeals: visibleAppeals,
    scope:
      user.role === Role.Admin
        ? '全校分级汇总'
        : user.role === Role.Counselor
          ? collegeNames[user.college_id || ''] || '未分配学院'
          : user.role === Role.DormManager
            ? '东1舍 · 本楼学生'
            : '仅本人相关记录',
    closed: source.filter((r) => r.handle_status === HandleStatus.Closed).length,
    alert_total: source.length,
  })
}
export function createAppeal(user: User, input: AppealInput): Appeal {
  if (user.role !== Role.Student) throw new Error('仅学生本人可以提交申诉')
  const student = current.find((r) => r.student_id === user.student_id)
  if (!student) throw new Error('未找到本人记录')
  if (!input.acknowledged) throw new Error('请阅读并确认知情告知')
  if (!appealReasons.includes(input.reason)) throw new Error('请选择申诉原因')
  if (
    !input.description?.trim() ||
    input.description.trim().length < 5 ||
    input.description.length > 300
  )
    throw new Error('请填写 5 至 300 字的申诉说明')
  if (appeals.some((a) => a.student_id === student.student_id && a.status === '待辅导员核实'))
    throw new Error('已有待核实申诉，请勿重复提交')
  const appeal: Appeal = {
    id: 'APPEAL-' + String(appeals.length + 1).padStart(3, '0'),
    student_id: student.student_id,
    name: student.name,
    college_id: student.college_id,
    reason: input.reason,
    description: input.description.trim(),
    time: demoNow,
    status: '待辅导员核实',
    reply: '',
    review_time: null,
    reviewer: null,
    corrected_state: null,
  }
  appeals.unshift(appeal)
  return structuredClone(appeal)
}
export function decideAppeal(user: User, input: AppealReviewInput): Appeal {
  if (user.role !== Role.Counselor) throw new Error('仅所辖辅导员可以核实申诉')
  const appeal = appeals.find((a) => a.id === input.id && a.college_id === user.college_id)
  if (!appeal) throw new Error('申诉不存在或不在责任范围内')
  if (appeal.status !== '待辅导员核实') throw new Error('申诉已反馈，请勿重复核实')
  if (!input.reply?.trim() || input.reply.trim().length < 5 || input.reply.length > 300)
    throw new Error('请填写 5 至 300 字的核实依据与反馈')
  if (typeof input.approved !== 'boolean') throw new Error('请选择核实结论')
  if (
    input.approved &&
    (!input.corrected_state || !Object.values(State).includes(input.corrected_state))
  )
    throw new Error('核实通过时请选择纠正后的状态')
  const student = current.find((r) => r.student_id === appeal.student_id)!
  appeal.status = input.approved ? '核实通过' : '未通过'
  appeal.reply = input.reply.trim()
  appeal.review_time = demoNow
  appeal.reviewer = user.name
  if (input.approved) {
    student.state = input.corrected_state!
    student.alert_level = { A: AlertLevel.Green, B: AlertLevel.Yellow, C: AlertLevel.Red, D: null }[
      student.state
    ]
    student.judge_time = demoNow
    updatedAt = demoNow
    appeal.corrected_state = student.state
    student.history.push({
      time: demoNow,
      state: student.state,
      reason: '申诉核实纠正：' + input.reply.trim(),
    })
    if (student.state === State.A) {
      student.result = Result.FalseAlarm
      student.handle_status = HandleStatus.Closed
    }
  }
  student.audit.push({
    time: demoNow,
    actor: user.name,
    action: '申诉' + appeal.status,
    note: input.reply.trim(),
  })
  return structuredClone(appeal)
}
