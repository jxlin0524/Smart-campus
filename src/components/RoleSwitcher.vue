<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '../store/user'
import { roleHome } from '../router/pages'
import { adminHome } from '../utils/admin'
import { Role } from '../types'
const user = useUserStore()
const route = useRoute()
const router = useRouter()
async function changeRole(role: Role) {
  const leavingOperationsHome =
    route.path === '/admin/operations' && user.currentRole === Role.Operations
  user.switchRole(role)
  if (leavingOperationsHome) {
    await router.replace(roleHome(role))
    return
  }
  if (!route.matched.every((record) => user.hasPermission(record.meta.roles)))
    await router.replace(route.path.startsWith('/admin') ? adminHome(role) : roleHome(role))
}
</script>
<template>
  <div class="role-switcher">
    <span>演示角色</span
    ><el-select
      :model-value="user.currentRole"
      aria-label="演示角色"
      @update:model-value="changeRole"
      ><el-option v-for="role in Object.values(Role)" :key="role" :label="role" :value="role"
    /></el-select>
  </div>
</template>
