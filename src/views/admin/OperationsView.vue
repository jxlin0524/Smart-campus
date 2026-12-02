<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import type { EChartsOption } from 'echarts'
import { Role } from '../../types'
import { useUserStore } from '../../store/user'
import { useAdminStore } from '../../store/admin'
import type { AdminAction } from '../../types/admin'
import { getErrorMessage } from '../../api/request'
import StatChart from '../../components/StatChart.vue'
const store = useAdminStore(),
  busy = ref(false)
const pending = computed(() => store.data!.monitors.filter((a) => a.status !== '已恢复'))
const user = useUserStore()
const incidents = computed(() =>
  pending.value.filter((a) => a.type === '接口中断' || a.type === '边缘盒子离线'),
)
const feeds = computed(() =>
  store.data!.monitors.filter((a) =>
    ['接口中断', '数据延迟', '消费积压', '回写失败'].includes(a.type),
  ),
)
const points = computed(() =>
  [...store.data!.devices].sort((a, b) => Number(a.online) - Number(b.online)).slice(0, 5),
)
const chart: EChartsOption = {
  color: ['#2563eb'],
  tooltip: { trigger: 'axis', valueFormatter: (v) => v + '%' },
  grid: { left: 48, right: 20, bottom: 28, top: 24 },
  xAxis: {
    type: 'category',
    data: ['10/09', '10/10', '10/11', '10/12', '10/13', '10/14', '10/15'],
    axisLine: { lineStyle: { color: '#dbe2ec' } },
    axisLabel: { color: '#8090a5' },
  },
  yAxis: {
    type: 'value',
    min: 99,
    max: 100,
    axisLabel: { formatter: '{value}%' },
    splitLine: { lineStyle: { color: '#eef2f6' } },
  },
  series: [
    {
      name: '系统可用性（模拟）',
      type: 'line',
      smooth: true,
      data: [99.97, 99.95, 99.88, 99.99, 99.92, 99.98, 99.96],
      areaStyle: { color: '#edf3ff' },
      markLine: {
        silent: true,
        symbol: 'none',
        label: { position: 'insideEndTop', formatter: '目标 99.5%' },
        data: [{ yAxis: 99.5, name: '目标' }],
      },
    },
  ],
}
async function act(input: AdminAction) {
  busy.value = true
  try {
    await store.act(input)
    ElMessage.success('模拟操作完成，已记录审计日志')
  } catch (e) {
    ElMessage.error(getErrorMessage(e))
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <div v-if="user.currentRole === Role.Operations" class="ops-home">
    <section class="a-card">
      <h2>当前中断 / 离线告警</h2>
      <div v-for="a in incidents" :key="a.id">
        <h3>{{ a.device }}</h3>
        <p>{{ a.type }} · {{ a.time }} · {{ a.status }}</p>
        <el-button
          :disabled="busy"
          @click="act({ kind: a.status === '死信队列' ? 'replay' : 'retry', id: a.id })"
          >{{ a.status === '死信队列' ? '重放死信' : '模拟重试周期' }}</el-button
        >
      </div>
      <p v-if="!incidents.length">暂无中断或离线告警</p>
    </section>
    <section class="a-card">
      <h2>数据源健康状态</h2>
      <p v-for="a in feeds" :key="a.id">
        {{ a.device }} · {{ a.status === '已恢复' ? '已恢复' : a.type }} · 待处理 {{ a.backlog }} 条
      </p>
    </section>
    <section class="a-card">
      <h2>设备点位记录</h2>
      <p v-for="d in points" :key="d.id">
        {{ d.building }} / {{ d.floor }}F · {{ d.name }} · {{ d.online ? '在线' : '离线' }}
      </p>
      <RouterLink to="/admin/devices">查看设备台账 →</RouterLink>
    </section>
  </div>
  <div class="a-metrics">
    <div class="a-metric">
      <span>系统可用性 · 近 7 日</span><strong>99.95<small>%</small></strong
      ><small>模拟样本均值 / 目标 ≥99.5%</small>
    </div>
    <div class="a-metric">
      <span>待恢复告警</span><strong>{{ pending.length }}</strong
      ><small>接口、链路与边缘设备</small>
    </div>
    <div class="a-metric">
      <span>消费积压 / 待处理</span><strong>{{ pending.reduce((n, a) => n + a.backlog, 0) }}</strong
      ><small>条模拟事件</small>
    </div>
    <div class="a-metric">
      <span>死信队列</span
      ><strong>{{ store.data!.monitors.filter((a) => a.status === '死信队列').length }}</strong
      ><small>达到重试上限后人工重放</small>
    </div>
  </div>
  <section class="a-card">
    <div class="a-card-head">
      <div>
        <h2>运行告警与故障处置</h2>
        <p class="a-muted">
          模拟自动重试策略：最多 3 次。接口中断连续失败转死信，其余告警一次重试恢复。
        </p>
      </div>
      <el-tag type="warning" effect="plain">仅模拟执行</el-tag>
    </div>
    <el-table :data="store.data!.monitors"
      ><el-table-column prop="id" label="告警号" width="100" /><el-table-column
        prop="type"
        label="告警类型"
        width="140"
      /><el-table-column prop="device" label="服务 / 设备" min-width="180" /><el-table-column
        label="级别"
        width="85"
        ><template #default="{ row }"
          ><el-tag :type="row.severity === '严重' ? 'danger' : 'warning'" size="small">{{
            row.severity
          }}</el-tag></template
        ></el-table-column
      ><el-table-column prop="status" label="当前状态" width="105" /><el-table-column
        prop="retries"
        label="执行次数"
        width="85"
      /><el-table-column prop="backlog" label="待处理条数" width="100" /><el-table-column
        label="处置"
        width="145"
        fixed="right"
        ><template #default="{ row }"
          ><el-button
            v-if="row.status !== '已恢复'"
            link
            type="primary"
            :disabled="busy"
            @click="act({ kind: row.status === '死信队列' ? 'replay' : 'retry', id: row.id })"
            >{{ row.status === '死信队列' ? '重放死信' : '模拟重试周期' }}</el-button
          ><el-tag v-else type="success" size="small">已恢复</el-tag></template
        ></el-table-column
      ></el-table
    >
    <p class="a-muted">重试恢复仅影响本表模拟服务状态；设备台账在线状态由设备维护单独核实。</p>
  </section>
  <div class="a-split">
    <section class="a-card">
      <h2>系统可用性</h2>
      <p class="a-muted">固定模拟历史样本 · 不受当前模拟操作影响</p>
      <div class="a-chart"><StatChart :option="chart" label="近七日系统可用性趋势" /></div>
    </section>
    <section class="a-card">
      <h2>中台 / 结果表对账</h2>
      <p class="a-muted">
        策略：每 15 分钟（演示中手动触发周期）<br />最近对账：{{ store.data!.reconciliation.time }}
      </p>
      <el-descriptions :column="2" border
        ><el-descriptions-item label="漏数"
          >{{ store.data!.reconciliation.missing }} 条</el-descriptions-item
        ><el-descriptions-item label="错数"
          >{{ store.data!.reconciliation.wrong }} 条</el-descriptions-item
        ><el-descriptions-item label="已补偿"
          >{{ store.data!.reconciliation.compensated }} 条</el-descriptions-item
        ><el-descriptions-item label="对账次数">{{
          store.data!.reconciliation.runs
        }}</el-descriptions-item></el-descriptions
      >
      <div class="a-actions" style="margin-top: 20px">
        <el-button :disabled="busy" @click="act({ kind: 'reconcile' })">执行模拟对账</el-button
        ><el-button
          type="primary"
          :disabled="
            busy || (!store.data!.reconciliation.missing && !store.data!.reconciliation.wrong)
          "
          @click="act({ kind: 'compensate' })"
          >补偿漏数 / 错数</el-button
        >
      </div>
      <p class="a-muted">补偿后差异清零；再次对账不会重新生成已补偿数据。</p>
    </section>
  </div>
</template>

<style scoped>
.ops-home {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(245px, 100%), 1fr));
  gap: 16px;
}
.ops-home h3,
.ops-home p {
  font-size: 13px;
}
.ops-home p {
  color: #526478;
}
.ops-home a {
  color: #2563eb;
}
</style>
