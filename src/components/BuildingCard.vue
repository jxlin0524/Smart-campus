<script setup lang="ts">
import type { BuildingSummary } from '../types/screen'
defineProps<{ building: BuildingSummary; overdueCount?: number }>()
defineEmits<{ select: [id: string] }>()
</script>
<template>
  <button class="building-card" @click="$emit('select', building.id)">
    <div class="building-top">
      <strong>{{ building.name }}</strong
      ><span>{{ building.floors.length }} 层 · {{ building.total }} 人</span>
    </div>
    <div class="code-counts">
      <span class="state-A">A 已归寝 {{ building.counts.A }}</span
      ><span class="state-B">B 楼内未归寝 {{ building.counts.B }}</span
      ><span class="state-C">C 未归 {{ building.counts.C }}</span
      ><span class="state-D">D 待定 {{ building.counts.D }}</span>
    </div>
    <small
      ><span v-if="overdueCount !== undefined">超时未响应 {{ overdueCount }} 条 · </span>已闭环
      {{ building.closed }} / {{ building.alert_total }} 条预警</small
    >
  </button>
</template>
