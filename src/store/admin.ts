import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { useUserStore } from './user'
import { fetchAdmin, mutateAdmin } from '../api/admin'
import { getErrorMessage } from '../api/request'
import type { AdminAction, AdminSnapshot } from '../types/admin'
export const useAdminStore = defineStore('admin', () => {
  const data = ref<AdminSnapshot>()
  const loading = ref(false)
  const error = ref('')
  let generation = 0
  watch(
    () => useUserStore().currentUser,
    () => {
      generation++
      data.value = undefined
      error.value = ''
      loading.value = false
    },
    { flush: 'sync' },
  )
  async function load() {
    const token = ++generation
    data.value = undefined
    error.value = ''
    loading.value = true
    try {
      const result = await fetchAdmin()
      if (token === generation) data.value = result
    } catch (e) {
      if (token === generation) error.value = getErrorMessage(e)
    } finally {
      if (token === generation) loading.value = false
    }
  }
  async function act(input: AdminAction) {
    const token = generation
    const result = await mutateAdmin(input)
    if (token === generation) data.value = result
  }
  return { data, loading, error, load, act }
})
