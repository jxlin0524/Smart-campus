<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Role, State, HandleStatus } from '../../types'
import type { Appeal } from '../../types/mobile'
import { useUserStore } from '../../store/user'
import { useMobileStore } from '../../store/mobile'
import MobileStudentCard from '../../components/mobile/MobileStudentCard.vue'
import { maskedId, maskedName } from '../../utils/mobile'
import { stateLabels } from '../../utils/screen'
import { getErrorMessage } from '../../api/request'
const user = useUserStore(),
  mobile = useMobileStore(),
  router = useRouter()
const mode = ref(
    useRoute().query.tab === 'appeals' && user.currentRole === Role.Counselor
      ? 'appeals'
      : 'pending',
  ),
  target = ref<Appeal>(),
  approved = ref(true),
  reply = ref(''),
  correctedState = ref<State>(State.A),
  error = ref(''),
  saving = ref(false)
const rows = computed(() =>
  mobile.queue.filter((r) =>
    mode.value === 'closed'
      ? r.handle_status === HandleStatus.Closed
      : mode.value === 'D'
        ? r.state === State.D && r.handle_status !== HandleStatus.Closed
        : r.handle_status !== HandleStatus.Closed,
  ),
)
const appeals = computed(() => mobile.snapshot?.appeals || [])
function openStudent(id: string) {
  void router.push(
    (user.currentRole === Role.DormManager ? '/mobile/verification/' : '/mobile/review/') + id,
  )
}
function open(appeal: Appeal) {
  target.value = appeal
  approved.value = true
  reply.value = ''
  correctedState.value = State.A
  error.value = ''
}
async function review() {
  if (!target.value) return
  saving.value = true
  error.value = ''
  try {
    await mobile.review({
      id: target.value.id,
      approved: approved.value,
      reply: reply.value,
      corrected_state: approved.value ? correctedState.value : undefined,
    })
    target.value = undefined
    ElMessage.success('核实结果已反馈给学生')
  } catch (e) {
    error.value = getErrorMessage(e)
  } finally {
    saving.value = false
  }
}
watch(
  () => user.currentRole,
  () => {
    target.value = undefined
    mode.value = 'pending'
  },
)
</script>
<template>
  <div class="m-page">
    <section class="m-check-banner">
      <span class="m-eyebrow">{{
        user.currentRole === Role.DormManager ? 'DORMITORY CHECK' : 'STUDENT CARE'
      }}</span>
      <h2>
        {{ user.currentRole === Role.DormManager ? '现场核查，逐条确认' : '核实记录，及时反馈' }}
      </h2>
      <p>
        {{ mobile.snapshot?.scope }} ·
        {{
          user.currentRole === Role.DormManager ? '待定学生优先补充现场依据' : '只查看所辖学院学生'
        }}
      </p>
    </section>
    <div class="m-filter-tabs">
      <button :class="{ active: mode === 'pending' }" @click="mode = 'pending'">待核查</button
      ><button
        v-if="user.currentRole === Role.DormManager"
        :class="{ active: mode === 'D' }"
        @click="mode = 'D'"
      >
        持续待定</button
      ><button
        v-if="user.currentRole === Role.Counselor"
        :class="{ active: mode === 'appeals' }"
        @click="mode = 'appeals'"
      >
        申诉审核
        <b v-if="appeals.some((a) => a.status === '待辅导员核实')">{{
          appeals.filter((a) => a.status === '待辅导员核实').length
        }}</b></button
      ><button :class="{ active: mode === 'closed' }" @click="mode = 'closed'">已闭环</button>
    </div>
    <template v-if="mode === 'appeals'"
      ><section v-for="appeal in appeals" :key="appeal.id" class="m-card m-appeal-review">
        <div class="m-section-heading">
          <h3>{{ maskedName(appeal.name) }}</h3>
          <span class="m-appeal-status" :class="{ done: appeal.status === '核实通过' }">{{
            appeal.status
          }}</span>
        </div>
        <small class="m-muted">{{ maskedId(appeal.student_id) }} · {{ appeal.time }}</small>
        <h4>{{ appeal.reason }}</h4>
        <p>{{ appeal.description }}</p>
        <p v-if="appeal.reply" class="m-feedback">核实反馈：{{ appeal.reply }}</p>
        <el-button v-if="appeal.status === '待辅导员核实'" type="primary" @click="open(appeal)"
          >核实并反馈</el-button
        >
      </section>
      <div v-if="!appeals.length" class="m-empty">
        <h3>暂无学生申诉</h3>
        <p>学生提交后，在此进行核实与反馈。</p>
      </div></template
    ><template v-else
      ><div class="m-section-heading">
        <h3>
          {{
            mode === 'D'
              ? '持续待定核查清单'
              : mode === 'closed'
                ? '已完成的核查'
                : '责任范围内核查清单'
          }}
        </h3>
        <span>{{ rows.length }} 条</span>
      </div>
      <p v-if="mode === 'D'" class="m-info-banner">
        待定不等于未归。现场核实后可转码，必须填写原因。
      </p>
      <MobileStudentCard
        v-for="row in rows"
        :key="row.student_id"
        :student="row"
        check-mode
        @select="openStudent"
      />
      <div v-if="!rows.length && !mobile.loading" class="m-empty">
        当前分类暂无核查记录
      </div></template
    ><el-dialog
      :model-value="!!target"
      title="申诉核实与反馈"
      width="343px"
      class="m-dialog"
      align-center
      :close-on-click-modal="false"
      :show-close="!saving"
      @close="target = undefined"
      ><p v-if="target" class="m-dialog-caption">
        {{ maskedName(target.name) }} · {{ target.reason }}
      </p>
      <el-form label-position="top"
        ><el-form-item label="核实结论"
          ><el-radio-group v-model="approved"
            ><el-radio-button :value="true">核实通过</el-radio-button
            ><el-radio-button :value="false">未通过</el-radio-button></el-radio-group
          ></el-form-item
        ><el-form-item v-if="approved" label="核实后纠正为"
          ><el-select v-model="correctedState" aria-label="申诉纠正状态"
            ><el-option
              v-for="s in Object.values(State)"
              :key="s"
              :value="s"
              :label="s + ' · ' + stateLabels[s]" /></el-select></el-form-item
        ><el-form-item label="核实依据与反馈（5–300 字）"
          ><el-input
            v-model="reply"
            type="textarea"
            :rows="4"
            maxlength="300"
            show-word-limit
            aria-label="申诉审核反馈"
            placeholder="说明核查过程及结果，学生可见"
        /></el-form-item>
        <p v-if="error" class="m-form-error" role="alert">{{ error }}</p></el-form
      ><template #footer
        ><el-button :disabled="saving" @click="target = undefined">取消</el-button
        ><el-button type="primary" :loading="saving" @click="review">提交反馈</el-button></template
      ></el-dialog
    >
  </div>
</template>
