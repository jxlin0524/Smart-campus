import { request } from './request'
import type { Alert } from '../types'
export const getAlerts = (): Promise<Alert[]> => request.get('/alerts').then((r) => r.data)
