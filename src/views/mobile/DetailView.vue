<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Role, State, Result, HandleStatus } from '../../types'
import type { ScreenStudent } from '../../types/screen'
import { useUserStore } from '../../store/user'
import { useMobileStore } from '../../store/mobile'
import { maskedName, maskedId } from '../../utils/mobile'
import { stateLabels, sop, percent } from '../../utils/screen'
import MobileIcon from '../../components/mobile/MobileIcon.vue'
import MobileHandleForm from '../../components/mobile/MobileHandleForm.vue'
import EvidenceTimeline from '../../components/EvidenceTimeline.vue'
import { accessTimeline } from '../../mock/accessEvents'
const route = useRoute(),
  mobile = useMobileStore(),
  user = useUserStore()
const student = computed(() =>
  mobile.snapshot?.students.find((r) => r.student_id === route.params.studentId),
)
const target = ref<ScreenStudent>(),
  preset = ref<Result>()
const timeline = computed(() => student.value && accessTimeline(student.value.student_id))
const canHandle = computed(
  () =>
    student.value &&
    student.value.state !== State.A &&
    student.value.handle_status !== HandleStatus.Closed &&
    (student.value.state !== State.D || user.currentRole === Role.DormManager),
)
function handle(value: Result) {
  preset.value = value
  target.value = student.value
}
watch(
  () => user.currentRole,
  () => (target.value = undefined),
)
async function contact(who: string) {
  await ElMessageBox.alert(
    '这是联系' + who + '的演示占位。未配置真实电话号码，不会发起拨号。',
    '联系' + who,
    { confirmButtonText: '知道了', customClass: 'm-contact-dialog' },
  ).catch(() => {})
}
</script>
<template>
  <div v-if="student" class="m-page">
    <section class="m-detail-status" :class="'m-detail-' + student.state">
      <div>
        <span class="m-state-label" :class="'m-state-' + student.state"
          >{{ student.state }} · {{ stateLabels[student.state] }}</span
        ><span>{{ student.alert_level ? student.alert_level + '码' : '尚未定级' }}</span>
      </div>
      <h2>{{ sop(student.state).reason }}</h2>
      <p>{{ student.judge_time }} · 判定快照</p>
    </section>
    <section class="m-card m-profile-card">
      <div class="m-student-identity">
        <span class="m-avatar">{{ student.name.slice(0, 1) }}</span>
        <div>
          <strong>{{ maskedName(student.name) }}</strong
          ><span>{{ maskedId(student.student_id) }}</span>
        </div>
        <span class="m-muted">已脱敏</span>
      </div>
      <dl class="m-info-list">
        <dt>楼栋宿舍</dt>
        <dd>{{ student.dorm_location }}</dd>
        <dt>辅导员</dt>
        <dd>{{ student.counselor }}</dd>
        <dt>综合置信度</dt>
        <dd>{{ percent(student.confidence) }}</dd>
        <dt>处置进度</dt>
        <dd>{{ student.handle_status || '待核查' }} · {{ student.result || '暂无结论' }}</dd>
      </dl>
      <div class="m-contact-row">
        <button v-for="who in ['学生', '室友', '家长']" :key="who" @click="contact(who)">
          <MobileIcon name="phone" :size="15" />联系{{ who }}
        </button>
      </div>
    </section>
    <section class="m-card">
      <div class="m-section-heading">
        <h3>时间轴证据链</h3>
        <span v-if="timeline">门禁流水 {{ timeline.items.length }} 条</span>
      </div>
      <EvidenceTimeline v-if="timeline" :items="timeline.items" :notice="timeline.notice" />
      <h4>模拟判定证据</h4>
      <ol class="m-evidence-list">
        <li v-for="(item, index) in student.evidence_chain" :key="index">
          <time>{{ item.time }}</time>
          <div>
            <div class="m-evidence-source">
              <span>来源：模拟</span><span>{{ item.source }}</span
              ><span>置信度 {{ percent(item.confidence) }}</span>
            </div>
            <strong>{{ item.event }}</strong>
            <p>{{ item.location }}</p>
          </div>
        </li>
      </ol>
      <p class="m-small-note">证据只提供区域与事件记录，不代表最终事实认定。</p>
    </section>
    <section class="m-card">
      <h3>现场核查与处置记录</h3>
      <div v-if="!student.audit.length" class="m-inline-empty">暂无人工记录，等待责任人核实。</div>
      <div v-for="(entry, index) in student.audit" :key="index" class="m-audit">
        <strong>{{ entry.action }}</strong>
        <p>{{ entry.note }}</p>
        <small>{{ entry.time }} · {{ entry.actor }} · 来源：模拟</small>
      </div>
    </section>
    <section class="m-card">
      <h3>状态变更记录</h3>
      <div v-for="(entry, index) in student.history" :key="index" class="m-audit">
        <span class="m-state-label" :class="'m-state-' + entry.state"
          >{{ entry.state }} · {{ stateLabels[entry.state] }}</span
        >
        <p>{{ entry.reason }}</p>
        <small>{{ entry.time }} · 来源：模拟</small>
      </div>
      <p class="m-small-note">规则 / 模型版本：{{ student.version }}</p>
    </section>
    <section v-if="canHandle" class="m-action-card">
      <h3>{{ user.currentRole === Role.DormManager ? '现场核查与转码' : '一键复核' }}</h3>
      <div class="m-quick-actions">
        <button @click="handle(Result.Confirmed)">确认属实</button
        ><button @click="handle(Result.Contacted)">已联系</button
        ><button @click="handle(Result.Arrived)">已到位</button>
      </div>
      <div class="m-action-row">
        <el-button plain type="danger" @click="handle(Result.FalseAlarm)">标记误报</el-button
        ><el-button type="primary" @click="handle(Result.Contacted)">处置回填</el-button>
      </div>
      <p class="m-small-note">
        {{
          user.currentRole === Role.DormManager
            ? '转码需先现场核实并填写依据。'
            : '已到位不自动改变归寝状态，需宿管核实。'
        }}
      </p>
    </section>
    <p v-else class="m-bottom-note">
      {{
        student.handle_status === HandleStatus.Closed
          ? '本条记录已闭环，仍可回溯证据与处置记录。'
          : student.state === State.D
            ? '待定记录由本楼宿管现场核查。'
            : '已归寝，静默留存。'
      }}
    </p>
    <MobileHandleForm
      :student="target"
      :preset="preset"
      @close="target = undefined"
      @saved="ElMessage.success('模拟处置已保存')"
    />
  </div>
  <div v-else-if="!mobile.loading" class="m-empty">
    <h3>记录不可访问</h3>
    <p>记录不存在，或不在你的责任范围内。</p>
    <RouterLink to="/mobile/messages">返回消息列表</RouterLink>
  </div>
</template>
