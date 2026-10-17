<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useScreenStore } from '../store/screen'
import { useUserStore } from '../store/user'
import { HandleStatus, State, Role } from '../types'
import { maskedName } from '../utils/privacy'
import { sop } from '../utils/screen'
const screen = useScreenStore()
const user = useUserStore()
const router = useRouter()
const activeId = ref('')
const enabled = ref(true)
const dismissed = new Set<string>()
const candidates = computed(() =>
  screen.frame === 3
    ? screen.anomalies.filter(
        (s) => [State.B, State.C].includes(s.state) && s.handle_status !== HandleStatus.Closed,
      )
    : [],
)
const active = computed(() => candidates.value.find((s) => s.student_id === activeId.value))
function next() {
  if (!enabled.value) return
  activeId.value = candidates.value.find((s) => !dismissed.has(s.student_id))?.student_id || ''
}
function dismiss() {
  if (activeId.value) dismissed.add(activeId.value)
  activeId.value = ''
}
function openWorkbench() {
  if (!active.value) return
  void router.push({ path: '/screen/alerts', query: { student: active.value.student_id } })
  dismiss()
}
function toggle() {
  enabled.value = !enabled.value
  if (enabled.value) {
    dismissed.clear()
    next()
  } else activeId.value = ''
}
watch(
  () => user.currentRole,
  () => {
    activeId.value = ''
    dismissed.clear()
  },
)
const timer = setInterval(next, 18000)
onBeforeUnmount(() => clearInterval(timer))
</script>
<template>
  <button
    v-if="user.hasPermission([Role.Counselor, Role.DormManager])"
    class="alert-toggle"
    @click="toggle"
  >
    {{ enabled ? '暂停' : '开启' }}模拟推送</button
  ><Transition name="toast"
    ><aside v-if="active" class="alert-popup" aria-live="polite">
      <button class="toast-close" aria-label="关闭预警弹窗" @click="dismiss">×</button
      ><span :class="'state-' + active.state">● {{ active.alert_level }}码预警 · 模拟推送</span>
      <h3>
        {{ maskedName(active.name) }} <small>{{ active.dorm_location }}</small>
      </h3>
      <p>{{ sop(active.state).reason }}</p>
      <time>{{ active.triggered_at }}</time
      ><button class="screen-button primary" @click="openWorkbench">进入处置工作台 →</button>
    </aside></Transition
  >
</template>
