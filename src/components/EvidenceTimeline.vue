<script setup lang="ts">
import type { AccessEvent } from '../mock/accessEvents'
defineProps<{ items: AccessEvent[]; notice: string }>()
</script>
<template>
  <ol v-if="items.length" class="evidence-timeline" aria-label="脱敏门禁流水">
    <li v-for="(item, index) in items" :key="index">
      <time :datetime="item.timestamp">{{ item.time }}</time>
      <div class="evidence-node">
        <div>
          <span class="source-tag">来源：真实脱敏样本</span><strong>{{ item.location }}</strong>
        </div>
      </div>
    </li>
  </ol>
  <p v-if="items.length <= 1" class="timeline-notice" role="status">
    {{ items.length ? '暂无更多门禁记录，等待其他数据源（Wi-Fi/水电）接入' : notice }}
  </p>
</template>
<style scoped>
.timeline-notice {
  margin: 20px 0;
  padding: 18px;
  border: 1px dashed #466579;
  color: #a9b9ca;
  text-align: center;
}
</style>
