<script setup lang="ts">
import type { ScreenStudent } from '../types/screen'
import { stateLabels } from '../utils/screen'
import { maskedName } from '../utils/privacy'
defineProps<{ students: ScreenStudent[]; compact?: boolean }>()
defineEmits<{ select: [id: string] }>()
</script>
<template>
  <div class="student-list" :class="{ compact }">
    <button
      v-for="student in students"
      :key="student.student_id"
      class="student-row"
      @click="$emit('select', student.student_id)"
    >
      <span class="state-dot" :class="'bg-' + student.state"></span>
      <div>
        <strong>{{ maskedName(student.name) }}</strong
        ><small>{{ student.dorm_location }}</small>
      </div>
      <span class="student-state" :class="'state-' + student.state"
        >{{ stateLabels[student.state]
        }}<small>{{ student.handle_status || '待核查' }}</small></span
      >
    </button>
    <div v-if="!students.length" class="empty-state">当前范围暂无记录</div>
  </div>
</template>
