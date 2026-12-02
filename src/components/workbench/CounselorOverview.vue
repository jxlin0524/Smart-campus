<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useMobileStore } from '../../store/mobile'
import { State, HandleStatus } from '../../types'
import type { ScreenStudent } from '../../types/screen'
import { priority } from '../../utils/screen'
import { maskedName, maskedId } from '../../utils/privacy'
import StudentList from '../StudentList.vue'
const props = defineProps<{ students: ScreenStudent[] }>()
const mobile = useMobileStore()
onMounted(() => mobile.load())
const alerts = computed(() =>
  props.students
    .filter((r) => [State.B, State.C].includes(r.state) && r.handle_status !== HandleStatus.Closed)
    .sort(
      (a, b) =>
        priority(a.state) - priority(b.state) || a.triggered_at.localeCompare(b.triggered_at),
    ),
)
const followup = computed(() =>
  alerts.value.filter((r) => r.handle_status === HandleStatus.Processing),
)
const appeals = computed(
  () => mobile.snapshot?.appeals.filter((a) => a.status === '待辅导员核实') ?? [],
)
</script>
<template>
  <section class="screen-panel work-panel">
    <div class="panel-heading">
      <h2>我的红黄预警</h2>
      <span>{{ alerts.length }} 条 · 红码优先</span>
    </div>
    <StudentList
      class="work-scroll"
      :students="alerts"
      @select="(id) => $router.push('/screen/students/' + id)"
    />
  </section>
  <section class="screen-panel work-panel">
    <div class="panel-heading"><h2>申诉待审核与待闭环</h2></div>
    <div class="work-scroll">
      <h3>申诉待审核</h3>
      <p v-if="mobile.loading">正在读取申诉…</p>
      <p v-else-if="mobile.error">
        {{ mobile.error }} <button class="screen-button" @click="mobile.load()">重试</button>
      </p>
      <p v-else-if="!appeals.length">暂无待审核申诉</p>
      <RouterLink v-for="a in appeals" :key="a.id" class="work-line" to="/mobile/checks?tab=appeals"
        ><strong>{{ maskedName(a.name) }} · {{ maskedId(a.student_id) }}</strong
        ><span>{{ a.reason }} →</span></RouterLink
      >
      <h3>待闭环跟进 · {{ followup.length }} 条</h3>
      <StudentList :students="followup" @select="(id) => $router.push('/screen/students/' + id)" />
    </div>
  </section>
</template>
