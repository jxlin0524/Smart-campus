import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { Role, type User } from '../types'
const demoUsers: Record<Role, User> = {
  [Role.Admin]: { id: 'admin-demo', name: '演示管理员', role: Role.Admin },
  [Role.Counselor]: {
    id: 'counselor-demo',
    name: '演示辅导员',
    role: Role.Counselor,
    college_id: 'C01',
  },
  [Role.DormManager]: {
    id: 'dorm-demo',
    name: '演示宿管',
    role: Role.DormManager,
    building_id: 'D01',
  },
  [Role.Operations]: { id: 'ops-demo', name: '演示运维', role: Role.Operations },
  [Role.Student]: {
    id: 'student-demo',
    name: '演示学生',
    role: Role.Student,
    student_id: 'MOCK20260003',
  },
}
export const useUserStore = defineStore('user', () => {
  const currentUser = ref<User>({ ...demoUsers[Role.Admin] })
  const currentRole = computed(() => currentUser.value.role)
  function hasPermission(roles?: readonly Role[]) {
    return !roles?.length || roles.includes(currentRole.value)
  }
  let requests = new AbortController()
  const requestSignal = () => requests.signal
  function switchRole(role: Role) {
    if (!Object.values(Role).includes(role)) throw new Error('无效的演示角色')
    requests.abort()
    requests = new AbortController()
    currentUser.value = { ...demoUsers[role] }
  }
  return { currentUser, currentRole, hasPermission, switchRole, requestSignal }
})
