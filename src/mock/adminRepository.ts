import { Role, Zone, type User } from '../types'
import type {
  AdminAction,
  AdminSnapshot,
  Device,
  OperationLog,
  RuleConfig,
  SpatialConfig,
  Version,
  MonitorAlert,
} from '../types/admin'
import { getLedger } from './screenRepository'
import { whitelistOptions } from '../utils/admin'
const buildingNames = ['东1舍', '东2舍', '东3舍', '东4舍', '东5舍']
const initialRules: RuleConfig = {
  late: '23:00',
  interval: 15,
  confidence: 0.8,
  dwell: 10,
  buildings: buildingNames.map((building) => ({ building, weekday: '23:00', weekend: '23:30' })),
  whitelist: [...whitelistOptions],
}
const devices: Device[] = buildingNames.flatMap((building, b) =>
  [1, 2, 3].flatMap((floor) =>
    ['摄像头', '门禁点', 'Wi-Fi AP'].map((type, i) => ({
      id: 'DEV-' + (b + 1) + floor + i,
      name: building + ' ' + floor + 'F ' + type,
      type,
      building,
      floor,
      zone: [Zone.Dorm, Zone.Public, Zone.Office][i]!,
      grid: 'G-' + (b + 1) + floor + i,
      x: 10 + i * 12,
      y: 5 + floor * 4,
      online: !(b === 0 && floor === 1 && i === 0),
    })),
  ),
)
const initialSpatial: SpatialConfig = {
  grids: devices.map((d) => ({
    id: d.grid,
    building: d.building,
    floor: d.floor,
    zone: d.zone,
    boundary: `${d.x},${d.y};${d.x + 8},${d.y + 8}`,
  })),
  weights: devices
    .filter((d) => d.type === 'Wi-Fi AP')
    .map((d) => ({ ap: d.id, dorm: 0.2, office: 0.7, public: 0.1 })),
}
const rules: Version<RuleConfig>[] = [
  {
    id: 'RULE-001',
    time: '2026-10-15 18:00:00',
    actor: '演示管理员',
    reason: '初始试点配置',
    config: structuredClone(initialRules),
  },
]
const spatial: Version<SpatialConfig>[] = [
  {
    id: 'SPACE-001',
    time: '2026-10-15 18:00:00',
    actor: '演示管理员',
    reason: '初始空间标定',
    config: structuredClone(initialSpatial),
  },
]
const monitors: MonitorAlert[] = [
  '接口中断',
  '数据延迟',
  '消费积压',
  '回写失败',
  '边缘盒子离线',
].map((type, i) => ({
  id: 'OPS-00' + (i + 1),
  type,
  device: ['门禁接入服务', 'Wi-Fi 接入服务', '事件消费组', '结果回写服务', '东1舍边缘盒子'][i]!,
  severity: i === 0 || i === 4 ? '严重' : '警告',
  status: i === 3 ? '死信队列' : '待处理',
  retries: i === 3 ? 3 : 0,
  backlog: [36, 12, 156, 8, 0][i]!,
  time: '2026-10-15 23:30:00',
}))
const reconciliation = {
  time: '2026-10-15 23:30:00',
  missing: 12,
  wrong: 3,
  compensated: 0,
  runs: 1,
}
const logs: OperationLog[] = [
  {
    id: 'LOG-001',
    time: '2026-10-15 18:00:00',
    actor: '演示管理员',
    role: Role.Admin,
    action: '初始化',
    detail: '规则 RULE-001 / 空间 SPACE-001',
  },
]
function allow(user: User, roles: Role[]) {
  if (!roles.includes(user.role)) throw new Error('当前角色无此操作权限')
}
function audit(user: User, action: string, detail: string) {
  logs.unshift({
    id: 'LOG-' + String(logs.length + 1).padStart(3, '0'),
    time: new Date().toLocaleString('sv-SE'),
    actor: user.name,
    role: user.role,
    action,
    detail,
  })
}
export function getAdmin(user: User): AdminSnapshot {
  allow(user, [Role.Admin, Role.Counselor, Role.DormManager, Role.Operations])
  const admin = user.role === Role.Admin,
    ops = admin || user.role === Role.Operations
  return structuredClone({
    ledger: user.role === Role.Operations ? [] : getLedger(user),
    rules: admin ? rules : [],
    spatial: ops ? spatial : [],
    devices: ops ? devices : [],
    monitors: ops ? monitors : [],
    reconciliation: ops
      ? reconciliation
      : { time: '', missing: 0, wrong: 0, compensated: 0, runs: 0 },
    logs: admin ? logs : [],
  })
}
function reason(value: string) {
  if (typeof value !== 'string' || value.trim().length < 5 || value.length > 300)
    throw new Error('请填写 5–300 字的变更原因')
}
function validateRules(c: RuleConfig) {
  const time = (v: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v)
  if (
    !time(c.late) ||
    !Number.isInteger(c.interval) ||
    c.interval < 1 ||
    c.interval > 60 ||
    !Number.isFinite(c.confidence) ||
    c.confidence < 0 ||
    c.confidence > 1 ||
    !Number.isInteger(c.dwell) ||
    c.dwell < 1 ||
    c.dwell > 120
  )
    throw new Error('规则参数不合法')
  if (
    c.buildings.length !== 5 ||
    new Set(c.buildings.map((b) => b.building)).size !== 5 ||
    c.buildings.some(
      (b) => !buildingNames.includes(b.building) || !time(b.weekday) || !time(b.weekend),
    )
  )
    throw new Error('楼栋晚归线不合法')
  if (
    c.whitelist.some((w) => !whitelistOptions.includes(w)) ||
    new Set(c.whitelist).size !== c.whitelist.length
  )
    throw new Error('白名单规则不合法')
}
function validateSpatial(c: SpatialConfig) {
  if (
    c.grids.length !== initialSpatial.grids.length ||
    new Set(c.grids.map((g) => g.id)).size !== c.grids.length
  )
    throw new Error('网格配置不完整')
  for (const g of c.grids) {
    const original = initialSpatial.grids.find((v) => v.id === g.id)
    const coords = g.boundary.split(/[;,]/).map(Number)
    if (
      !original ||
      g.building !== original.building ||
      g.floor !== original.floor ||
      !Object.values(Zone).includes(g.zone) ||
      !/^\d+(\.\d+)?,\d+(\.\d+)?;\d+(\.\d+)?,\d+(\.\d+)?$/.test(g.boundary) ||
      coords.some((v) => !Number.isFinite(v) || v < 0 || v > 1000) ||
      coords[0]! >= coords[2]! ||
      coords[1]! >= coords[3]!
    )
      throw new Error('围栏格式为 x1,y1;x2,y2，且右下坐标须大于左上坐标')
  }
  if (
    c.weights.length !== initialSpatial.weights.length ||
    new Set(c.weights.map((w) => w.ap)).size !== c.weights.length
  )
    throw new Error('AP 权重配置不完整')
  if (
    c.weights.some(
      (w) =>
        !initialSpatial.weights.some((a) => a.ap === w.ap) ||
        [w.dorm, w.office, w.public].some((n) => !Number.isFinite(n) || n < 0 || n > 1) ||
        Math.abs(w.dorm + w.office + w.public - 1) > 0.0001,
    )
  )
    throw new Error('各 AP 区域权重须在 0–1 之间，合计为 1')
}
export function actAdmin(user: User, input: AdminAction) {
  const ops = [Role.Admin, Role.Operations]
  switch (input.kind) {
    case 'rules':
      allow(user, [Role.Admin])
      reason(input.reason)
      validateRules(input.config)
      if (input.base !== rules[0]!.id) throw new Error('版本已变化，请刷新后重试')
      rules.unshift({
        id: 'RULE-' + String(rules.length + 1).padStart(3, '0'),
        time: new Date().toLocaleString('sv-SE'),
        actor: user.name,
        reason: input.reason,
        config: structuredClone(input.config),
      })
      audit(user, '发布规则', rules[0]!.id + ' · ' + input.reason)
      break
    case 'spatial':
      allow(user, [Role.Admin])
      reason(input.reason)
      validateSpatial(input.config)
      if (input.base !== spatial[0]!.id) throw new Error('版本已变化，请刷新后重试')
      spatial.unshift({
        id: 'SPACE-' + String(spatial.length + 1).padStart(3, '0'),
        time: new Date().toLocaleString('sv-SE'),
        actor: user.name,
        reason: input.reason,
        config: structuredClone(input.config),
      })
      devices.forEach((d) => {
        d.zone = input.config.grids.find((g) => g.id === d.grid)!.zone
      })
      audit(user, '发布空间配置', spatial[0]!.id + ' · ' + input.reason)
      break
    case 'rollback-rules': {
      allow(user, [Role.Admin])
      reason(input.reason)
      const target = rules.find((v) => v.id === input.id)
      if (!target || target.id === rules[0]!.id) throw new Error('请选择历史版本')
      return actAdmin(user, {
        kind: 'rules',
        config: target.config,
        base: rules[0]!.id,
        reason: '回滚至 ' + target.id + '：' + input.reason,
      })
    }
    case 'rollback-spatial': {
      allow(user, [Role.Admin])
      reason(input.reason)
      const target = spatial.find((v) => v.id === input.id)
      if (!target || target.id === spatial[0]!.id) throw new Error('请选择历史版本')
      return actAdmin(user, {
        kind: 'spatial',
        config: target.config,
        base: spatial[0]!.id,
        reason: '回滚至 ' + target.id + '：' + input.reason,
      })
    }
    case 'retry':
    case 'replay': {
      allow(user, ops)
      const row = monitors.find((r) => r.id === input.id)
      if (!row || row.status === '已恢复') throw new Error('告警不存在或已恢复')
      if (input.kind === 'replay' && row.status !== '死信队列') throw new Error('仅死信消息可重放')
      if (input.kind === 'retry' && row.status === '死信队列') throw new Error('请使用死信重放')
      row.retries++
      if (input.kind === 'replay' || row.type !== '接口中断') {
        row.status = '已恢复'
        row.backlog = 0
      } else row.status = row.retries >= 3 ? '死信队列' : '重试中'
      audit(
        user,
        input.kind === 'replay' ? '死信重放' : '执行自动重试周期',
        row.id + ' → ' + row.status,
      )
      break
    }
    case 'reconcile':
      allow(user, ops)
      reconciliation.time = new Date().toLocaleString('sv-SE')
      reconciliation.runs++
      audit(
        user,
        '定时对账模拟',
        '中台与结果表对账；漏数 ' + reconciliation.missing + ' / 错数 ' + reconciliation.wrong,
      )
      break
    case 'compensate':
      allow(user, ops)
      if (!reconciliation.missing && !reconciliation.wrong) throw new Error('暂无差异需要补偿')
      audit(user, '差异补偿', '漏数 ' + reconciliation.missing + ' / 错数 ' + reconciliation.wrong)
      reconciliation.compensated += reconciliation.missing + reconciliation.wrong
      reconciliation.missing = 0
      reconciliation.wrong = 0
      break
    case 'device': {
      allow(user, ops)
      const i = devices.findIndex((d) => d.id === input.device.id)
      if (i < 0) throw new Error('设备不存在')
      const d = input.device,
        old = devices[i]!
      if (
        !d.name.trim() ||
        d.name.length > 60 ||
        !Number.isFinite(d.x) ||
        !Number.isFinite(d.y) ||
        d.x < 0 ||
        d.y < 0 ||
        d.x > 1000 ||
        d.y > 1000 ||
        typeof d.online !== 'boolean'
      )
        throw new Error('设备名称或坐标不合法')
      devices[i] = { ...old, name: d.name, x: d.x, y: d.y, online: d.online }
      audit(user, '维护设备', d.id + ' · ' + d.name + ' · ' + (d.online ? '在线' : '离线'))
      break
    }
    case 'export':
      allow(user, [Role.Admin])
      if (!input.ids.length || input.ids.some((id) => !getLedger(user).some((r) => r.id === id)))
        throw new Error('导出范围无效')
      audit(user, '导出台账', input.ids.length + ' 条脱敏记录')
      break
    default:
      throw new Error('未定义的后台操作')
  }
  return getAdmin(user)
}
