<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { HandleStatus } from '../../types'
import { useMobileStore } from '../../store/mobile'
import MobileStudentCard from '../../components/mobile/MobileStudentCard.vue'
import MobileIcon from '../../components/mobile/MobileIcon.vue'
const mobile = useMobileStore(),
  router = useRouter()
const filter = ref('all')
const pending = computed(() => mobile.queue.filter((r) => r.handle_status !== HandleStatus.Closed))
const rows = computed(() =>
  mobile.queue.filter((r) =>
    filter.value === 'closed'
      ? r.handle_status === HandleStatus.Closed
      : r.handle_status !== HandleStatus.Closed &&
        (filter.value === 'all' || r.state === filter.value),
  ),
)
</script>
<template>
  <div class="m-page">
    <section class="m-hero">
      <div class="m-hero-top">
        <span>东部校区 · 夜间关怀</span><MobileIcon name="shield" :size="24" />
      </div>
      <h2>今晚的安全，及时守护</h2>
      <p>{{ mobile.snapshot?.scope || '责任范围内' }} · 仅可见负责学生</p>
      <div class="m-hero-metrics">
        <div>
          <strong>{{ pending.length }}</strong
          ><span>待跟进记录</span>
        </div>
        <div>
          <strong>{{ pending.filter((r) => r.state === 'C').length }}</strong
          ><span>红码优先核实</span>
        </div>
        <div>
          <strong>{{ pending.filter((r) => r.state === 'D').length }}</strong
          ><span>待定核查</span>
        </div>
      </div>
    </section>
    <div class="m-privacy-strip">
      <MobileIcon name="shield" :size="14" />姓名与学号脱敏 · 全部为模拟数据
    </div>
    <div class="m-filter-tabs">
      <button
        v-for="(title, key) in { all: '全部', C: '红码', B: '黄码', D: '待定', closed: '已闭环' }"
        :key="key"
        :class="{ active: filter === key }"
        @click="filter = key"
      >
        {{ title }}
      </button>
    </div>
    <div class="m-section-heading">
      <h3>{{ filter === 'closed' ? '已闭环记录' : '预警与核查消息' }}</h3>
      <span>{{ rows.length }} 条</span>
    </div>
    <MobileStudentCard
      v-for="row in rows"
      :key="row.student_id"
      :student="row"
      @select="(id) => router.push('/mobile/alerts/' + id)"
    />
    <div v-if="!rows.length && !mobile.loading" class="m-empty">
      <MobileIcon name="check" :size="34" />
      <h3>暂无{{ filter === 'closed' ? '闭环' : '待跟进' }}记录</h3>
      <p>可切换分类查看其他消息。</p>
    </div>
    <p class="m-bottom-note">
      快照 {{ mobile.snapshot?.time }}<br />预警用于安全关怀，最终结论需人工核实。
    </p>
  </div>
</template>
