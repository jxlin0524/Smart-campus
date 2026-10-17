import { Role } from '../types'
export const whitelistOptions = [
  '请假/公出/实习',
  '走读/休学/不在校',
  '未带手机/设备关机',
  '多人同行/借用设备',
  '设备/网络故障',
  '访客/教职工',
  '夜间合理活动',
]
export const roleMatrix = [
  {
    role: Role.Admin,
    scope: '全校汇总与统计；脱敏审计',
    rights: '规则配置、统计分析、审计、脱敏台账导出',
    forbidden: '不查看无关个人明细',
  },
  {
    role: Role.Counselor,
    scope: '所辖学院学生',
    rights: '查看状态与证据、处置回填、误报标注、申诉核实',
    forbidden: '不可导出、不可跨学院查看',
  },
  {
    role: Role.DormManager,
    scope: '本楼栋',
    rights: '查看本楼预警、现场核查、转码',
    forbidden: '不可查看其他楼栋；无导出权限',
  },
  {
    role: Role.Operations,
    scope: '系统运行数据',
    rights: '运维监控、故障处置、设备维护',
    forbidden: '默认不可见学生明文信息；不可发布判定规则',
  },
  {
    role: Role.Student,
    scope: '本人相关',
    rights: '知情、申诉纠错',
    forbidden: '不可查看他人信息；无管理后台权限',
  },
]
export function adminHome(role: Role) {
  if (role === Role.Operations) return '/admin/operations'
  if (role === Role.Student) return '/mobile/appeal'
  return '/admin/ledger'
}
export function csvCell(value: unknown) {
  let text = String(value ?? '')
  if (/^[=+@\-\t\r\n]/.test(text)) text = "'" + text
  return '"' + text.replaceAll('"', '""') + '"'
}
