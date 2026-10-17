<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Role } from '../types'
import { useUserStore } from '../store/user'
import { useMobileStore } from '../store/mobile'
import { mobileHome } from '../utils/mobile'
import MobileIcon from '../components/mobile/MobileIcon.vue'
import PrivacyNotice from '../components/PrivacyNotice.vue'
const route = useRoute(),
  router = useRouter(),
  user = useUserStore(),
  mobile = useMobileStore()
const main = ref<HTMLElement>()
const tabs = computed(() =>
  user.currentRole === Role.Student
    ? [
        { title: '申诉', path: '/mobile/appeal', icon: 'shield' },
        { title: '我的', path: '/mobile/me', icon: 'user' },
      ]
    : user.currentRole === Role.Admin
      ? [
          { title: '统计', path: '/mobile/statistics', icon: 'chart' },
          { title: '我的', path: '/mobile/me', icon: 'user' },
        ]
      : user.currentRole === Role.Operations
        ? [{ title: '我的', path: '/mobile/me', icon: 'user' }]
        : [
            { title: '消息', path: '/mobile/messages', icon: 'message' },
            { title: '核查', path: '/mobile/checks', icon: 'check' },
            { title: '我的', path: '/mobile/me', icon: 'user' },
          ],
)
function active(path: string) {
  if (path === '/mobile/messages')
    return route.path.includes('/mobile/alerts') || route.path === path
  if (path === '/mobile/checks') return /checks|verification|review/.test(route.path)
  return route.path === path
}
async function changeRole(role: Role) {
  user.switchRole(role)
  await router.replace(mobileHome(role))
}
function back() {
  if (route.path !== mobileHome(user.currentRole)) void router.push(mobileHome(user.currentRole))
  else if ([Role.Admin, Role.Counselor, Role.DormManager].includes(user.currentRole))
    void router.push('/screen/overview')
  else void router.push('/mobile/me')
}
watch(
  () => user.currentRole,
  () => mobile.load(),
  { immediate: true },
)
watch(
  () => route.path,
  () => main.value?.scrollTo({ top: 0 }),
)
const timer = setInterval(() => {
  if (!mobile.loading) void mobile.load(false)
}, 20000)
onBeforeUnmount(() => clearInterval(timer))
</script>
<template>
  <div class="mobile-app">
    <header class="m-navbar">
      <button aria-label="返回" @click="back"><MobileIcon name="back" /></button>
      <h1>{{ route.meta.title }}</h1>
      <span class="m-mock-badge">演示</span>
    </header>
    <div class="m-rolebar">
      <span>当前身份</span
      ><el-select
        :model-value="user.currentRole"
        aria-label="移动端演示角色"
        size="small"
        @update:model-value="changeRole"
        ><el-option v-for="role in Object.values(Role)" :key="role" :value="role" :label="role"
      /></el-select>
    </div>
    <main ref="main" class="m-main">
      <PrivacyNotice v-if="user.currentRole !== Role.Student" />
      <div v-if="mobile.error" class="m-empty">
        <p>{{ mobile.error }}</p>
        <el-button @click="mobile.load()">重试</el-button>
      </div>
      <RouterView v-else />
      <div v-if="mobile.loading && !mobile.snapshot" class="m-empty" role="status">
        正在加载模拟记录…
      </div>
    </main>
    <nav class="m-tabbar" aria-label="移动端底部导航">
      <RouterLink
        v-for="tab in tabs"
        :key="tab.path"
        :to="tab.path"
        :class="{ active: active(tab.path) }"
        ><MobileIcon :name="tab.icon" /><span>{{ tab.title }}</span
        ><i
          v-if="
            tab.title === '核查' &&
            mobile.snapshot?.appeals.some((a) => a.status === '待辅导员核实')
          "
          class="m-notice-dot"
        ></i
      ></RouterLink>
    </nav>
  </div>
</template>
