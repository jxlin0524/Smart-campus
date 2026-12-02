<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useAdminStore } from '../../store/admin'
import { useUserStore } from '../../store/user'
import { Role, HandleStatus, State } from '../../types'
import type { LedgerRow } from '../../types/admin'
import { csvCell } from '../../utils/admin'
import { stateLabels } from '../../utils/screen'
import { getErrorMessage } from '../../api/request'
const store = useAdminStore(),
  user = useUserStore()
const filter = reactive({
  student: '',
  building: '',
  college: '',
  operator: '',
  dates: [] as string[],
})
const page = ref(1),
  detail = ref<LedgerRow>(),
  exporting = ref(false)
const rows = computed(() =>
  store.data!.ledger.filter(
    (r) =>
      (!filter.student || (r.student + r.student_id).includes(filter.student)) &&
      (!filter.building || r.building === filter.building) &&
      (!filter.college || r.college === filter.college) &&
      (!filter.operator || r.operator.includes(filter.operator)) &&
      (!filter.dates?.length ||
        (r.time.slice(0, 10) >= filter.dates[0]! && r.time.slice(0, 10) <= filter.dates[1]!)),
  ),
)
const paged = computed(() => rows.value.slice((page.value - 1) * 10, page.value * 10))
const closedCount = computed(
  () => store.data!.ledger.filter((r) => r.status === HandleStatus.Closed).length,
)
const pendingCount = computed(
  () => store.data!.ledger.filter((r) => r.status === HandleStatus.Pending).length,
)
watch(filter, () => {
  page.value = 1
})
const buildings = computed(() => [...new Set(store.data!.ledger.map((r) => r.building))])
const colleges = computed(() => [...new Set(store.data!.ledger.map((r) => r.college))])
function reset() {
  Object.assign(filter, { student: '', building: '', college: '', operator: '', dates: [] })
  page.value = 1
}
function statusLabel(row: LedgerRow) {
  return row.status ?? (row.state === State.D ? '待核查' : '静默留存')
}
async function download() {
  exporting.value = true
  try {
    const records = [...rows.value]
    await store.act({ kind: 'export', ids: records.map((r) => r.id) })
    const cells = [
      ['记录号', '学生', '学号/审计对象', '楼栋', '学院', '时间', '状态', '处置人', '结论'],
      ...records.map((r) => [
        r.id,
        r.student,
        r.student_id,
        r.building,
        r.college,
        r.time,
        statusLabel(r),
        r.operator,
        r.result ?? '—',
      ]),
    ]
    const url = URL.createObjectURL(
      new Blob(['\uFEFF' + cells.map((r) => r.map(csvCell).join(',')).join('\r\n')], {
        type: 'text/csv;charset=utf-8',
      }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = '脱敏电子台账.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    ElMessage.success('已导出筛选范围内的脱敏记录，并留存操作日志')
  } catch (e) {
    ElMessage.error(getErrorMessage(e))
  } finally {
    exporting.value = false
  }
}
</script>
<template>
  <div class="a-metrics">
    <div class="a-metric">
      <span>可见台账</span><strong>{{ store.data!.ledger.length }}</strong
      ><small>当前角色授权范围</small>
    </div>
    <div class="a-metric">
      <span>已闭环</span><strong>{{ closedCount }}</strong
      ><small>同步大屏与移动端处置</small>
    </div>
    <div class="a-metric">
      <span>待处理</span><strong>{{ pendingCount }}</strong
      ><small>预警处置待回填</small>
    </div>
    <div class="a-metric">
      <span>审计模式</span
      ><strong style="font-size: 22px">{{
        user.currentRole === Role.Admin ? '脱敏审计' : '辖区可见'
      }}</strong
      ><small>所有记录均为模拟数据</small>
    </div>
  </div>
  <section class="a-card">
    <div class="a-card-head">
      <div>
        <h2>全流程电子台账</h2>
        <p class="a-muted">预警 → 推送 → 核实 → 干预 → 结论。未发生的动作不生成记录。</p>
      </div>
      <el-button
        v-if="user.currentRole === Role.Admin"
        type="primary"
        :disabled="!rows.length"
        :loading="exporting"
        @click="download"
        >导出筛选结果</el-button
      ><el-tag v-else type="info">当前角色不可导出</el-tag>
    </div>
    <el-alert
      v-if="user.currentRole === Role.Admin"
      title="管理员仅查看脱敏审计信息，个人处置备注已隐藏。"
      type="info"
      :closable="false"
      show-icon
    />
    <div class="a-filters" @change="page = 1">
      <el-input
        v-model="filter.student"
        clearable
        placeholder="学生 / 学号 / 审计对象"
        aria-label="学生筛选"
      />
      <el-select v-model="filter.building" clearable placeholder="全部楼栋"
        ><el-option v-for="v in buildings" :key="v" :value="v"
      /></el-select>
      <el-select v-model="filter.college" clearable placeholder="全部学院"
        ><el-option v-for="v in colleges" :key="v" :value="v"
      /></el-select>
      <el-input v-model="filter.operator" clearable placeholder="处置人" />
      <el-date-picker
        v-model="filter.dates"
        type="daterange"
        value-format="YYYY-MM-DD"
        start-placeholder="开始日期"
        end-placeholder="结束日期"
      />
      <el-button @click="reset">重置</el-button>
    </div>
    <el-table :data="paged" stripe empty-text="当前筛选条件下暂无记录">
      <el-table-column prop="id" label="记录编号" width="100" />
      <el-table-column label="学生 / 学号" min-width="155"
        ><template #default="{ row }"
          ><div>{{ row.student }}</div>
          <small class="a-muted">{{ row.student_id }}</small></template
        ></el-table-column
      >
      <el-table-column prop="building" label="楼栋" width="75" /><el-table-column
        prop="college"
        label="学院"
        min-width="130"
      />
      <el-table-column label="归寝状态" min-width="145"
        ><template #default="{ row }"
          >{{ row.state }} · {{ stateLabels[row.state as keyof typeof stateLabels] }}</template
        ></el-table-column
      >
      <el-table-column label="预警" width="65"
        ><template #default="{ row }"
          ><el-tag
            :type="
              row.level === '红'
                ? 'danger'
                : row.level === '黄'
                  ? 'warning'
                  : row.level === '绿'
                    ? 'success'
                    : 'info'
            "
            size="small"
            >{{ row.level ?? '待定' }}</el-tag
          ></template
        ></el-table-column
      >
      <el-table-column label="处置状态" width="100"
        ><template #default="{ row }">{{ statusLabel(row) }}</template></el-table-column
      >
      <el-table-column prop="operator" label="处置人" min-width="120" />
      <el-table-column prop="time" label="生成时间" width="165" />
      <el-table-column label="操作" fixed="right" width="80"
        ><template #default="{ row }"
          ><el-button link type="primary" @click="detail = row">详情</el-button></template
        ></el-table-column
      >
    </el-table>
    <div class="a-pager">
      <el-pagination
        v-model:current-page="page"
        :total="rows.length"
        :page-size="10"
        layout="total, prev, pager, next"
      />
    </div>
  </section>
  <el-dialog
    :model-value="!!detail"
    title="台账详情 · 全流程审计"
    width="680px"
    @close="detail = undefined"
  >
    <template v-if="detail"
      ><el-descriptions :column="2" border
        ><el-descriptions-item label="学生">{{ detail.student }}</el-descriptions-item
        ><el-descriptions-item label="对象">{{ detail.student_id }}</el-descriptions-item
        ><el-descriptions-item label="处置状态">{{ statusLabel(detail) }}</el-descriptions-item
        ><el-descriptions-item label="结论">{{
          detail.result ?? '尚无结论'
        }}</el-descriptions-item></el-descriptions
      >
      <el-timeline style="margin-top: 26px"
        ><el-timeline-item
          v-for="(event, i) in detail.events"
          :key="i"
          :timestamp="event.time + ' · 来源：模拟'"
          placement="top"
          ><strong>{{ event.action }}</strong>
          <div class="a-timeline-note">{{ event.actor }} · {{ event.note }}</div></el-timeline-item
        ></el-timeline
      >
    </template>
  </el-dialog>
</template>
