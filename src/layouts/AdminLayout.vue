<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { pageGroups } from '../router/pages'
import { useUserStore } from '../store/user'
import { useAdminStore } from '../store/admin'
import RoleSwitcher from '../components/RoleSwitcher.vue'
import PrivacyNotice from '../components/PrivacyNotice.vue'
import { Role } from '../types'
const user = useUserStore(),
  store = useAdminStore(),
  route = useRoute()
const pages = computed(() => pageGroups[2]!.pages.filter((p) => user.hasPermission(p.roles)))
watch(
  () => user.currentRole,
  () => store.load(),
  { immediate: true },
)
</script>
<template>
  <div class="admin-app">
    <aside class="a-sidebar">
      <div class="a-brand">
        <span class="a-brand-icon">宿</span>
        <div>智慧宿舍<small>东部校区 · 管理后台</small></div>
      </div>
      <div class="a-nav-label">工作空间</div>
      <el-menu :default-active="route.path" router
        ><el-menu-item v-for="(page, i) in pages" :key="page.path" :index="'/admin/' + page.path"
          ><span class="a-menu-number">0{{ i + 1 }}</span
          >{{ page.title }}</el-menu-item
        ></el-menu
      >
      <div class="a-sidebar-bottom">
        <span class="a-dot"></span> 演示环境<small
          >全部为模拟数据<br />刷新页面后恢复初始配置</small
        >
      </div>
    </aside>
    <section class="a-shell">
      <header class="a-topbar">
        <span>宿舍区晚归监测智能系统</span>
        <div>
          <RouterLink v-if="user.currentRole !== Role.Operations" to="/screen/overview"
            >大屏端</RouterLink
          ><RouterLink to="/mobile/me">移动端</RouterLink><RoleSwitcher />
        </div>
      </header>
      <main class="a-main">
        <div class="a-page-heading">
          <div>
            <div class="a-breadcrumb">管理后台 / {{ route.meta.title }}</div>
            <h1>{{ route.meta.title }}</h1>
          </div>
          <el-tag type="info" effect="plain">MOCK · 仅前端演示</el-tag>
        </div>
        <el-alert
          v-if="store.error"
          :title="store.error"
          type="error"
          show-icon
          :closable="false"
        />
        <PrivacyNotice />
        <div v-loading="store.loading" class="a-content">
          <RouterView v-if="store.data" :key="user.currentRole" />
        </div>
      </main>
      <footer class="a-footer">东部校区 · 宿舍安全管理 / 配置仅保存在当前浏览器运行内存中</footer>
    </section>
  </div>
</template>
