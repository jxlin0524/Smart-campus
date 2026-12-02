<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { fetchScreen } from '../api/screen'
import { getErrorMessage } from '../api/request'
import { frameTimes, stateLabels } from '../utils/screen'
import type { ScreenSnapshot } from '../types/screen'

defineEmits<{ close: [] }>()
const frame = ref(frameTimes.length - 1)
const snapshot = ref<ScreenSnapshot>()
const error = ref('')
const playing = ref(false)
let requestId = 0
let timer: ReturnType<typeof setTimeout> | undefined

function pause() {
  clearTimeout(timer)
  playing.value = false
}
async function load(index: number) {
  const id = ++requestId
  frame.value = index
  snapshot.value = undefined
  error.value = ''
  try {
    const result = await fetchScreen(index)
    if (id !== requestId) return
    snapshot.value = result
    if (index === frameTimes.length - 1) pause()
    else if (playing.value) timer = setTimeout(() => load(index + 1), 2500)
  } catch (cause) {
    if (id !== requestId) return
    error.value = getErrorMessage(cause)
    pause()
  }
}
function select(index: number) {
  pause()
  void load(index)
}
function toggle() {
  if (playing.value) return pause()
  playing.value = true
  void load(frame.value === frameTimes.length - 1 ? 0 : frame.value)
}
onMounted(() => load(frame.value))
onBeforeUnmount(() => {
  requestId++
  pause()
})
</script>
<template>
  <el-dialog
    :model-value="true"
    title="历史回放"
    width="540px"
    class="screen-dialog"
    @close="$emit('close')"
  >
    <p>{{ frame === frameTimes.length - 1 ? '最新模拟快照' : '历史快照 · 只读' }}</p>
    <div class="replay-track">
      <button
        v-for="(time, index) in frameTimes"
        :key="time"
        :class="{ selected: frame === index }"
        :aria-pressed="frame === index"
        @click="select(index)"
      >
        <i></i>{{ time }}
      </button>
    </div>
    <div v-if="error" role="alert">
      {{ error }} <button class="screen-button" @click="select(frame)">重试</button>
    </div>
    <dl v-else-if="snapshot" class="replay-states">
      <div v-for="(label, code) in stateLabels" :key="code">
        <dt>{{ code }} · {{ label }}</dt>
        <dd>{{ snapshot.stats.state_counts[code] }} 人</dd>
      </div>
    </dl>
    <p v-else role="status">正在读取快照…</p>
    <template #footer
      ><div class="replay-controls">
        <button class="screen-button primary" @click="toggle">
          {{ playing ? '暂停回放' : '播放回放' }}
        </button>
        <button class="screen-button" @click="select(frameTimes.length - 1)">回到最新</button>
      </div></template
    >
  </el-dialog>
</template>
<style scoped>
.replay-states {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin: 20px 0 0;
}
.replay-states dt {
  font-size: 12px;
}
.replay-states dd {
  margin: 4px 0;
  font-size: 18px;
}
.replay-track button {
  min-width: 44px;
  min-height: 44px;
}
</style>
