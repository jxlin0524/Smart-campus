<script setup lang="ts">
import { maskedName, maskedId } from '../../utils/privacy'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useScreenStore } from '../../store/screen'
import { useUserStore } from '../../store/user'
import { AlertLevel, HandleStatus, Role, State } from '../../types'
import type { ScreenStudent } from '../../types/screen'
import HandleDialog from '../../components/HandleDialog.vue'
import { collegeNames, stateLabels, sop, overdue } from '../../utils/screen'
const route = useRoute(),
  router = useRouter()
const screen = useScreenStore(),
  user = useUserStore()
const college = ref(''),
  building = ref(''),
  counselor = ref(''),
  state = ref(''),
  level = ref(''),
  status = ref(''),
  start = ref(''),
  end = ref('')
const target = ref<ScreenStudent>()
const focused = computed(() => (typeof route.query.student === 'string' ? route.query.student : ''))
const rows = computed(() =>
  (screen.snapshot?.students || [])
    .filter((r) => r.initial_state !== State.A)
    .sort(
      (a, b) =>
        ({ C: 0, B: 1, D: 2, A: 3 })[a.initial_state] - { C: 0, B: 1, D: 2, A: 3 }[b.initial_state],
    )
    .filter(
      (r) =>
        (!focused.value || r.student_id === focused.value) &&
        (!college.value || r.college_id === college.value) &&
        (!building.value || r.building_id === building.value) &&
        (!counselor.value || r.counselor === counselor.value) &&
        (!state.value || r.state === state.value) &&
        (!level.value || r.alert_level === level.value) &&
        (!status.value || (r.handle_status || '待处理') === status.value) &&
        (!start.value || r.triggered_at.slice(11, 16) >= start.value) &&
        (!end.value || r.triggered_at.slice(11, 16) <= end.value),
    ),
)
const colleges = computed(() => [...new Set(screen.anomalies.map((r) => r.college_id))])
const counselors = computed(() => [...new Set(screen.anomalies.map((r) => r.counselor))])
function reset() {
  college.value = ''
  building.value = ''
  counselor.value = ''
  state.value = ''
  level.value = ''
  status.value = ''
  start.value = ''
  end.value = ''
  void router.replace('/screen/alerts')
}
watch(
  () => user.currentRole,
  () => {
    target.value = undefined
    reset()
  },
)
function canHandle(row: ScreenStudent) {
  return (
    row.handle_status !== HandleStatus.Closed &&
    (row.state !== State.D || user.currentRole === Role.DormManager)
  )
}
</script>
<template>
  <div class="detail-page">
    <div class="page-title">
      <div>
        <span class="eyebrow">ALERT OPERATIONS / 闭环处置</span>
        <h2>预警处置工作台</h2>
      </div>
      <div class="inline-metrics">
        <span class="state-C">{{ rows.filter(overdue).length }} 条超过建议响应时间</span
        ><span>模拟核查时钟 23:42</span>
      </div>
    </div>
    <section class="screen-panel filter-panel">
      <label
        >学院<select v-model="college">
          <option value="">全部</option>
          <option v-for="c in colleges" :key="c" :value="c">{{ collegeNames[c] }}</option>
        </select></label
      ><label
        >楼栋<select v-model="building">
          <option value="">全部</option>
          <option v-for="b in screen.snapshot?.buildings" :key="b.id" :value="b.id">
            {{ b.name }}
          </option>
        </select></label
      ><label
        >辅导员<select v-model="counselor">
          <option value="">全部</option>
          <option v-for="c in counselors" :key="c">{{ c }}</option>
        </select></label
      ><label
        >归寝状态<select v-model="state">
          <option value="">全部</option>
          <option v-for="s in [State.C, State.B, State.D]" :key="s" :value="s">
            {{ s }} · {{ stateLabels[s] }}
          </option>
        </select></label
      ><label
        >预警等级<select v-model="level">
          <option value="">全部（含待定）</option>
          <option v-for="l in [AlertLevel.Red, AlertLevel.Yellow]" :key="l">{{ l }}</option>
        </select></label
      ><label
        >处置状态<select v-model="status">
          <option value="">全部</option>
          <option v-for="s in Object.values(HandleStatus)" :key="s">{{ s }}</option>
        </select></label
      ><label>触发时间<input v-model="start" type="time" aria-label="开始时间" /></label
      ><label>至<input v-model="end" type="time" aria-label="结束时间" /></label
      ><button class="screen-button" @click="reset">重置</button>
    </section>
    <p v-if="focused" class="panel-note">
      正在显示推送选中的学生。<button class="text-button" @click="reset">查看全部</button>
    </p>
    <p v-if="start && end && start > end" class="form-error">开始时间不能晚于结束时间。</p>
    <section class="screen-panel alert-table-panel">
      <div class="panel-heading">
        <h2>红码 → 黄码 → 待定核查</h2>
        <span>{{ rows.length }} 条 · D 为核查记录，不是第四种预警等级</span>
      </div>
      <div class="table-scroll">
        <table class="screen-table">
          <thead>
            <tr>
              <th>学生 / 位置</th>
              <th>状态 / 时间</th>
              <th>触发条件与推送对象</th>
              <th>响应与处置要求</th>
              <th>闭环状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.student_id">
              <td>
                <button
                  class="text-button"
                  @click="router.push('/screen/students/' + row.student_id)"
                >
                  {{ maskedName(row.name) }}</button
                ><small>{{ maskedId(row.student_id) }}</small
                ><small>{{ row.dorm_location }}</small
                ><small>{{ collegeNames[row.college_id] }} · {{ row.counselor }}</small>
              </td>
              <td>
                <span class="state-chip" :class="'state-' + row.state"
                  >{{ row.state }} · {{ row.alert_level ? row.alert_level + '码' : '待定' }}</span
                ><small>{{ row.triggered_at }}</small>
              </td>
              <td>
                {{ sop(row.state).reason }}<small>推送：{{ sop(row.state).receivers }}</small>
              </td>
              <td>
                <span :class="{ 'state-C': overdue(row) }"
                  >{{
                    sop(row.state).minutes ? sop(row.state).minutes + ' 分钟内响应' : '当晚滚动核查'
                  }}
                  {{ overdue(row) ? '· 已超时' : '' }}</span
                ><small>{{ sop(row.state).action }}</small
                ><small>闭环：{{ sop(row.state).closure }}</small>
              </td>
              <td>
                {{ row.handle_status || '待处理' }}<small>{{ row.result || '尚无结论' }}</small>
              </td>
              <td>
                <button v-if="canHandle(row)" class="screen-button" @click="target = row">
                  处置回填</button
                ><span v-else class="muted">{{
                  row.handle_status === HandleStatus.Closed ? '已闭环' : '待宿管核查'
                }}</span>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-if="!rows.length && !screen.loading" class="empty-state">当前筛选条件下暂无记录</div>
      </div>
    </section>
    <p class="panel-note">
      时间筛选限定 2026-10-15
      演示夜间；绿码静默留存不进入队列。处置保存在内存，刷新页面恢复初始样本。
    </p>
    <HandleDialog :student="target" @close="target = undefined" />
  </div>
</template>
