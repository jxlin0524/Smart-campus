import { Role } from '../types'
const managers = [Role.Admin, Role.Counselor, Role.DormManager]
const handlers = [Role.Counselor, Role.DormManager]
export const pageGroups = [
  {
    path: '/screen',
    title: '大屏端',
    pages: [
      { path: 'overview', title: '宿舍楼宇总览', roles: managers },
      { path: 'buildings/:buildingId', title: '楼栋/楼层下钻', roles: managers },
      { path: 'students/:studentId', title: '单人轨迹证据链', roles: handlers },
      { path: 'alerts', title: '预警处置工作台', roles: handlers },
      { path: 'statistics', title: '统计分析', roles: managers },
      { path: 'acceptance', title: '验收指标看板', roles: [Role.Admin] },
    ],
  },
  {
    path: '/mobile',
    title: '移动端',
    pages: [
      { path: 'messages', title: '预警消息推送', roles: handlers },
      { path: 'alerts/:studentId', title: '预警详情与证据链', roles: handlers },
      { path: 'review/:studentId', title: '一键复核与误报标记', roles: [Role.Counselor] },
      { path: 'verification/:studentId', title: '宿管核查与转码', roles: [Role.DormManager] },
      { path: 'appeal', title: '学生申诉/纠错', roles: [Role.Student] },
      { path: 'statistics', title: '轻量统计', roles: managers },
      { path: 'checks', title: '核查与反馈', roles: handlers },
      { path: 'me', title: '我的', roles: Object.values(Role) },
    ],
  },
  {
    path: '/admin',
    title: '管理后台',
    pages: [
      { path: 'ledger', title: '电子台账', roles: managers },
      { path: 'rules', title: '规则配置', roles: [Role.Admin] },
      { path: 'roles', title: '权限与角色管理', roles: [Role.Admin] },
      { path: 'operations', title: '数据质量与运维监控', roles: [Role.Admin, Role.Operations] },
      { path: 'devices', title: '空间标定与设备台账', roles: [Role.Admin, Role.Operations] },
    ],
  },
]
export function roleHome(role: Role): string {
  if (role === Role.Student) return '/mobile/appeal'
  if (role === Role.Operations) return '/admin/operations'
  return '/screen/overview'
}
