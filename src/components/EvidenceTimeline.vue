<script setup lang="ts">
import type { EvidenceItem } from '../types'
defineProps<{ items: EvidenceItem[] }>()
</script>
<template>
  <ol class="evidence-timeline">
    <li v-for="(item, index) in items" :key="index">
      <time>{{ item.time }}</time>
      <div class="evidence-node">
        <div>
          <span class="source-tag">{{ item.source }}</span
          ><strong>{{ item.event }}</strong
          ><span class="confidence">置信度 {{ (item.confidence * 100).toFixed(0) }}%</span>
        </div>
        <p>{{ item.location }}</p>
      </div>
    </li>
    <li v-if="!items.length">此时段暂无可用证据</li>
  </ol>
</template>
