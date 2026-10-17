<script setup lang="ts">
import type { BuildingSummary } from '../types/screen'
import { percent } from '../utils/screen'
defineProps<{ building: BuildingSummary }>()
defineEmits<{ select: [id: string] }>()
</script>
<template>
  <button class="building-card" @click="$emit('select', building.id)">
    <div class="building-top">
      <strong>{{ building.name }}</strong
      ><span>{{ building.floors.length }} 层 · {{ building.total }} 人</span>
    </div>
    <div class="building-silhouette" aria-hidden="true">
      <div v-for="floor in 3" :key="floor">
        <i v-for="win in 7" :key="win" :class="{ lit: (win + floor) % 3 !== 0 }" />
      </div>
    </div>
    <div class="building-rate">
      归寝率 <b>{{ percent(building.total ? building.counts.A / building.total : 0) }}</b>
    </div>
    <div class="code-counts">
      <span class="state-A">绿 {{ building.counts.A }}</span
      ><span class="state-B">黄 {{ building.counts.B }}</span
      ><span class="state-C">红 {{ building.counts.C }}</span
      ><span class="state-D">待定 {{ building.counts.D }}</span>
    </div>
  </button>
</template>
