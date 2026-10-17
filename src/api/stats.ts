import { request } from './request'
import type { Stats } from '../types'
export const getStats = (): Promise<Stats> => request.get('/stats').then((r) => r.data)
