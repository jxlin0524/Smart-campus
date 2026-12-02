<script setup lang="ts">
import { computed } from 'vue'
import { State, HandleStatus } from '../../types'
import type { BuildingSummary, ScreenStudent } from '../../types/screen'
const props = defineProps<{ building?: BuildingSummary; students: ScreenStudent[] }>()
const rooms = computed(() => {
  const groups = new Map<
    string,
    { room: string; floor: number; red: number; yellow: number; pending: number }
  >()
  for (const s of props.students) {
    if (
      s.building_id !== props.building?.id ||
      s.state === State.A ||
      s.handle_status === HandleStatus.Closed
    )
      continue
    const key = s.floor + '-' + s.room
    const g = groups.get(key) ?? { room: s.room, floor: s.floor, red: 0, yellow: 0, pending: 0 }
    if (s.state === State.C) g.red++
    else if (s.state === State.B) g.yellow++
    else g.pending++
    groups.set(key, g)
  }
  return [...groups.values()].sort(
    (a, b) => b.red - a.red || b.yellow - a.yellow || b.pending - a.pending || a.floor - b.floor,
  )
})
function location(floor: number, room?: string) {
  return { path: '/screen/buildings/' + props.building?.id, query: { floor, room } }
}
</script>
<template>
  <section class="screen-panel work-panel">
    <div class="panel-heading">
      <h2>本楼待核查房间</h2>
      <span>{{ rooms.length }} 间</span>
    </div>
    <div class="work-scroll">
      <RouterLink
        v-for="r in rooms"
        :key="r.floor + '-' + r.room"
        class="work-line"
        :to="location(r.floor, r.room)"
        ><strong>{{ r.floor }} 层 · {{ r.room }} 室</strong
        ><span>红 {{ r.red }} · 黄 {{ r.yellow }} · 待定 {{ r.pending }}</span></RouterLink
      >
      <p v-if="!rooms.length">本楼暂无待核查房间</p>
    </div>
  </section>
  <section class="screen-panel work-panel">
    <div class="panel-heading">
      <h2>楼层二维定位</h2>
      <span>{{ building?.name }}</span>
    </div>
    <div class="work-scroll">
      <RouterLink
        v-for="f in building?.floors"
        :key="f.id"
        class="work-line"
        :to="location(f.number)"
        ><strong>{{ f.number }} 层</strong><span>查看楼层平面图 →</span></RouterLink
      >
      <p v-if="!building">当前身份未绑定可见楼栋</p>
    </div>
  </section>
</template>
