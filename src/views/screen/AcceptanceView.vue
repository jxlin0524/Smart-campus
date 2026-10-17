<script setup lang="ts">
import { computed } from 'vue'
import { useScreenStore } from '../../store/screen'
import StatChart from '../../components/StatChart.vue'
import { gauge } from '../../utils/charts'
const screen = useScreenStore()
const metrics = computed(() => {
  const s = screen.snapshot
  if (!s) return []
  return [
    {
      name: '覆盖率',
      value: (1 - s.stats.undetermined_rate) * 100,
      target: 95,
      max: 100,
      unit: '%',
      direction: 'min',
      hint: '可判定样本 / 住宿生样本；D 不计入',
      source: '当前 mock 快照',
    },
    {
      name: '判定准确率',
      value: 92.4,
      target: 90,
      max: 100,
      unit: '%',
      direction: 'min',
      hint: '模拟抽检 500 人次，正确 462 人次',
      source: '独立 mock 验收样本',
    },
    {
      name: '红码漏报率',
      value: s.stats.missed_alarm_rate === null ? null : s.stats.missed_alarm_rate * 100,
      target: 2,
      max: 100,
      unit: '%',
      direction: 'max',
      hint: '模拟实际未归但非 C / 模拟实际未归',
      source: '模拟人工核验标签',
    },
    {
      name: '试点误报率',
      value: s.stats.false_alarm_rate === null ? null : s.stats.false_alarm_rate * 100,
      target: 10,
      max: 100,
      unit: '%',
      direction: 'max',
      hint: '已标注误报 / 黄红预警；目标逐期下降',
      source: '当前 mock 处置记录',
    },
    {
      name: '端到端时延',
      value: 42,
      target: 60,
      max: 120,
      unit: '秒',
      direction: 'max',
      hint: '模拟数据产生至页面刷新耗时',
      source: '独立 mock 链路样本',
    },
    {
      name: '系统可用性',
      value: 99.7,
      target: 99.5,
      max: 100,
      unit: '%',
      direction: 'min',
      hint: '模拟服务正常时间 / 观察时长',
      source: '独立 mock 运维样本',
    },
    {
      name: '闭环处置率',
      value: s.alert_total ? (s.closed / s.alert_total) * 100 : null,
      target: 98,
      max: 100,
      unit: '%',
      direction: 'min',
      hint: '已闭环黄红预警 / 全部黄红预警',
      source: '当前 mock 处置记录',
    },
  ].map((m) => ({
    ...m,
    value: m.value === null ? null : Number(m.value.toFixed(1)),
    passed: m.value !== null && (m.direction === 'min' ? m.value >= m.target : m.value <= m.target),
  }))
})
</script>
<template>
  <div class="detail-page">
    <div class="page-title">
      <div>
        <span class="eyebrow">ACCEPTANCE METRICS / 验收指标</span>
        <h2>建设目标与模拟指标对照</h2>
      </div>
      <span class="cyan-tag">建议目标 · 待试点标定</span>
    </div>
    <div class="acceptance-banner">
      <strong>{{ metrics.filter((m) => m.passed).length }} / 7</strong>
      <div>
        模拟值达到建议目标
        <p>此看板仅演示指标口径与展示方式，不构成实际验收结论。</p>
      </div>
    </div>
    <div class="acceptance-grid">
      <section v-for="metric in metrics" :key="metric.name" class="screen-panel acceptance-card">
        <div class="panel-heading">
          <h2>{{ metric.name }}</h2>
          <span :class="metric.passed ? 'state-A' : 'state-C'">{{
            metric.value === null ? '暂无样本' : metric.passed ? '模拟达标' : '模拟未达标'
          }}</span>
        </div>
        <StatChart
          v-if="metric.value !== null"
          :option="gauge(metric.value, metric.max, metric.unit, metric.passed)"
          :label="metric.name + '模拟值' + metric.value + metric.unit"
        />
        <div v-else class="empty-state">暂无样本</div>
        <div class="metric-target">
          建议目标
          <strong
            >{{ metric.direction === 'min' ? '≥' : '≤' }}{{ metric.target
            }}{{ metric.unit }}</strong
          >
        </div>
        <p>{{ metric.hint }}</p>
        <small>{{ metric.source }}</small>
      </section>
      <section class="screen-panel acceptance-explainer">
        <span class="eyebrow">MEASUREMENT NOTES</span>
        <h2>让每项指标都有明确口径</h2>
        <p>
          覆盖率与准确率不同；待定不直接等于未归。误报和漏报需人工核验，不能从预警数量直接推断。
        </p>
        <p>置信度不是准确率。所有模拟目标对照均保留数据来源，供后续替换为真实验收数据。</p>
        <RouterLink to="/screen/statistics" class="screen-button">查看统计分析 →</RouterLink>
      </section>
    </div>
  </div>
</template>
