import axios from 'axios'
import { mockAdapter } from '../mock/adapter'
import { useUserStore } from '../store/user'
export const request = axios.create({ baseURL: '/mock', timeout: 8000, adapter: mockAdapter })
request.interceptors.request.use(
  (config) => {
    const identity = useUserStore()
    config.params = { ...config.params, user: { ...identity.currentUser } }
    config.signal = identity.requestSignal()
    return config
  },
  undefined,
  { synchronous: true },
)
export function getErrorMessage(error: unknown): string {
  return axios.isAxiosError(error) ? (error.response?.data?.message ?? error.message) : '请求失败'
}
