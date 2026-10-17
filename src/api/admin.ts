import { request } from './request'
import type { AdminSnapshot, AdminAction } from '../types/admin'
export async function fetchAdmin() {
  return (await request.get<AdminSnapshot>('/admin/snapshot')).data
}
export async function mutateAdmin(input: AdminAction) {
  return (await request.post<AdminSnapshot>('/admin/action', input)).data
}
