<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import RoleSwitcher from '../components/RoleSwitcher.vue'
import AlertPopup from '../components/AlertPopup.vue'
import PrivacyNotice from '../components/PrivacyNotice.vue'
import { useUserStore } from '../store/user'
import { useScreenStore } from '../store/screen'
import { pageGroups } from '../router/pages'
const user = useUserStore()
const screen = useScreenStore()
const route = useRoute()
const router = useRouter()
const now = ref(new Date())
const timer = setInterval(() => (now.value = new Date()), 1000)
const currentTime = computed(() =>
  now.value.toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false }),
)
const links = computed(() =>
  pageGroups[0]!.pages.filter((p) => !p.path.includes(':') && user.hasPermission(p.roles)),
)
watch(
  () => user.currentRole,
  () => screen.load(3),
  { immediate: true },
)
watch(
  () => route.path,
  () => {
    if (route.path !== '/screen/overview' && screen.frame !== 3) void screen.load(3)
  },
)
onBeforeUnmount(() => clearInterval(timer))
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    ElMessage.info('当前环境不支持全屏，可使用浏览器 F11')
  }
}
function back() {
  if (route.path !== '/screen/overview') void router.push('/screen/overview')
  else if (window.history.state.back) router.back()
  else ElMessage.info('已在大屏首页')
}
</script>
<template>
  <div class="screen-app">
    <header class="screen-header">
      <div class="header-side">
        <span class="live-dot"></span>东部校区 · 安全值守<small>静态演示 / MOCK DATA</small>
      </div>
      <div class="screen-brand">
        <h1>宿舍区晚归监测智能系统</h1>
        <span>DORMITORY SAFETY MONITORING</span>
      </div>
      <div class="header-clock">
        {{ currentTime }}
        <div><button @click="fullscreen">全屏</button><button @click="back">← 返回</button></div>
      </div>
    </header>
    <div class="screen-toolbar">
      <nav>
        <RouterLink v-for="link in links" :key="link.path" :to="'/screen/' + link.path">{{
          link.title
        }}</RouterLink>
        <RouterLink to="/mobile">移动端演示</RouterLink>
      </nav>
      <RoleSwitcher />
    </div>
    <div class="screen-context">
      <span
        >●
        {{
          user.currentRole === '学工/校管理员'
            ? '全校汇总 · 个人明细受限'
            : user.currentRole === '宿管'
              ? '责任范围：东1舍'
              : '责任范围：信息工程学院'
        }}</span
      ><span>数据快照 {{ screen.snapshot?.time || '加载中' }} · 50 人虚构样本 · 非实际监测</span>
    </div>
    <main class="screen-main">
      <div v-if="screen.error" class="screen-panel error-state">
        <p>{{ screen.error }}</p>
        <button class="screen-button" @click="screen.load()">重新加载</button>
      </div>
      <RouterView v-else />
      <div v-if="screen.loading" class="loading-line" aria-live="polite">正在载入模拟数据…</div>
    </main>
    <footer class="screen-footer">
      <span><PrivacyNotice compact /></span><span>门禁 / Wi-Fi / 视频 / 水电 · 未连接真实设备</span
      ><AlertPopup />
    </footer>
  </div>
</template>
