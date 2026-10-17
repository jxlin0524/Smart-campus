import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useUserStore } from './user'
import { fetchScreen, saveHandling } from '../api/screen'
import { getErrorMessage } from '../api/request'
import type { HandleInput, ScreenSnapshot } from '../types/screen'
import { priority } from '../utils/screen'
export const useScreenStore = defineStore('screen', () => {
  const snapshot = ref<ScreenSnapshot>()
  const frame = ref(3)
  const loading = ref(false)
  const error = ref('')
  let generation = 0
  watch(
    () => useUserStore().currentUser,
    () => {
      generation++
      snapshot.value = undefined
      error.value = ''
      loading.value = false
    },
    { flush: 'sync' },
  )
  const anomalies = computed(() =>
    (snapshot.value?.students ?? [])
      .filter((r) => r.state !== 'A')
      .sort((a, b) => priority(a.state) - priority(b.state)),
  )
  async function load(value = frame.value, clear = true) {
    const token = ++generation
    frame.value = value
    loading.value = true
    error.value = ''
    if (clear) snapshot.value = undefined
    try {
      const data = await fetchScreen(value)
      if (token === generation) snapshot.value = data
    } catch (e) {
      if (token === generation) error.value = getErrorMessage(e)
    } finally {
      if (token === generation) loading.value = false
    }
  }
  async function handle(input: HandleInput) {
    await saveHandling(input)
    await load(3, false)
  }
  return { snapshot, frame, loading, error, anomalies, load, handle }
})
