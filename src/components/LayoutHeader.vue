<script setup lang="ts">
import { computed } from 'vue'
import { useUserStore } from '../store/user'
import { pageGroups } from '../router/pages'
import RoleSwitcher from './RoleSwitcher.vue'
const user = useUserStore()
const links = computed(() =>
  pageGroups.flatMap((group) => {
    const page = group.pages.find((item) => user.hasPermission(item.roles))
    return page ? [{ title: group.title, path: group.path + '/' + page.path }] : []
  }),
)
</script>
<template>
  <header class="layout-header">
    <span>宿舍区晚归监测智能系统 <small>MOCK</small></span
    ><RoleSwitcher />
    <nav aria-label="端切换">
      <RouterLink v-for="link in links" :key="link.path" :to="link.path">{{
        link.title
      }}</RouterLink>
    </nav>
  </header>
</template>
