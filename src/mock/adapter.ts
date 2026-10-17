import { AxiosError, type AxiosAdapter } from 'axios'
import { Role, type User } from '../types'
import { mockStudents } from './mockStudents'
import { mockAlerts } from './mockAlerts'
import { createMockStats } from './mockStats'
import { filterByScope } from '../utils/permissions'
import { getAdmin, actAdmin } from './adminRepository'
import {
  getScreenSnapshot,
  handleScreen,
  getReport,
  getMobileSnapshot,
  createAppeal,
  decideAppeal,
} from './screenRepository'
export const mockAdapter: AxiosAdapter = async (config) => {
  const user = config.params?.user as User | undefined
  const fail = (status: number, message: string): never => {
    throw new AxiosError(message, String(status), config, undefined, {
      data: { message },
      status,
      statusText: message,
      headers: {},
      config,
    })
  }
  if (!user || !Object.values(Role).includes(user.role)) return fail(401, '无效的演示身份')
  if (config.url?.startsWith('/admin/')) {
    try {
      let data: unknown
      if (config.url === '/admin/snapshot' && config.method === 'get') data = getAdmin(user)
      else if (config.url === '/admin/action' && config.method === 'post')
        data = actAdmin(
          user,
          typeof config.data === 'string' ? JSON.parse(config.data) : config.data,
        )
      else return fail(404, '未定义的后台请求')
      return { data, status: 200, statusText: 'OK', headers: {}, config }
    } catch (e) {
      return fail(400, e instanceof Error ? e.message : '请求失败')
    }
  }
  if (config.url?.startsWith('/mobile/')) {
    try {
      const input = typeof config.data === 'string' ? JSON.parse(config.data) : config.data
      let data: unknown
      if (config.url === '/mobile/snapshot' && config.method === 'get')
        data = getMobileSnapshot(user)
      else if (config.url === '/mobile/handle' && config.method === 'post')
        data = handleScreen(user, input)
      else if (config.url === '/mobile/appeals' && config.method === 'post')
        data = createAppeal(user, input)
      else if (config.url === '/mobile/appeals/review' && config.method === 'post')
        data = decideAppeal(user, input)
      else return fail(404, '未定义的移动端请求')
      return { data, status: 200, statusText: 'OK', headers: {}, config }
    } catch (e) {
      return fail(400, e instanceof Error ? e.message : '请求失败')
    }
  }
  if (config.url?.startsWith('/screen/')) {
    try {
      let data: unknown
      if (config.url === '/screen/snapshot' && config.method === 'get')
        data = getScreenSnapshot(user, Number(config.params?.frame ?? 3))
      else if (config.url === '/screen/report' && config.method === 'get')
        data = getReport(user, config.params?.period ?? 'day')
      else if (config.url === '/screen/handle' && config.method === 'post')
        data = handleScreen(
          user,
          typeof config.data === 'string' ? JSON.parse(config.data) : config.data,
        )
      else return fail(404, '未定义的大屏请求')
      return { data, status: 200, statusText: 'OK', headers: {}, config }
    } catch (e) {
      return fail(400, e instanceof Error ? e.message : '请求失败')
    }
  }
  if (config.method !== 'get') return fail(405, '脚手架仅提供 mock 查询')
  const rows = filterByScope(mockStudents, user)
  const id = config.params?.student_id as string | undefined
  let data: unknown
  switch (config.url) {
    case '/status':
      if ([Role.Admin, Role.Operations].includes(user.role))
        return fail(403, '该角色不可查看学生明细')
      data = id ? rows.find((row) => row.student_id === id) : rows
      if (!data) return fail(404, '记录不存在或不在可见范围内')
      break
    case '/evidence': {
      const row = rows.find((row) => row.student_id === id)
      if (!row) return fail(404, '记录不存在或不在可见范围内')
      data = row.evidence_chain
      break
    }
    case '/stats':
      if (user.role === Role.Operations) return fail(403, '运维不查看学生统计')
      data = createMockStats(user.role === Role.Admin ? mockStudents : rows)
      break
    case '/alerts':
      if (![Role.Counselor, Role.DormManager].includes(user.role))
        return fail(403, '该角色不可查看预警明细列表')
      data = filterByScope(mockAlerts, user)
      break
    default:
      return fail(404, '未定义的 mock 请求')
  }
  return { data: structuredClone(data), status: 200, statusText: 'OK', headers: {}, config }
}
