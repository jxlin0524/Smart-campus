<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useAdminStore } from '../../store/admin'
import { HandleStatus } from '../../types'
import type { ScreenSnapshot } from '../../types/screen'
import { overdue, percent } from '../../utils/screen'
import BuildingCard from '../BuildingCard.vue'
const props = defineProps<{ snapshot: ScreenSnapshot }>()
const admin = useAdminStore()
onMounted(() => admin.load())
const rows = computed(() => admin.data?.ledger ?? [])
const overdueCounts = computed(() => {
  const totals = new Map<string, number>()
  for (const row of rows.value) {
    if (
      row.status === HandleStatus.Pending &&
      overdue({ state: row.state, handle_status: row.status, triggered_at: row.time })
    )
      totals.set(row.building, (totals.get(row.building) ?? 0) + 1)
  }
  return totals
})
const count = (name: string) => overdueCounts.value.get(name) ?? 0
const buildings = computed(() =>
  props.snapshot.buildings
    .filter((b) => b.counts.C + b.counts.B + b.counts.D + count(b.name) > 0)
    .sort(
      (a, b) =>
        count(b.name) - count(a.name) ||
        b.counts.C - a.counts.C ||
        b.counts.B - a.counts.B ||
        b.counts.D - a.counts.D ||
        a.id.localeCompare(b.id),
    ),
)
const feed = computed(() => {
  const groups = new Map<string, { building: string; time: string; n: number }>()
  for (const row of rows.value)
    for (const event of row.events) {
      if (event.action !== '预警生成') continue
      const key = row.building + event.time
      const group = groups.get(key) ?? { building: row.building, time: event.time, n: 0 }
      group.n++
      groups.set(key, group)
    }
  return [...groups.values()].sort(
    (a, b) => b.time.localeCompare(a.time) || a.building.localeCompare(b.building),
  )
})
</script>
<template>
  <section class="screen-panel work-panel">
    <div class="panel-heading">
      <h2>异常与超时楼栋督办</h2>
      <span>超时未响应优先</span>
    </div>
    <div class="work-scroll supervision-list">
      <BuildingCard
        v-for="b in buildings"
        :key="b.id"
        :building="b"
        :overdue-count="admin.data ? count(b.name) : undefined"
        @select="(id) => $router.push('/screen/buildings/' + id)"
      />
      <p v-if="!buildings.length">当前没有异常楼栋</p>
    </div>
  </section>
  <section class="screen-panel work-panel">
    <div class="panel-heading">
      <h2>全校闭环进度</h2>
      <span>红黄预警</span>
    </div>
    <strong class="work-total">{{
      percent(snapshot.alert_total ? snapshot.closed / snapshot.alert_total : null)
    }}</strong>
    <p>已闭环 {{ snapshot.closed }} / {{ snapshot.alert_total }} 条</p>
    <progress
      class="work-progress"
      :max="snapshot.alert_total || 1"
      :value="snapshot.closed"
      aria-label="全校闭环进度"
    ></progress>
    <h3>最新预警动态</h3>
    <div class="work-scroll">
      <p v-if="admin.loading">正在读取台账…</p>
      <p v-else-if="admin.error">
        {{ admin.error }} <button class="screen-button" @click="admin.load()">重试</button>
      </p>
      <div v-for="item in feed" :key="item.building + item.time" class="work-line">
        <strong>{{ item.building }}</strong
        ><span>生成 {{ item.n }} 条预警</span><time>{{ item.time }}</time>
      </div>
      <p v-if="!admin.loading && !admin.error && !feed.length">暂无预警动态</p>
    </div>
  </section>
</template>
