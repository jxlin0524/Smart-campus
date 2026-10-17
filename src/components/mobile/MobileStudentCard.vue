<script setup lang="ts">
import type { ScreenStudent } from '../../types/screen'
import { maskedName, maskedId } from '../../utils/mobile'
import { sop } from '../../utils/screen'
import MobileIcon from './MobileIcon.vue'
defineProps<{ student: ScreenStudent; checkMode?: boolean }>()
defineEmits<{ select: [id: string] }>()
</script>
<template>
  <button
    class="m-student-card"
    :class="'m-card-' + student.state"
    @click="$emit('select', student.student_id)"
  >
    <div class="m-card-head">
      <span class="m-state-label" :class="'m-state-' + student.state">{{
        student.state === 'C'
          ? '红码 · 优先核实'
          : student.state === 'B'
            ? '黄码 · 关怀提醒'
            : student.state === 'D'
              ? '待定 · 持续核查'
              : '绿码 · 已归寝'
      }}</span
      ><time>{{ student.triggered_at.slice(11, 16) }}</time>
    </div>
    <div class="m-student-identity">
      <span class="m-avatar" :class="'m-avatar-' + student.state">{{
        student.name.slice(0, 1)
      }}</span>
      <div>
        <strong>{{ maskedName(student.name) }}</strong
        ><span>{{ maskedId(student.student_id) }}</span>
      </div>
      <MobileIcon name="arrow" :size="16" />
    </div>
    <div class="m-room">{{ student.dorm_location }}</div>
    <p>{{ sop(student.state).reason }}</p>
    <div class="m-card-foot">
      <span>{{ student.handle_status || '待现场核查' }}</span
      ><span>{{ checkMode ? '核查与记录' : '查看详情' }} →</span>
    </div>
  </button>
</template>
