<script setup lang="ts">
import { maskedName } from '../utils/privacy'
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { HandleStatus, Result, Role, State } from '../types'
import type { ScreenStudent } from '../types/screen'
import { useScreenStore } from '../store/screen'
import { useUserStore } from '../store/user'
import { getErrorMessage } from '../api/request'
const props = defineProps<{ student?: ScreenStudent; preset?: Result }>()
const emit = defineEmits<{ close: [] }>()
const screen = useScreenStore()
const user = useUserStore()
const result = ref(Result.Contacted)
const status = ref(HandleStatus.Processing)
const reason = ref('')
const note = ref('')
const newState = ref<State>()
const saving = ref(false)
const error = ref('')
const canChange = computed(() => user.currentRole === Role.DormManager)
watch(
  () => props.student,
  () => {
    result.value = props.preset || Result.Contacted
    status.value = HandleStatus.Processing
    reason.value = ''
    note.value = ''
    newState.value = undefined
    error.value = ''
  },
)
async function submit() {
  if (!props.student) return
  if (!note.value.trim() || (result.value === Result.FalseAlarm && !reason.value)) {
    error.value = '请填写备注；误报必须选择原因。'
    return
  }
  saving.value = true
  error.value = ''
  try {
    await screen.handle({
      student_id: props.student.student_id,
      result: result.value,
      status: status.value,
      note: note.value,
      reason: result.value === Result.FalseAlarm ? reason.value : '',
      new_state: newState.value,
    })
    ElMessage.success('模拟处置已保存，相关视图已更新')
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
    title="预警复核与处置回填"
    width="560px"
    class="screen-dialog"
    :close-on-click-modal="!saving"
    :show-close="!saving"
    :close-on-press-escape="!saving"
    @close="emit('close')"
    ><template v-if="student"
      ><p>{{ maskedName(student.name) }} · {{ student.dorm_location }} · 仅保存至本次演示内存</p>
      <el-form label-position="top"
        ><el-form-item label="处置结论"
          ><el-select v-model="result"
            ><el-option
              v-for="value in Object.values(Result)"
              :key="value"
              :value="value"
              :label="value" /></el-select></el-form-item
        ><el-form-item v-if="result === Result.FalseAlarm" label="误报原因（必填）"
          ><el-select v-model="reason"
            ><el-option
              v-for="value in [
                '设备离线或故障',
                '设备与本人不一致',
                '区域记录偏差',
                '已请假未同步',
                '人工核查确认已归寝',
              ]"
              :key="value"
              :value="value"
              :label="value" /></el-select></el-form-item
        ><el-form-item label="处置状态"
          ><el-radio-group v-model="status"
            ><el-radio-button :value="HandleStatus.Processing">处理中</el-radio-button
            ><el-radio-button :value="HandleStatus.Closed">已闭环</el-radio-button></el-radio-group
          ></el-form-item
        ><el-form-item v-if="canChange" label="核查后转码（可选；D 闭环时必选）"
          ><el-select v-model="newState" clearable placeholder="保留当前状态"
            ><el-option
              v-for="value in Object.values(State)"
              :key="value"
              :label="value"
              :value="value" /></el-select></el-form-item
        ><el-form-item label="处置备注 / 核查依据（必填）"
          ><el-input v-model="note" type="textarea" :rows="3" maxlength="300" show-word-limit
        /></el-form-item>
        <p v-if="error" class="form-error" role="alert">{{ error }}</p>
        <p class="muted">确认“已到位”不会自动转码；归寝状态须由宿管核实后更正。</p></el-form
      ></template
    ><template #footer
      ><el-button :disabled="saving" @click="emit('close')">取消</el-button
      ><el-button type="primary" :loading="saving" @click="submit"
        >保存模拟处置</el-button
      ></template
    ></el-dialog
  >
</template>
