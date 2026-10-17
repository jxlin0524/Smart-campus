<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useScreenStore } from '../../store/screen'
import { useUserStore } from '../../store/user'
import { Role } from '../../types'
import StudentList from '../../components/StudentList.vue'
import { stateLabels, percent } from '../../utils/screen'
const route = useRoute()
const router = useRouter()
const screen = useScreenStore()
const user = useUserStore()
const floor = ref(1)
const selectedRoom = ref('')
const cameras = ref(true),
  gates = ref(true),
  wifi = ref(true)
const building = computed(() =>
  screen.snapshot?.buildings.find((b) => b.id === route.params.buildingId),
)
const rooms = computed(
  () => building.value?.rooms_summary.filter((r) => r.floor === floor.value) || [],
)
const students = computed(
  () =>
    screen.snapshot?.students.filter(
      (r) =>
        r.building_id === building.value?.id &&
        r.floor === floor.value &&
        (!selectedRoom.value || r.room === selectedRoom.value),
    ) || [],
)
watch(
  () => route.params.buildingId,
  () => {
    floor.value = 1
    selectedRoom.value = ''
  },
)
watch(floor, () => (selectedRoom.value = ''))
</script>
<template>
  <div v-if="building" class="detail-page">
    <div class="page-title">
      <div>
        <span class="eyebrow">BUILDING DETAIL / 楼栋下钻</span>
        <h2>{{ building.name }} · 楼层归寝态势</h2>
      </div>
      <div class="inline-metrics">
        <span>范围内 {{ building.total }} 人</span
        ><span
          >归寝率
          <b class="state-A">{{
            percent(building.total ? building.counts.A / building.total : 0)
          }}</b></span
        >
      </div>
    </div>
    <div class="building-detail-grid">
      <section class="screen-panel">
        <div class="panel-heading">
          <h2>楼层分布</h2>
          <span>点击切换</span>
        </div>
        <button
          v-for="item in building.floors"
          :key="item.id"
          class="floor-button"
          :class="{ active: floor === item.number }"
          @click="floor = item.number"
        >
          <strong>{{ item.number }} F</strong
          ><span
            >{{
              building.rooms_summary
                .filter((r) => r.floor === item.number)
                .reduce((s, r) => s + r.total, 0)
            }}
            人</span
          >
        </button>
        <div class="status-breakdown">
          <div v-for="(label, code) in stateLabels" :key="code">
            <span :class="'state-' + code">● {{ label }}</span
            ><b>{{ building.counts[code] }}</b>
          </div>
        </div>
      </section>
      <section class="screen-panel floor-plan-panel">
        <div class="panel-heading">
          <h2>{{ floor }} 层 · 简化平面图</h2>
          <span>非实际建筑坐标</span>
        </div>
        <div class="layer-controls">
          <label><input v-model="cameras" type="checkbox" /> 视频点位</label
          ><label><input v-model="gates" type="checkbox" /> 门禁点</label
          ><label><input v-model="wifi" type="checkbox" /> Wi-Fi AP</label>
        </div>
        <div class="floor-plan">
          <div class="plan-zone">Dorm-Zone / 宿舍区</div>
          <div class="room-grid">
            <button
              v-for="room in rooms"
              :key="room.room"
              :class="{
                selected: selectedRoom === room.room,
                abnormal: room.counts.B + room.counts.C + room.counts.D > 0,
              }"
              @click="selectedRoom = selectedRoom === room.room ? '' : room.room"
            >
              <strong>{{ room.room }} 室</strong><span>{{ room.total }} 人</span>
              <div>
                <span v-for="(n, state) in room.counts" :key="state" :class="'state-' + state"
                  >{{ state }} {{ n }}</span
                >
              </div>
              <small v-if="wifi" class="device-mark">◉ AP-{{ room.room }}</small>
            </button>
          </div>
          <div class="public-zone">
            <span v-if="gates" class="device-mark">▥ 门禁 F{{ floor }}-01</span
            ><b>Public-Zone / 公共通道</b
            ><span v-if="cameras" class="device-mark">◈ 摄像头 F{{ floor }}-02</span>
          </div>
          <div class="office-zone">
            <strong>Office-Zone / 办公实验区</strong
            ><span v-if="wifi" class="device-mark">◉ AP-O{{ floor }}</span
            ><span v-if="cameras" class="device-mark">◈ 摄像头 O{{ floor }}</span>
          </div>
        </div>
        <p class="panel-note">
          亮色边框表示存在异常或待定样本。点击房间筛选右侧清单；空房间表示本演示没有样本。
        </p>
      </section>
      <section class="screen-panel">
        <div class="panel-heading">
          <h2>{{ selectedRoom ? selectedRoom + ' 室学生' : floor + ' 层学生' }}</h2>
          <button class="text-button" @click="selectedRoom = ''">清除房间筛选</button>
        </div>
        <p v-if="user.currentRole === Role.Admin" class="empty-state">
          管理员仅查看楼层 / 房间汇总。个人明细请切换责任辅导员或宿管。
        </p>
        <StudentList
          v-else
          :students="students"
          @select="(id) => router.push('/screen/students/' + id)"
        />
      </section>
    </div>
  </div>
  <div v-else-if="!screen.loading" class="screen-panel empty-state">
    楼栋不存在或不在当前责任范围内。<RouterLink to="/screen/overview">返回总览</RouterLink>
  </div>
</template>
