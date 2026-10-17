<script setup lang="ts">
import { computed } from 'vue'
import { useUserStore } from '../../store/user'
import { useMobileStore } from '../../store/mobile'
import { Role } from '../../types'
import MobileIcon from '../../components/mobile/MobileIcon.vue'
const user = useUserStore(),
  mobile = useMobileStore()
const canStats = computed(() =>
  [Role.Admin, Role.Counselor, Role.DormManager].includes(user.currentRole),
)
</script>
<template>
  <div class="m-page">
    <section class="m-my-profile">
      <span class="m-my-avatar"><MobileIcon name="user" :size="30" /></span>
      <h2>{{ user.currentUser.name }}</h2>
      <p>{{ user.currentRole }}</p>
      <span>{{ mobile.snapshot?.scope }}</span>
    </section>
    <section class="m-card m-menu-card">
      <RouterLink v-if="canStats" to="/mobile/statistics"
        ><span><MobileIcon name="chart" />轻量统计</span
        ><MobileIcon name="arrow" :size="16" /></RouterLink
      ><RouterLink v-if="user.currentRole === Role.Student" to="/mobile/appeal"
        ><span><MobileIcon name="shield" />本人状态与申诉</span
        ><MobileIcon name="arrow" :size="16" /></RouterLink
      ><RouterLink
        v-if="[Role.Counselor, Role.DormManager].includes(user.currentRole)"
        to="/mobile/checks"
        ><span><MobileIcon name="check" />我的核查任务</span
        ><MobileIcon name="arrow" :size="16" /></RouterLink
      ><RouterLink v-if="canStats" to="/screen/overview"
        ><span><MobileIcon name="chart" />大屏端演示</span><MobileIcon name="arrow" :size="16"
      /></RouterLink>
    </section>
    <section class="m-card">
      <h3>数据与权限说明</h3>
      <ul class="m-notice-list">
        <li>当前为静态 mock 演示，未连接企业微信、钉钉或真实业务系统。</li>
        <li>消息与核查按学院、楼栋或本人范围过滤。</li>
        <li>姓名和学号默认脱敏，不支持导出。</li>
        <li>禁止私自转发截图及学生信息；仅限本人职责范围内使用。</li>
        <li v-if="user.currentRole === Role.Operations">
          运维仅可访问系统运行与设备数据，不获取学生明细。涉及身份信息时应采用张*、138****1234等脱敏形式。
        </li>
        <li>联系方式均为占位，不发起真实拨号。</li>
        <li>提交记录保存在本次内存中，刷新页面恢复初始样本。</li>
      </ul>
    </section>
    <p class="m-bottom-note">宿舍区晚归监测智能系统<br />东部校区 · 关怀每一位晚归同学</p>
  </div>
</template>
