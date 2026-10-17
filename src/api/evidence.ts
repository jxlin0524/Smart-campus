import { request } from './request'
import type { EvidenceItem } from '../types'
export const getEvidence = (student_id: string): Promise<EvidenceItem[]> =>
  request.get('/evidence', { params: { student_id } }).then((r) => r.data)
