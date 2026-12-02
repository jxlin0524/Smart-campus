<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useScreenStore } from '../../store/screen'
import { useUserStore } from '../../store/user'
import { Role } from '../../types'
import AdminOverview from '../../components/workbench/AdminOverview.vue'
import CounselorOverview from '../../components/workbench/CounselorOverview.vue'
import DormOverview from '../../components/workbench/DormOverview.vue'
import HistoryReplay from '../../components/HistoryReplay.vue'
import { percent, stateLabels } from '../../utils/screen'
const screen = useScreenStore()
const user = useUserStore()
const snap = computed(() => screen.snapshot)
const replayOpen = ref(false)
watch(
  () => user.currentRole,
  () => {
    replayOpen.value = false
  },
  { flush: 'sync' },
)
</script>
<template>
  <div v-if="snap" class="overview-grid">
    <section class="screen-panel overview-summary">
      <div class="panel-heading">
        <h2>
          {{
            user.currentRole === Role.Admin
              ? '宿舍楼宇总览'
              : user.currentRole === Role.Counselor
                ? '辅导员工作台'
                : '宿管工作台'
          }}
        </h2>
        <span v-if="user.currentRole === Role.Admin"
          >当前范围 {{ snap.stats.total }} 人 · 归寝率 {{ percent(snap.stats.return_rate) }}</span
        >
        <RouterLink
          v-if="user.currentRole === Role.DormManager"
          class="screen-button"
          to="/mobile/checks"
          >现场记录 / 转码</RouterLink
        >
        <button
          class="screen-button replay-entry"
          aria-haspopup="dialog"
          @click="replayOpen = true"
        >
          历史回放
        </button>
      </div>
      <div v-if="user.currentRole === Role.Admin" class="overview-counts">
        <div>
          <span>待办预警</span><strong>{{ snap.alert_total - snap.closed }} 条</strong>
        </div>
        <div v-for="(label, state) in stateLabels" :key="state">
          <span>{{ state }} · {{ label }}</span
          ><strong :class="'state-' + state">{{ snap.stats.state_counts[state] }} 人</strong>
        </div>
      </div>
    </section>
    <AdminOverview v-if="user.currentRole === Role.Admin" :snapshot="snap" />
    <CounselorOverview v-else-if="user.currentRole === Role.Counselor" :students="snap.students" />
    <DormOverview
      v-else-if="user.currentRole === Role.DormManager"
      :building="snap.buildings.find((b) => b.id === user.currentUser.building_id)"
      :students="snap.students"
    />
    <HistoryReplay v-if="replayOpen" @close="replayOpen = false" />
  </div>
</template>
