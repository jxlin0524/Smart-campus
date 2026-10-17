<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useAdminStore } from '../../store/admin'
import { useUserStore } from '../../store/user'
import { Role, Zone } from '../../types'
import type { Device, SpatialConfig } from '../../types/admin'
import { getErrorMessage } from '../../api/request'
import VersionPanel from '../../components/admin/VersionPanel.vue'
const store = useAdminStore(),
  user = useUserStore()
const selected = ref('all'),
  edit = ref<Device>(),
  draft = ref<SpatialConfig>(),
  base = ref(''),
  reason = ref(''),
  dialog = ref(false),
  busy = ref(false),
  tab = ref('grids')
const admin = computed(() => user.currentRole === Role.Admin)
watch(
  () => store.data?.spatial[0],
  (v) => {
    if (!v) return
    draft.value = JSON.parse(JSON.stringify(v!.config))
    base.value = v!.id
  },
  { immediate: true },
)
const tree = computed(() => [
  {
    id: 'all',
    label: '东部校区',
    children: [...new Set(store.data!.devices.map((d) => d.building))].map((building) => ({
      id: building,
      label: building,
      children: [1, 2, 3].map((floor) => ({
        id: building + '/' + floor,
        label: floor + 'F',
        children: Object.values(Zone).map((zone) => ({
          id: building + '/' + floor + '/' + zone,
          label: zone,
          children: store
            .data!.devices.filter(
              (d) => d.building === building && d.floor === floor && d.zone === zone,
            )
            .map((d) => ({
              id: d.grid,
              label: d.grid,
              children: [{ id: d.id, label: d.type + ' · ' + d.id }],
            })),
        })),
      })),
    })),
  },
])
const visible = computed(() =>
  store.data!.devices.filter(
    (d) =>
      selected.value === 'all' ||
      [
        d.building,
        d.building + '/' + d.floor,
        d.building + '/' + d.floor + '/' + d.zone,
        d.id,
        d.grid,
      ].includes(selected.value),
  ),
)
function selectNode(node: { id: string }) {
  selected.value = node.id
}
function openEdit(row: Device) {
  edit.value = { ...row }
}
function prepare() {
  reason.value = ''
  dialog.value = true
}
async function saveDevice() {
  if (!edit.value) return
  busy.value = true
  try {
    await store.act({ kind: 'device', device: { ...edit.value } })
    edit.value = undefined
    ElMessage.success('设备维护记录已保存')
  } catch (e) {
    ElMessage.error(getErrorMessage(e))
  } finally {
    busy.value = false
  }
}
async function publish() {
  busy.value = true
  try {
    await store.act({
      kind: 'spatial',
      config: JSON.parse(JSON.stringify(draft.value)),
      base: base.value,
      reason: reason.value,
    })
    dialog.value = false
    ElMessage.success('空间配置新版本已发布')
  } catch (e) {
    ElMessage.error(getErrorMessage(e))
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <section class="a-card">
    <div class="a-card-head">
      <div>
        <h2>空间拓扑与设备</h2>
        <p class="a-muted">楼宇 → 楼层 → 功能区 → 网格 / 设备 · 坐标为楼层本地坐标（米）</p>
      </div>
      <el-tag effect="plain">{{ store.data!.devices.length }} 个模拟设备</el-tag>
    </div>
    <div class="a-topology">
      <div class="a-tree">
        <el-tree
          :data="tree"
          node-key="id"
          :default-expanded-keys="['all', '东1舍']"
          highlight-current
          @node-click="selectNode"
        />
      </div>
      <div style="min-width: 0">
        <div class="a-card-head">
          <span class="a-muted">当前范围：{{ selected === 'all' ? '全部楼宇' : selected }}</span
          ><el-button link type="primary" @click="selected = 'all'">查看全部</el-button>
        </div>
        <el-table :data="visible" max-height="360"
          ><el-table-column prop="id" label="编号" width="100" /><el-table-column
            prop="name"
            label="设备"
            min-width="150"
          /><el-table-column label="物理位置" width="145"
            ><template #default="{ row }"
              >{{ row.building }} / {{ row.floor }}F<br /><small class="a-muted"
                >({{ row.x }}, {{ row.y }}) m · {{ row.grid }}</small
              ></template
            ></el-table-column
          ><el-table-column prop="zone" label="区域归属" width="125" /><el-table-column
            label="状态"
            width="80"
            ><template #default="{ row }"
              ><el-tag :type="row.online ? 'success' : 'danger'" size="small">{{
                row.online ? '在线' : '离线'
              }}</el-tag></template
            ></el-table-column
          ><el-table-column label="操作" width="80" fixed="right"
            ><template #default="{ row }"
              ><el-button link type="primary" @click="openEdit(row)">维护</el-button></template
            ></el-table-column
          ></el-table
        >
      </div>
    </div>
  </section>
  <section v-if="draft" class="a-card">
    <div class="a-card-head">
      <div>
        <h2>区域围栏与 AP 权重配置</h2>
        <p class="a-muted">空间配置 {{ base }} · 修改区域归属后，同网格设备归属同步更新</p>
      </div>
      <el-button v-if="admin" type="primary" @click="prepare">发布空间版本</el-button
      ><el-tag v-else type="info">运维只读配置</el-tag>
    </div>
    <el-tabs v-model="tab"
      ><el-tab-pane label="功能区与网格围栏" name="grids"
        ><p class="a-muted">围栏为矩形：左上 x,y;右下 x,y。范围 0–1000 米。</p>
        <el-table :data="draft.grids" max-height="330"
          ><el-table-column prop="id" label="网格" width="110" /><el-table-column
            prop="building"
            label="楼宇"
            width="100" /><el-table-column prop="floor" label="楼层" width="80" /><el-table-column
            label="区域"
            min-width="200"
            ><template #default="{ row }"
              ><el-select v-model="row.zone" :disabled="!admin"
                ><el-option
                  v-for="zone in Object.values(Zone)"
                  :key="zone"
                  :value="zone" /></el-select></template></el-table-column
          ><el-table-column label="围栏坐标（米）" min-width="220"
            ><template #default="{ row }"
              ><el-input
                v-model="row.boundary"
                :disabled="!admin"
                aria-label="围栏坐标" /></template></el-table-column></el-table
      ></el-tab-pane>
      <el-tab-pane label="AP–区域权重表" name="weights"
        ><p class="a-muted">每行权重总和必须为 1；仅保存参数，不执行定位算法。</p>
        <el-table :data="draft.weights" max-height="330"
          ><el-table-column prop="ap" label="Wi-Fi AP" min-width="140" /><el-table-column
            label="Dorm-Zone"
            min-width="190"
            ><template #default="{ row }"
              ><el-input-number
                v-model="row.dorm"
                :min="0"
                :max="1"
                :step="0.1"
                :precision="2"
                :disabled="!admin" /></template></el-table-column
          ><el-table-column label="Office-Zone" min-width="190"
            ><template #default="{ row }"
              ><el-input-number
                v-model="row.office"
                :min="0"
                :max="1"
                :step="0.1"
                :precision="2"
                :disabled="!admin" /></template></el-table-column
          ><el-table-column label="Public-Zone" min-width="190"
            ><template #default="{ row }"
              ><el-input-number
                v-model="row.public"
                :min="0"
                :max="1"
                :step="0.1"
                :precision="2"
                :disabled="!admin" /></template></el-table-column></el-table></el-tab-pane
    ></el-tabs>
  </section>
  <VersionPanel :versions="store.data!.spatial" kind="spatial" :readonly="!admin" />
  <el-dialog :model-value="!!edit" title="设备维护" width="560px" @close="edit = undefined"
    ><el-form v-if="edit" label-width="100px"
      ><el-form-item label="设备编号">{{ edit.id }}</el-form-item
      ><el-form-item label="设备名称"><el-input v-model="edit.name" maxlength="60" /></el-form-item
      ><el-form-item label="位置 X（米）"
        ><el-input-number v-model="edit.x" :min="0" :max="1000" /></el-form-item
      ><el-form-item label="位置 Y（米）"
        ><el-input-number v-model="edit.y" :min="0" :max="1000" /></el-form-item
      ><el-form-item label="在线状态"
        ><el-switch v-model="edit.online" active-text="在线" inactive-text="离线"
      /></el-form-item>
      <p class="a-muted">功能区归属由空间版本管理，不在设备维护中变更。</p></el-form
    ><template #footer
      ><el-button @click="edit = undefined">取消</el-button
      ><el-button type="primary" :loading="busy" @click="saveDevice"
        >保存维护记录</el-button
      ></template
    ></el-dialog
  >
  <el-dialog v-model="dialog" title="发布空间配置" width="850px"
    ><div class="a-config-diff">
      <div>
        <b>当前 · {{ base }}</b>
        <pre>{{ JSON.stringify(store.data?.spatial[0]!.config, null, 2) }}</pre>
      </div>
      <div>
        <b>调整后</b>
        <pre>{{ JSON.stringify(draft, null, 2) }}</pre>
      </div>
    </div>
    <el-input
      v-model="reason"
      type="textarea"
      placeholder="变更原因（5–300 字）"
      maxlength="300"
      show-word-limit
    /><template #footer
      ><el-button @click="dialog = false">取消</el-button
      ><el-button type="primary" :loading="busy" @click="publish">确认发布</el-button></template
    ></el-dialog
  >
</template>
