import { request } from './request'
import type { StudentStatus } from '../types'
export const getStudentStatuses = (): Promise<StudentStatus[]> =>
  request.get('/status').then((r) => r.data)
export const getStudentStatus = (student_id: string): Promise<StudentStatus> =>
  request.get('/status', { params: { student_id } }).then((r) => r.data)
