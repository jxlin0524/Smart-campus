import { request } from './request'
import type { MobileSnapshot, AppealInput, AppealReviewInput, Appeal } from '../types/mobile'
import type { HandleInput, ScreenStudent } from '../types/screen'
export const fetchMobile = (): Promise<MobileSnapshot> =>
  request.get('/mobile/snapshot').then((r) => r.data)
export const handleMobile = (input: HandleInput): Promise<ScreenStudent> =>
  request.post('/mobile/handle', input).then((r) => r.data)
export const submitAppeal = (input: AppealInput): Promise<Appeal> =>
  request.post('/mobile/appeals', input).then((r) => r.data)
export const reviewAppeal = (input: AppealReviewInput): Promise<Appeal> =>
  request.post('/mobile/appeals/review', input).then((r) => r.data)
