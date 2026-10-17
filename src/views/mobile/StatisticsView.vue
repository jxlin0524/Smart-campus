<script setup lang="ts">
import { computed, ref } from 'vue'
import { useMobileStore } from '../../store/mobile'
import { useUserStore } from '../../store/user'
import { Role } from '../../types'
import StatChart from '../../components/StatChart.vue'
import { stateColors, stateLabels, percent } from '../../utils/screen'
import type { EChartsOption } from 'echarts'
const mobile = useMobileStore(),
  user = useUserStore()
const stats = computed(() => mobile.snapshot?.stats)
const mode = ref('state')
const stateChart = computed<EChartsOption>(() => ({
  color: Object.values(stateColors),
  tooltip: { trigger: 'item' },
  legend: { bottom: 0, textStyle: { color: '#7a8795', fontSize: 10 }, itemWidth: 8, itemHeight: 8 },
  series: [
    {
      type: 'pie',
      radius: ['48%', '70%'],
      center: ['50%', '42%'],
      label: { show: false },
      itemStyle: { borderWidth: 3, borderColor: '#fff' },
      data: Object.entries(stats.value?.state_counts || {}).map(([key, value]) => ({
        name: stateLabels[key as keyof typeof stateLabels],
        value,
      })),
    },
  ],
  title: {
    text: percent(stats.value?.return_rate || 0),
    left: 'center',
    top: '32%',
    textStyle: { color: '#263f4c', fontSize: 26 },
  },
}))
const handlingChart = computed<EChartsOption>(() => ({
  color: ['#35ba97', '#f6b844'],
  tooltip: { trigger: 'item' },
  legend: { bottom: 0, textStyle: { color: '#7a8795' } },
  series: [
    {
      type: 'pie',
      radius: ['48%', '70%'],
      center: ['50%', '42%'],
      label: { show: false },
      itemStyle: { borderWidth: 3, borderColor: '#fff' },
      data: [
        { name: '已闭环', value: mobile.snapshot?.closed || 0 },
        {
          name: '待跟进',
          value: Math.max(0, (mobile.snapshot?.alert_total || 0) - (mobile.snapshot?.closed || 0)),
        },
      ],
    },
  ],
  title: {
    text: percent(
      mobile.snapshot?.alert_total ? mobile.snapshot.closed / mobile.snapshot.alert_total : 0,
    ),
    left: 'center',
    top: '32%',
    textStyle: { color: '#263f4c', fontSize: 26 },
  },
}))
const sourceChart = computed<EChartsOption>(() => ({
  grid: { left: 44, right: 26, top: 15, bottom: 25 },
  xAxis: {
    type: 'value',
    max: 100,
    axisLabel: { formatter: '{value}%', color: '#8594a3', fontSize: 10 },
    splitLine: { lineStyle: { color: '#edf1f4' } },
  },
  yAxis: {
    type: 'category',
    data: Object.keys(stats.value?.source_contribution || {}),
    axisLabel: { color: '#657581', fontSize: 11 },
    axisTick: { show: false },
    axisLine: { show: false },
  },
  tooltip: { trigger: 'axis' },
  series: [
    {
      type: 'bar',
      barWidth: 13,
      itemStyle: { color: '#43b3a5', borderRadius: [0, 4, 4, 0] },
      data: Object.values(stats.value?.source_contribution || {}).map((v) =>
        Number((v * 100).toFixed(1)),
      ),
    },
  ],
}))
</script>
<template>
  <div v-if="stats" class="m-page">
    <section class="m-stats-heading">
      <span class="m-eyebrow">NIGHTLY OVERVIEW</span>
      <h2>归寝情况，一目了然</h2>
      <p>{{ mobile.snapshot?.scope }}</p>
      <span class="m-snapshot">模拟快照 {{ mobile.snapshot?.time.slice(11, 16) }}</span>
    </section>
    <div class="m-stat-tiles">
      <div>
        <span>住宿生样本</span><strong>{{ stats.total }}<small>人</small></strong>
      </div>
      <div>
        <span>归寝率</span><strong class="m-green">{{ percent(stats.return_rate) }}</strong>
      </div>
      <div>
        <span>晚归率</span><strong class="m-amber">{{ percent(stats.late_rate) }}</strong>
      </div>
      <div>
        <span>待定人数</span><strong>{{ stats.state_counts.D }}<small>人</small></strong>
      </div>
    </div>
    <section class="m-card">
      <div class="m-filter-tabs">
        <button :class="{ active: mode === 'state' }" @click="mode = 'state'">归寝分布</button
        ><button :class="{ active: mode === 'handling' }" @click="mode = 'handling'">
          闭环进度
        </button>
      </div>
      <StatChart
        :option="mode === 'state' ? stateChart : handlingChart"
        :label="mode === 'state' ? '责任范围归寝状态分布' : '预警闭环进度'"
        class="m-state-chart"
      />
      <p class="m-small-note">
        {{
          mode === 'state'
            ? '归寝率 = 已归寝 / 住宿生样本'
            : '闭环率 = 已闭环 / 全部黄红预警；待定核查单独记录'
        }}
      </p>
    </section>
    <section class="m-card">
      <h3>各数据源证据占比</h3>
      <StatChart
        :option="sourceChart"
        label="门禁 Wi-Fi 视频 水电证据条数占比"
        class="m-source-chart"
      />
      <p class="m-small-note">证据条数占比，不代表算法权重。</p>
    </section>
    <section class="m-card">
      <h3>核查质量 · 模拟指标</h3>
      <div class="m-quality-row">
        <span>待定率</span><strong>{{ percent(stats.undetermined_rate) }}</strong>
      </div>
      <div class="m-quality-row">
        <span>已标注误报率</span><strong>{{ percent(stats.false_alarm_rate) }}</strong>
      </div>
      <div class="m-quality-row">
        <span>模拟漏报率</span><strong>{{ percent(stats.missed_alarm_rate) }}</strong>
      </div>
      <p class="m-small-note">
        误报率按已标注误报 / 黄红预警统计；漏报率基于独立模拟核验标签。无样本显示“—”。
      </p>
    </section>
    <p class="m-bottom-note">
      {{
        user.currentRole === Role.Admin
          ? '管理员仅可见汇总，个人明细不可访问。'
          : '仅统计你负责的学生，不提供跨范围查询与导出。'
      }}
    </p>
  </div>
</template>
