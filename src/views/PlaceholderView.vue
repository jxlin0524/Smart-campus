<script setup lang="ts">
import { useRoute } from 'vue-router'
const route = useRoute()
</script>
<template>
  <section class="route-placeholder" :aria-label="String(route.meta.title)">
    <h1>{{ route.meta.title }}</h1>
    <p>路由占位 · 尚未实现页面内容</p>
  </section>
</template>
