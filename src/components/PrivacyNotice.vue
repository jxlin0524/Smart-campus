<script setup lang="ts">
defineProps<{ compact?: boolean }>()
</script>
<template>
  <span class="privacy-notice" :class="{ compact }" role="note"
    >仅限授权使用 · 禁止私自转发截图<span v-if="!compact">及学生信息</span></span
  >
</template>
<style scoped>
.privacy-notice {
  display: block;
  font-size: 12px;
  line-height: 1.6;
  color: #8b6541;
  padding: 9px 12px;
  background: #fff8ed;
  border: 1px solid #f3e2c9;
  border-radius: 5px;
  margin-bottom: 14px;
}
.privacy-notice.compact {
  display: inline;
  color: inherit;
  background: none;
  border: 0;
  padding: 0;
  margin: 0;
  font-size: inherit;
}
</style>
