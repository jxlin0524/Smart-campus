import { Role } from '../types'
export { maskedName, maskedId } from './privacy'
export function mobileHome(role: Role) {
  if (role === Role.Student) return '/mobile/appeal'
  if (role === Role.Admin) return '/mobile/statistics'
  if (role === Role.Operations) return '/mobile/me'
  return '/mobile/messages'
}
export const appealReasons = ['确已回寝', '设备故障', '被误判', '请假信息未同步']
