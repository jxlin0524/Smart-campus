import { HandleStatus, Role, State, type User } from '../types'
import type { GroupStat, ScreenSnapshot } from '../types/screen'
import { filterByScope } from './permissions'
export type GroupDimension = 'college' | 'building' | 'floor' | 'room' | 'class'
export function groupOptions(role: Role): { value: GroupDimension; label: string }[] {
  switch (role) {
    case Role.Admin:
      return [
        { value: 'college', label: '按学院' },
        { value: 'building', label: '按楼栋' },
      ]
    case Role.Counselor:
      return [{ value: 'class', label: '按班级' }]
    case Role.DormManager:
      return [
        { value: 'floor', label: '按楼层' },
        { value: 'room', label: '按宿舍' },
      ]
    default:
      return []
  }
}
export function comparisonGroups(
  snapshot: ScreenSnapshot | undefined,
  user: User,
  dimension: GroupDimension,
): GroupStat[] {
  if (!snapshot || !groupOptions(user.role).some((o) => o.value === dimension)) return []
  if (user.role === Role.Admin) {
    if (dimension === 'college') return snapshot.groups
    return snapshot.buildings.map((b) => ({
      name: b.name,
      total: b.total,
      returned: b.counts.A,
      late: b.counts.B + b.counts.C,
      alerts: b.alert_total,
      closed: b.closed,
    }))
  }
  const grouped = new Map<string, GroupStat>()
  for (const row of filterByScope(snapshot.students, user)) {
    const name =
      dimension === 'floor'
        ? row.floor + '层'
        : dimension === 'room'
          ? row.floor + '层 · ' + row.room + '室'
          : row.class_name
    const key = dimension === 'class' ? row.class_id : name
    if (!key || !name) continue
    const group = grouped.get(key) ?? { name, total: 0, returned: 0, late: 0, alerts: 0, closed: 0 }
    group.total++
    if (row.state === State.A) group.returned++
    if (row.state === State.B || row.state === State.C) group.late++
    if (row.initial_state === State.B || row.initial_state === State.C) {
      group.alerts++
      if (row.handle_status === HandleStatus.Closed) group.closed++
    }
    grouped.set(key, group)
  }
  return [...grouped.values()].sort((a, b) =>
    a.name.localeCompare(b.name, 'zh-CN', { numeric: true }),
  )
}
