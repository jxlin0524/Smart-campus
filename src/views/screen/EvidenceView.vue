<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useScreenStore } from '../../store/screen'
import { useUserStore } from '../../store/user'
import { HandleStatus, Result, Role, State } from '../../types'
import type { ScreenStudent } from '../../types/screen'
import EvidenceTimeline from '../../components/EvidenceTimeline.vue'
import HandleDialog from '../../components/HandleDialog.vue'
import { stateLabels, percent } from '../../utils/screen'
import { accessTimeline } from '../../mock/accessEvents'
import { maskedName, maskedId, maskPhoneText } from '../../utils/privacy'
const route = useRoute()
const screen = useScreenStore()
const user = useUserStore()
const student = computed(() =>
  screen.snapshot?.students.find((r) => r.student_id === route.params.studentId),
)
const target = ref<ScreenStudent>()
const timeline = computed(() => student.value && accessTimeline(student.value.student_id))
const preset = ref<Result>()
const canHandle = computed(
  () =>
    student.value &&
    student.value.state !== State.A &&
    student.value.handle_status !== HandleStatus.Closed &&
    (student.value.state !== State.D || user.currentRole === Role.DormManager),
)
function handle(result?: Result) {
  preset.value = result
  target.value = student.value
}
watch(
  () => user.currentRole,
  () => (target.value = undefined),
)
</script>
<template>
  <div v-if="student" class="detail-page">
    <div class="page-title">
      <div>
        <span class="eyebrow">EVIDENCE CHAIN / 人工复核</span>
        <h2>
          {{ maskedName(student.name) }} <small>{{ maskedId(student.student_id) }}</small>
        </h2>
      </div>
      <span class="state-chip" :class="'state-' + student.state"
        >{{ student.state }} · {{ stateLabels[student.state] }}</span
      >
    </div>
    <div class="evidence-grid">
      <section class="screen-panel profile-panel">
        <div class="panel-heading"><h2>学生与判定信息</h2></div>
        <dl class="info-list">
          <dt>宿舍位置</dt>
          <dd>{{ student.dorm_location }}</dd>
          <dt>辅导员</dt>
          <dd>{{ student.counselor }}</dd>
          <dt>预警等级</dt>
          <dd>{{ student.alert_level ? student.alert_level + '码' : '未定级' }}</dd>
          <dt>综合置信度</dt>
          <dd class="confidence-big">{{ percent(student.confidence) }}</dd>
          <dt>判定时间</dt>
          <dd>{{ student.judge_time }}</dd>
          <dt>统计时段</dt>
          <dd>{{ student.period }}</dd>
          <dt>规则 / 模型版本</dt>
          <dd>{{ student.version }}</dd>
          <dt>处置状态</dt>
          <dd>
            {{ student.handle_status || (student.state === State.A ? '静默留存' : '待核查') }}
          </dd>
          <dt>处置结论</dt>
          <dd>{{ student.result || '尚无结论' }}</dd>
        </dl>
        <p class="panel-note">（注：真实样本无此结果，置信度为模拟算例）</p>
      </section>
      <section class="screen-panel evidence-main">
        <div class="panel-heading">
          <h2>轨迹证据链</h2>
          <span v-if="timeline?.items.length"
            >演示映射：{{ timeline.personAlias }} · {{ timeline.items.length }} 条门禁流水</span
          >
        </div>
        <EvidenceTimeline v-if="timeline" :items="timeline.items" :notice="timeline.notice" />
        <div class="evidence-action">
          <button v-if="canHandle" class="screen-button primary" @click="handle(Result.Confirmed)">
            一键复核</button
          ><button v-if="canHandle" class="screen-button danger" @click="handle(Result.FalseAlarm)">
            标记误报</button
          ><button v-if="canHandle" class="screen-button" @click="handle()">处置回填</button
          ><span v-if="!canHandle" class="muted">{{
            student.handle_status === HandleStatus.Closed
              ? '本条记录已闭环'
              : student.state === State.A
                ? '绿码静默，无需处置'
                : '待定记录由宿管核查'
          }}</span>
        </div>
        <p class="panel-note">结果仅作安全管理辅助依据，最终认定需人工核实。</p>
      </section>
      <section class="screen-panel history-panel">
        <div class="panel-heading"><h2>状态变更与处置留痕</h2></div>
        <div v-for="(entry, index) in student.history" :key="'h' + index" class="audit-entry">
          <time>{{ entry.time }} · <span class="source-tag">来源：模拟</span></time
          ><strong :class="'state-' + entry.state"
            >{{ entry.state }} · {{ stateLabels[entry.state] }}</strong
          >
          <p>{{ maskPhoneText(entry.reason) }}</p>
        </div>
        <div v-for="(entry, index) in student.audit" :key="'a' + index" class="audit-entry">
          <time
            >{{ entry.time }} · {{ entry.actor }} · <span class="source-tag">来源：模拟</span></time
          ><strong>{{ entry.action }}</strong>
          <p>{{ maskPhoneText(entry.note) }}</p>
        </div>
      </section>
    </div>
    <HandleDialog :student="target" :preset="preset" @close="target = undefined" />
  </div>
  <div v-else-if="!screen.loading" class="screen-panel empty-state">
    学生记录不存在或不在当前责任范围内。<RouterLink to="/screen/overview">返回总览</RouterLink>
  </div>
</template>
