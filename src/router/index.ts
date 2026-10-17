import { createRouter, createWebHashHistory } from 'vue-router'
import { useUserStore } from '../store/user'
import { pageGroups, roleHome } from './pages'
import type { Role } from '../types'
import { mobileHome } from '../utils/mobile'
import { adminHome } from '../utils/admin'
declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    roles?: Role[]
  }
}
const layouts = [
  () => import('../layouts/BigScreenLayout.vue'),
  () => import('../layouts/MobileLayout.vue'),
  () => import('../layouts/AdminLayout.vue'),
]
const screenViews = [
  () => import('../views/screen/OverviewView.vue'),
  () => import('../views/screen/BuildingView.vue'),
  () => import('../views/screen/EvidenceView.vue'),
  () => import('../views/screen/AlertsView.vue'),
  () => import('../views/screen/StatisticsView.vue'),
  () => import('../views/screen/AcceptanceView.vue'),
]
const mobileViews = {
  messages: () => import('../views/mobile/MessagesView.vue'),
  'alerts/:studentId': () => import('../views/mobile/DetailView.vue'),
  'review/:studentId': () => import('../views/mobile/DetailView.vue'),
  'verification/:studentId': () => import('../views/mobile/DetailView.vue'),
  appeal: () => import('../views/mobile/AppealView.vue'),
  statistics: () => import('../views/mobile/StatisticsView.vue'),
  checks: () => import('../views/mobile/ChecksView.vue'),
  me: () => import('../views/mobile/MyView.vue'),
}
const adminViews = [
  () => import('../views/admin/LedgerView.vue'),
  () => import('../views/admin/RulesView.vue'),
  () => import('../views/admin/RolesView.vue'),
  () => import('../views/admin/OperationsView.vue'),
  () => import('../views/admin/DevicesView.vue'),
]
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/screen/overview' },
    ...pageGroups.map((group, i) => ({
      path: group.path,
      component: layouts[i]!,
      redirect: group.path + '/' + group.pages[0]!.path,
      children: group.pages.map((page, index) => ({
        path: page.path,
        component:
          i === 0
            ? screenViews[index]!
            : i === 1
              ? mobileViews[page.path as keyof typeof mobileViews]
              : adminViews[index]!,
        meta: { title: page.title, roles: page.roles },
      })),
    })),
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior: () => ({ top: 0 }),
})
router.beforeEach((to) => {
  const user = useUserStore()
  if (!to.matched.every((record) => user.hasPermission(record.meta.roles)))
    return to.path.startsWith('/mobile')
      ? mobileHome(user.currentRole)
      : to.path.startsWith('/admin')
        ? adminHome(user.currentRole)
        : roleHome(user.currentRole)
})
