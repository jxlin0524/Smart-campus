<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useMobileStore } from '../../store/mobile'
import { appealReasons, maskedId, maskedName } from '../../utils/mobile'
import { stateLabels } from '../../utils/screen'
import { getErrorMessage } from '../../api/request'
import MobileIcon from '../../components/mobile/MobileIcon.vue'
const mobile = useMobileStore()
const formOpen = ref(false),
  historyOpen = ref(false)
const student = computed(() => mobile.snapshot?.students[0])
const appeals = computed(() => mobile.snapshot?.appeals || [])
const pending = computed(() => appeals.value.some((a) => a.status === '待辅导员核实'))
const explanation = {
  A: '本次判定为已归寝。',
  B: '本次记录显示你在楼内，尚未确认到寝。',
  C: '本次记录尚未确认你已回寝，辅导员可进一步核实。',
  D: '当前证据不足，归寝状态仍待核查。',
}
const reason = ref(''),
  description = ref(''),
  acknowledged = ref(false),
  error = ref(''),
  saving = ref(false)
async function submit() {
  saving.value = true
  error.value = ''
  try {
    await mobile.appeal({
      reason: reason.value,
      description: description.value,
      acknowledged: acknowledged.value,
    })
    reason.value = ''
    description.value = ''
    formOpen.value = false
    historyOpen.value = true
    ElMessage.success('申诉已提交，等待辅导员核实')
  } catch (e) {
    error.value = getErrorMessage(e)
  } finally {
    saving.value = false
  }
}
</script>
<template>
  <div v-if="student" class="m-page">
    <section class="m-own-status" :class="'m-own-status-' + student.state">
      <div class="m-section-heading">
        <span>我的归寝状态</span><MobileIcon name="shield" :size="24" />
      </div>
      <div class="m-own-state">
        <span class="m-state-label" :class="'m-state-' + student.state"
          >{{ student.state }} · {{ stateLabels[student.state] }}</span
        >
        <h2>{{ student.alert_level ? student.alert_level + '码' : '待进一步核实' }}</h2>
      </div>
      <p>{{ maskedName(student.name) }} · {{ maskedId(student.student_id) }}</p>
      <p>{{ student.dorm_location }}<br />{{ student.judge_time }}</p>
    </section>
    <div class="m-info-banner">
      {{ explanation[student.state] }}如与实际情况不符，可提交申诉，由辅导员核实。
    </div>
    <el-button
      v-if="!formOpen && !pending"
      class="m-full-button"
      type="primary"
      @click="formOpen = true"
      >提交申诉</el-button
    >
    <button v-if="appeals.length" class="m-link-button" @click="historyOpen = !historyOpen">
      {{ historyOpen ? '收起申诉记录' : '查看申诉进度与结果' }}
    </button>
    <section v-if="formOpen" class="m-card">
      <h3>知情告知</h3>
      <ul class="m-notice-list">
        <li>门禁、Wi-Fi、视频、水电记录用于晚归安全关怀。</li>
        <li>仅展示必要的区域与事件信息，不读取通讯内容。</li>
        <li>系统结果仅为辅助依据，不能单独作为处分依据。</li>
        <li>你可以查看本人状态、提交纠错并收到核实反馈。</li>
      </ul>
    </section>
    <section v-if="formOpen || pending" class="m-card">
      <div class="m-section-heading">
        <h3>申诉 / 纠错</h3>
        <span>辅导员：{{ student.counselor }}</span>
      </div>
      <div v-if="pending" class="m-pending-notice">
        <MobileIcon name="check" :size="28" />
        <h4>申诉已提交，等待核实</h4>
        <p>辅导员反馈后会显示在下方记录中，无需重复提交。</p>
      </div>
      <el-form v-else label-position="top" class="m-appeal-form"
        ><el-form-item label="申诉原因"
          ><el-select v-model="reason" placeholder="请选择原因" aria-label="申诉原因"
            ><el-option
              v-for="r in appealReasons"
              :key="r"
              :value="r"
              :label="r" /></el-select></el-form-item
        ><el-form-item label="情况说明（5–300 字）"
          ><el-input
            v-model="description"
            type="textarea"
            :rows="4"
            maxlength="300"
            show-word-limit
            placeholder="例如：23:10 已回寝，手机没电，室友可协助核实。"
            aria-label="申诉情况说明" /></el-form-item
        ><el-checkbox v-model="acknowledged">我已阅读知情告知，确认说明属实</el-checkbox>
        <p v-if="error" class="m-form-error" role="alert">{{ error }}</p>
        <el-button type="primary" :loading="saving" class="m-full-button" @click="submit"
          >提交申诉</el-button
        ></el-form
      >
    </section>
    <section v-if="historyOpen" class="m-card">
      <div class="m-section-heading">
        <h3>我的申诉记录</h3>
        <button class="m-link-button" @click="mobile.load(false)">刷新结果</button>
      </div>
      <div v-if="!appeals.length" class="m-inline-empty">暂无申诉记录</div>
      <article v-for="appeal in appeals" :key="appeal.id" class="m-appeal-entry">
        <div class="m-section-heading">
          <strong>{{ appeal.reason }}</strong
          ><span class="m-appeal-status" :class="{ done: appeal.status === '核实通过' }">{{
            appeal.status
          }}</span>
        </div>
        <p>{{ appeal.description }}</p>
        <small>{{ appeal.time }} · {{ appeal.id }}</small>
        <div v-if="appeal.reply" class="m-feedback">
          <b>{{ appeal.status === '核实通过' ? '核实通过' : '核实未通过' }}</b>
          <p>{{ appeal.reply }}</p>
          <span v-if="appeal.corrected_state"
            >状态纠正为 {{ stateLabels[appeal.corrected_state] }}</span
          ><small>{{ appeal.review_time }} · {{ appeal.reviewer }}</small>
        </div>
      </article>
    </section>
    <p v-if="formOpen" class="m-bottom-note">
      仅 mock 演示，不产生真实申诉或通知。<br />刷新浏览器会恢复初始数据。
    </p>
  </div>
  <div v-else-if="!mobile.loading" class="m-empty">未找到本人记录，请检查演示身份。</div>
</template>
