<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useScreenStore } from '../../store/screen'
import { useUserStore } from '../../store/user'
import { Role } from '../../types'
import BuildingCard from '../../components/BuildingCard.vue'
import StudentList from '../../components/StudentList.vue'
import StatChart from '../../components/StatChart.vue'
import { stateDonut, cartesian } from '../../utils/charts'
import { percent, stateLabels, frameTimes } from '../../utils/screen'
const screen = useScreenStore()
const user = useUserStore()
const router = useRouter()
const snap = computed(() => screen.snapshot)
const distribution = computed(() =>
  stateDonut(
    snap.value?.stats.state_counts || { A: 0, B: 0, C: 0, D: 0 },
    percent(snap.value?.stats.return_rate || 0),
  ),
)
const buildingChart = computed(() =>
  cartesian(snap.value?.buildings.map((b) => b.name) || [], [
    {
      name: '已归寝',
      color: '#32d6aa',
      type: 'bar',
      values: snap.value?.buildings.map((b) => b.counts.A) || [],
    },
    {
      name: '未归',
      color: '#ff667c',
      type: 'bar',
      values: snap.value?.buildings.map((b) => b.counts.C) || [],
    },
  ]),
)
const playing = ref(false)
let timer: ReturnType<typeof setInterval> | undefined
function stop() {
  playing.value = false
  clearInterval(timer)
}
function play() {
  if (playing.value) {
    stop()
    return
  }
  playing.value = true
  void screen.load(0)
  timer = setInterval(() => {
    if (screen.loading) return
    if (screen.frame >= 3) stop()
    else void screen.load(screen.frame + 1)
  }, 2500)
}
function selectFrame(frame: number) {
  stop()
  void screen.load(frame)
}
onBeforeUnmount(stop)
</script>
<template>
  <div v-if="snap" class="overview-grid">
    <section class="screen-panel overview-summary">
      <div class="panel-heading">
        <h2>归寝态势总览</h2>
        <span>当前授权范围</span>
      </div>
      <StatChart :option="distribution" label="四种归寝状态占比" class="overview-donut" />
      <div class="metric-grid">
        <div>
          <span>住宿生样本</span><strong>{{ snap.stats.total }}<small>人</small></strong>
        </div>
        <div>
          <span>晚归率</span><strong class="state-B">{{ percent(snap.stats.late_rate) }}</strong>
        </div>
        <div>
          <span>未归人数</span
          ><strong class="state-C">{{ snap.stats.state_counts.C }}<small>人</small></strong>
        </div>
        <div>
          <span>待定人数</span><strong>{{ snap.stats.state_counts.D }}<small>人</small></strong>
        </div>
      </div>
      <div class="status-breakdown">
        <div v-for="(label, code) in stateLabels" :key="code">
          <span :class="'state-' + code">● {{ label }}</span
          ><b>{{ snap.stats.state_counts[code] }}</b>
          <div class="mini-track">
            <i
              :class="'bg-' + code"
              :style="{
                width: (snap.stats.state_counts[code] / (snap.stats.total || 1)) * 100 + '%',
              }"
            ></i>
          </div>
        </div>
      </div>
      <p class="panel-note">晚归率 = (B + C) / 住宿生样本。D 待定不直接计为红码。</p>
    </section>
    <section class="screen-panel campus-panel">
      <div class="panel-heading">
        <h2>东部校区 · 宿舍楼宇</h2>
        <span class="cyan-tag">楼宇示意 / 三维占位</span>
      </div>
      <div class="campus-meta">
        <span>范围内 {{ snap.buildings.length }} 栋宿舍</span><span>点击楼栋查看楼层与房间 →</span>
      </div>
      <div class="campus-map">
        <div class="campus-road road-one"></div>
        <div class="campus-road road-two"></div>
        <div class="building-grid">
          <BuildingCard
            v-for="building in snap.buildings"
            :key="building.id"
            :building="building"
            @select="(id) => router.push('/screen/buildings/' + id)"
          />
        </div>
        <span class="campus-compass">N ↑</span
        ><span class="campus-caption">DORMITORY ZONE · 楼栋卡片示意，非真实坐标</span>
      </div>
      <div class="campus-legend">
        <span class="state-A">● 已归寝</span><span class="state-B">● 在楼内未归寝</span
        ><span class="state-C">● 未归</span><span class="state-D">● 待定</span>
      </div>
    </section>
    <section class="screen-panel anomaly-panel">
      <div class="panel-heading">
        <h2>{{ user.currentRole === Role.Admin ? '异常楼栋分布' : '异常学生清单' }}</h2>
        <span class="red-tag"
          >{{
            snap.stats.state_counts.B + snap.stats.state_counts.C + snap.stats.state_counts.D
          }}
          人</span
        >
      </div>
      <template v-if="user.currentRole === Role.Admin"
        ><p class="panel-note">管理员只展示汇总。切换辅导员/宿管可查看责任范围内的学生明细。</p>
        <button
          v-for="building in snap.buildings"
          :key="building.id"
          class="aggregate-row"
          @click="router.push('/screen/buildings/' + building.id)"
        >
          <strong>{{ building.name }}</strong
          ><span class="state-C">红 {{ building.counts.C }}</span
          ><span class="state-B">黄 {{ building.counts.B }}</span
          ><span class="state-D">待定 {{ building.counts.D }}</span
          ><span>→</span>
        </button></template
      ><StudentList
        v-else
        :students="screen.anomalies"
        compact
        @select="(id) => router.push('/screen/students/' + id)"
      />
      <div class="anomaly-foot">红码优先核实 · 待定滚动核查</div>
    </section>
    <section class="screen-panel overview-chart">
      <div class="panel-heading">
        <h2>各楼栋归寝 / 未归分布</h2>
        <span>单位：人</span>
      </div>
      <StatChart :option="buildingChart" label="各楼栋已归寝与未归人数" />
    </section>
    <section class="screen-panel replay-panel">
      <div class="panel-heading">
        <h2>历史回放</h2>
        <span>{{ screen.frame === 3 ? '最新模拟快照' : '历史快照 · 只读' }}</span>
      </div>
      <div class="replay-clock">{{ snap.time.slice(11, 16) }}<small>2026 / 10 / 15</small></div>
      <div class="replay-track">
        <button
          v-for="(time, index) in frameTimes"
          :key="time"
          :class="{ selected: screen.frame === index }"
          @click="selectFrame(index)"
        >
          <i></i>{{ index === 3 ? '最新' : time }}
        </button>
      </div>
      <div class="replay-controls">
        <button class="screen-button primary" @click="play">
          {{ playing ? 'Ⅱ 暂停回放' : '▶ 播放回放' }}</button
        ><button class="screen-button" @click="selectFrame(3)">回到最新</button
        ><span>每 2.5 秒切换一帧</span>
      </div>
    </section>
    <section class="screen-panel closure-panel">
      <div class="panel-heading">
        <h2>预警处置进度</h2>
        <span>黄 / 红预警</span>
      </div>
      <div class="closure-number">
        <strong>{{ snap.closed }}</strong
        ><span>/ {{ snap.alert_total }} 条已闭环</span>
      </div>
      <div class="wide-progress">
        <i
          :style="{ width: (snap.alert_total ? (snap.closed / snap.alert_total) * 100 : 0) + '%' }"
        ></i>
      </div>
      <p>{{ snap.alert_total - snap.closed }} 条待继续跟进</p>
      <RouterLink v-if="user.currentRole !== Role.Admin" to="/screen/alerts" class="screen-button"
        >进入处置工作台 →</RouterLink
      >
      <p v-else class="panel-note">个人预警详情仅限责任人可见</p>
    </section>
  </div>
</template>
