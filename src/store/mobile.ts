import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useUserStore } from './user'
import { fetchMobile, handleMobile, submitAppeal, reviewAppeal } from '../api/mobile'
import { getErrorMessage } from '../api/request'
import type { MobileSnapshot, AppealInput, AppealReviewInput } from '../types/mobile'
import type { HandleInput } from '../types/screen'
import { State } from '../types'
import { priority } from '../utils/screen'
export const useMobileStore = defineStore('mobile', () => {
  const snapshot = ref<MobileSnapshot>()
  const loading = ref(false),
    error = ref('')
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
  const queue = computed(() =>
    (snapshot.value?.students || [])
      .filter((r) => r.initial_state !== State.A)
      .sort((a, b) => priority(a.state) - priority(b.state)),
  )
  async function load(clear = true) {
    const token = ++generation
    loading.value = true
    error.value = ''
    if (clear) snapshot.value = undefined
    try {
      const data = await fetchMobile()
      if (token === generation) snapshot.value = data
    } catch (e) {
      if (token === generation) error.value = getErrorMessage(e)
    } finally {
      if (token === generation) loading.value = false
    }
  }
  async function handle(input: HandleInput) {
    await handleMobile(input)
    await load(false)
  }
  async function appeal(input: AppealInput) {
    await submitAppeal(input)
    await load(false)
  }
  async function review(input: AppealReviewInput) {
    await reviewAppeal(input)
    await load(false)
  }
  return { snapshot, loading, error, queue, load, handle, appeal, review }
})
