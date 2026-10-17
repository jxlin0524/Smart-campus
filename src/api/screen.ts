import { request } from './request'
import type { ScreenSnapshot, ScreenStudent, HandleInput, ReportPoint } from '../types/screen'
export const fetchScreen = (frame = 3): Promise<ScreenSnapshot> =>
  request.get('/screen/snapshot', { params: { frame } }).then((r) => r.data)
export const saveHandling = (input: HandleInput): Promise<ScreenStudent> =>
  request.post('/screen/handle', input).then((r) => r.data)
export const fetchReport = (period: 'day' | 'week' | 'month'): Promise<ReportPoint[]> =>
  request.get('/screen/report', { params: { period } }).then((r) => r.data)
