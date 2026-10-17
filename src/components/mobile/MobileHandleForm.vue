<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { HandleStatus, Result, Role, State } from '../../types'
import type { ScreenStudent } from '../../types/screen'
import { useMobileStore } from '../../store/mobile'
import { useUserStore } from '../../store/user'
import { getErrorMessage } from '../../api/request'
import { stateLabels } from '../../utils/screen'
import { maskedName } from '../../utils/mobile'
const props = defineProps<{ student?: ScreenStudent; preset?: Result }>()
const emit = defineEmits<{ close: []; saved: [] }>()
const mobile = useMobileStore(),
  user = useUserStore()
const result = ref(Result.Contacted),
  status = ref(HandleStatus.Processing)
const reason = ref(''),
  note = ref(''),
  nextState = ref<State>(),
  error = ref(''),
  saving = ref(false)
const canConvert = computed(() => user.currentRole === Role.DormManager)
watch(
  () => props.student,
  () => {
    result.value = props.preset || Result.Contacted
    status.value = HandleStatus.Processing
    reason.value = ''
    note.value = ''
    nextState.value = undefined
    error.value = ''
  },
)
async function save() {
  if (!props.student) return
  if (!note.value.trim()) {
    error.value = '请填写现场情况或处置备注'
    return
  }
  if (result.value === Result.FalseAlarm && !reason.value) {
    error.value = '请选择误报原因'
    return
  }
  saving.value = true
  error.value = ''
  try {
    await mobile.handle({
      student_id: props.student.student_id,
      result: result.value,
      status: status.value,
      note: note.value,
      reason: result.value === Result.FalseAlarm ? reason.value : '',
      new_state: nextState.value,
    })
    emit('saved')
    emit('close')
  } catch (e) {
    error.value = getErrorMessage(e)
  } finally {
    saving.value = false
  }
}
</script>
<template>
  <el-dialog
    :model-value="!!student"
    title="复核与处置回填"
    width="343px"
    class="m-dialog"
    align-center
    :close-on-click-modal="false"
    :show-close="!saving"
    :close-on-press-escape="!saving"
    @close="emit('close')"
    ><p v-if="student" class="m-dialog-caption">
      {{ maskedName(student.name) }} · {{ student.dorm_location }}
    </p>
    <el-form label-position="top"
      ><el-form-item label="处置结论"
        ><el-select v-model="result" aria-label="处置结论"
          ><el-option
            v-for="r in Object.values(Result)"
            :key="r"
            :label="r"
            :value="r" /></el-select></el-form-item
      ><el-form-item v-if="result === Result.FalseAlarm" label="误报原因（必填）"
        ><el-select v-model="reason" aria-label="误报原因"
          ><el-option
            v-for="r in [
              '设备故障',
              '设备与本人不一致',
              '区域记录偏差',
              '请假未同步',
              '现场确认已归寝',
            ]"
            :key="r"
            :label="r"
            :value="r" /></el-select></el-form-item
      ><el-form-item label="处置进度"
        ><el-radio-group v-model="status"
          ><el-radio-button :value="HandleStatus.Processing">处理中</el-radio-button
          ><el-radio-button :value="HandleStatus.Closed">已闭环</el-radio-button></el-radio-group
        ></el-form-item
      ><el-form-item v-if="canConvert" label="核实后转码（可选）"
        ><el-select v-model="nextState" clearable aria-label="核实后状态" placeholder="保留当前状态"
          ><el-option
            v-for="s in Object.values(State)"
            :key="s"
            :value="s"
            :label="s + ' · ' + stateLabels[s]" /></el-select
        ><small class="m-field-hint">待定核查闭环前须选择状态，并记录依据。</small></el-form-item
      ><el-form-item label="现场记录 / 处置备注（必填）"
        ><el-input
          v-model="note"
          type="textarea"
          :rows="3"
          maxlength="300"
          show-word-limit
          placeholder="记录联系情况、核查地点和确认依据"
          aria-label="处置备注"
      /></el-form-item>
      <p v-if="error" class="m-form-error" role="alert">{{ error }}</p></el-form
    ><template #footer
      ><el-button :disabled="saving" @click="emit('close')">取消</el-button
      ><el-button type="primary" :loading="saving" @click="save">保存模拟记录</el-button></template
    ></el-dialog
  >
</template>
