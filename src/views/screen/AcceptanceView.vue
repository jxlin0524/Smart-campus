<script setup lang="ts">
import { computed } from 'vue'
import { useScreenStore } from '../../store/screen'
const screen = useScreenStore()
const metrics = computed(() => {
  const s = screen.snapshot
  if (!s) return []
  return [
    {
      name: '覆盖率',
      value: (1 - s.stats.undetermined_rate) * 100,
      target: 95,
      unit: '%',
      direction: 'min',
    },
    {
      name: '判定准确率',
      value: 92.4,
      target: 90,
      unit: '%',
      direction: 'min',
    },
    {
      name: '红码漏报率',
      value: s.stats.missed_alarm_rate === null ? null : s.stats.missed_alarm_rate * 100,
      target: 2,
      unit: '%',
      direction: 'max',
    },
    {
      name: '试点误报率',
      value: s.stats.false_alarm_rate === null ? null : s.stats.false_alarm_rate * 100,
      target: 10,
      unit: '%',
      direction: 'max',
    },
    {
      name: '端到端时延',
      value: 42,
      target: 60,
      unit: '秒',
      direction: 'max',
    },
    {
      name: '系统可用性',
      value: 99.7,
      target: 99.5,
      unit: '%',
      direction: 'min',
    },
    {
      name: '闭环处置率',
      value: s.alert_total ? (s.closed / s.alert_total) * 100 : null,
      target: 98,
      unit: '%',
      direction: 'min',
    },
  ].map((m) => ({
    ...m,
    value: m.value === null ? null : Number(m.value.toFixed(1)),
    passed: m.value !== null && (m.direction === 'min' ? m.value >= m.target : m.value <= m.target),
  }))
})
</script>
<template>
  <section class="acceptance-view" aria-labelledby="acceptance-heading">
    <h2 id="acceptance-heading">验收指标看板</h2>
    <table v-if="metrics.length" aria-labelledby="acceptance-heading">
      <thead>
        <tr>
          <th scope="col">指标名称</th>
          <th scope="col">建议目标</th>
          <th scope="col">当前模拟值</th>
          <th scope="col">状态</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="metric in metrics" :key="metric.name">
          <th scope="row">{{ metric.name }}</th>
          <td>{{ metric.direction === 'min' ? '≥' : '≤' }}{{ metric.target }}{{ metric.unit }}</td>
          <td>{{ metric.value === null ? '—' : metric.value + metric.unit }}</td>
          <td>
            <span
              :class="metric.value === null ? 'unknown' : metric.passed ? 'passed' : 'missed'"
              >{{ metric.value === null ? '不可测' : metric.passed ? '达标' : '未达标' }}</span
            >
          </td>
        </tr>
      </tbody>
    </table>
    <p v-else role="status">
      {{ screen.loading ? '正在读取模拟指标…' : '暂无模拟快照' }}
    </p>
  </section>
</template>
<style scoped>
.acceptance-view {
  display: grid;
  grid-template-rows: auto 1fr;
  gap: 12px;
  height: 100%;
  color: #e7eff7;
}
@media (min-width: 1001px) {
  :global(.screen-main:has(> .acceptance-view)) {
    padding-bottom: 0;
  }
}
h2 {
  margin: 0;
  font-size: 22px;
}
table {
  width: 100%;
  height: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  background: #12243a;
  font-size: clamp(16px, 1vw, 20px);
  font-variant-numeric: tabular-nums;
}
th,
td {
  padding: 8px clamp(8px, 1.5vw, 28px);
  text-align: left;
  border-bottom: 1px solid #30445a;
}
thead th {
  height: 2.75em;
  font-size: 0.9em;
  font-weight: 500;
  color: #c6d5e4;
  background: #1a3048;
}
tbody th {
  font-weight: 500;
}
p,
.unknown {
  color: #a9b9ca;
}
.passed {
  color: #75dfb6;
}
.missed {
  color: #ffa5af;
}
</style>
