<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useScreenStore } from '../../store/screen'
import { useUserStore } from '../../store/user'
import { fetchReport } from '../../api/screen'
import { getErrorMessage } from '../../api/request'
import { accessSampleSummary } from '../../mock/accessEvents'
import type { ReportPoint } from '../../types/screen'
import StatChart from '../../components/StatChart.vue'
import { cartesian, donut, gauge } from '../../utils/charts'
import { percent } from '../../utils/screen'
import { groupOptions, comparisonGroups, type GroupDimension } from '../../utils/statistics'
const screen = useScreenStore(),
  user = useUserStore()
const period = ref<'day' | 'week' | 'month'>('day')
const options = computed(() => groupOptions(user.currentRole))
const dimension = ref<GroupDimension>(options.value[0]?.value ?? 'college')
watch(
  () => user.currentRole,
  () => {
    dimension.value = options.value[0]?.value ?? 'college'
  },
  { flush: 'sync' },
)
const groupMetric = ref('rates')
const report = ref<ReportPoint[]>([])
const error = ref('')
let generation = 0
async function load() {
  const token = ++generation
  error.value = ''
  report.value = []
  try {
    const data = await fetchReport(period.value)
    if (token === generation) report.value = data
  } catch (e) {
    if (token === generation) error.value = getErrorMessage(e)
  }
}
watch([period, () => user.currentRole, () => screen.snapshot], load, { immediate: true })
const stats = computed(() => screen.snapshot?.stats)
const trend = computed(() =>
  cartesian(
    report.value.map((p) => p.label),
    [
      { name: '归寝率', values: report.value.map((p) => p.returned), color: '#32d6aa' },
      { name: '晚归率', values: report.value.map((p) => p.late), color: '#ffc65b' },
    ],
    true,
  ),
)
const handling = computed(() =>
  cartesian(
    report.value.map((p) => p.label),
    [
      { name: '预警数', values: report.value.map((p) => p.alerts), color: '#ff667c', type: 'bar' },
      { name: '闭环数', values: report.value.map((p) => p.closed), color: '#32d6aa', type: 'bar' },
    ],
  ),
)
const groups = computed(() =>
  comparisonGroups(screen.snapshot, user.currentUser, dimension.value).map((g) => ({
    name: g.name,
    alerts: g.alerts,
    closed: g.closed,
    returned: g.total ? (g.returned / g.total) * 100 : 0,
    late: g.total ? (g.late / g.total) * 100 : 0,
  })),
)
const comparison = computed(() =>
  cartesian(
    groups.value.map((g) => g.name),
    groupMetric.value === 'rates'
      ? [
          {
            name: '归寝率',
            values: groups.value.map((g) => g.returned),
            color: '#32d6aa',
            type: 'bar',
          },
          {
            name: '晚归率',
            values: groups.value.map((g) => g.late),
            color: '#ffc65b',
            type: 'bar',
          },
        ]
      : [
          {
            name: '预警数',
            values: groups.value.map((g) => g.alerts),
            color: '#ff667c',
            type: 'bar',
          },
          {
            name: '闭环数',
            values: groups.value.map((g) => g.closed),
            color: '#32d6aa',
            type: 'bar',
          },
        ],
    groupMetric.value === 'rates',
  ),
)
const source = computed(() =>
  donut(
    Object.entries(stats.value?.source_contribution || {}).map(([name, value], i) => ({
      name,
      value: Number((value * 100).toFixed(1)),
      color: ['#32d6aa', '#3daeea', '#7c85ed', '#ffc65b'][i],
    })),
    '证据构成',
  ),
)
</script>
<template>
  <div class="detail-page">
    <div class="page-title">
      <div>
        <span class="eyebrow">STATISTICAL ANALYSIS / 统计分析</span>
        <h2>归寝与预警处置分析</h2>
      </div>
      <div class="segmented">
        <button
          v-for="(label, key) in { day: '日报', week: '周报', month: '月报' }"
          :key="key"
          :class="{ active: period === key }"
          @click="period = key"
        >
          {{ label }}
        </button>
      </div>
      <aside class="access-summary" aria-labelledby="access-summary-heading">
        <h3 id="access-summary-heading">真实样本概览</h3>
        <p>
          门禁流水 <b>{{ accessSampleSummary.records }}</b> 条 · 覆盖
          <b>{{ accessSampleSummary.people }}</b> 名 · 观察窗口 {{ accessSampleSummary.start }} –
          {{ accessSampleSummary.end }}
        </p>
        <small>此数据为真实脱敏门禁流水，仅用于底层轨迹演示，不参与上层归寝判定。</small>
      </aside>
    </div>
    <p class="panel-note">
      趋势为
      {{
        period === 'day'
          ? '10 月 15 日时段'
          : period === 'week'
            ? '截至 10 月 15 日的近 7 天'
            : '截至 10 月 15 日的近 30 天'
      }}独立模拟统计序列；分组和质量指标取当前模拟快照。
    </p>
    <div v-if="error" class="form-error">{{ error }} <button @click="load">重试</button></div>
    <div class="statistics-grid">
      <section class="screen-panel">
        <div class="panel-heading">
          <h2>归寝 / 晚归趋势</h2>
          <span>比例 %</span>
        </div>
        <StatChart :option="trend" label="选定日报周报月报的归寝和晚归率趋势" />
      </section>
      <section class="screen-panel">
        <div class="panel-heading">
          <h2>预警与闭环处置</h2>
          <span>单位：条</span>
        </div>
        <StatChart :option="handling" label="选定时段预警和闭环数量" />
      </section>
      <section class="screen-panel">
        <div class="panel-heading">
          <h2>分组对比 · 当前快照</h2>
          <select v-model="groupMetric" aria-label="分组指标">
            <option value="rates">归寝 / 晚归率</option>
            <option value="handling">预警 / 处置数量</option>
          </select>
          <select v-model="dimension" aria-label="统计分组">
            <option v-for="option in options" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>
        </div>
        <StatChart
          :option="comparison"
          :label="
            (options.find((o) => o.value === dimension)?.label ?? '') +
            '对比：' +
            groups.map((g) => g.name).join('、')
          "
        />
      </section>
      <section class="screen-panel">
        <div class="panel-heading">
          <h2>各数据源贡献度</h2>
          <span>按证据条数占比</span>
        </div>
        <StatChart :option="source" label="门禁 Wi-Fi 视频 水电的证据条数占比" />
      </section>
    </div>
    <div v-if="stats" class="quality-grid">
      <section
        v-for="item in [
          {
            name: '待定率',
            value: stats.undetermined_rate,
            note: stats.definitions.undetermined_rate,
          },
          {
            name: '误报率',
            value: stats.false_alarm_rate,
            note: stats.definitions.false_alarm_rate,
          },
          {
            name: '漏报率',
            value: stats.missed_alarm_rate,
            note: stats.definitions.missed_alarm_rate,
          },
        ]"
        :key="item.name"
        class="screen-panel quality-card"
      >
        <div>
          <h3>{{ item.name }}</h3>
          <p>{{ item.note }}</p>
          <strong>{{ percent(item.value) }}</strong>
        </div>
        <StatChart
          :option="
            gauge(Number(((item.value || 0) * 100).toFixed(1)), 100, '%', item.name === '待定率')
          "
          :label="item.name + percent(item.value)"
        />
      </section>
    </div>
  </div>
</template>
<style scoped>
.page-title {
  margin-bottom: 8px;
}
.statistics-grid {
  margin-top: 12px;
  row-gap: 12px;
}
.quality-grid {
  margin-top: 12px;
}
.access-summary {
  max-width: 100%;
  padding: 8px 14px;
  border-left: 2px solid #52839e;
  background: #12243a;
}
.access-summary h3,
.access-summary p {
  margin: 0 0 4px;
  font-size: 13px;
}
.access-summary small {
  display: block;
  color: #a9b9ca;
  font-size: 11px;
}
</style>
