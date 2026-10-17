<script setup lang="ts">
import { ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useAdminStore } from '../../store/admin'
import { getErrorMessage } from '../../api/request'
import { whitelistOptions } from '../../utils/admin'
import VersionPanel from '../../components/admin/VersionPanel.vue'
import type { RuleConfig } from '../../types/admin'
const store = useAdminStore(),
  draft = ref<RuleConfig>(),
  base = ref(''),
  reason = ref(''),
  confirm = ref(false),
  busy = ref(false)
watch(
  () => store.data?.rules[0],
  (v) => {
    if (!v) return
    draft.value = JSON.parse(JSON.stringify(v!.config))
    base.value = v!.id
  },
  { immediate: true },
)
function prepare() {
  reason.value = ''
  confirm.value = true
}
async function save() {
  busy.value = true
  try {
    await store.act({
      kind: 'rules',
      config: JSON.parse(JSON.stringify(draft.value)),
      reason: reason.value,
      base: base.value,
    })
    confirm.value = false
    ElMessage.success('规则版本已发布（模拟），不会运行算法')
  } catch (e) {
    ElMessage.error(getErrorMessage(e))
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <el-alert
    title="这里只保存配置版本。模拟学生结果不会随规则修改重新计算；白名单仅用于规则展示。"
    type="info"
    show-icon
    :closable="false"
  />
  <section v-if="draft" class="a-card">
    <div class="a-card-head">
      <div>
        <h2>晚归判定规则</h2>
        <p class="a-muted">
          当前版本 <span class="a-version">{{ base }}</span> · 楼栋配置优先于默认晚归线
        </p>
      </div>
      <el-button type="primary" @click="prepare">发布新版本</el-button>
    </div>
    <el-form label-position="top"
      ><div class="a-form-grid">
        <el-form-item label="默认晚归线"
          ><el-time-select
            v-model="draft.late"
            start="20:00"
            step="00:15"
            end="23:45"
            :clearable="false"
          />
          <div class="a-form-note">未单独设置的楼栋采用此时间</div></el-form-item
        >
        <el-form-item label="滚动复判间隔（分钟）"
          ><el-input-number v-model="draft.interval" :min="1" :max="60" :precision="0"
        /></el-form-item>
        <el-form-item label="综合置信阈值（0–1）"
          ><el-input-number
            v-model="draft.confidence"
            :min="0"
            :max="1"
            :step="0.05"
            :precision="2"
        /></el-form-item>
        <el-form-item label="驻留时长（分钟）"
          ><el-input-number v-model="draft.dwell" :min="1" :max="120" :precision="0"
        /></el-form-item></div
    ></el-form>
    <h2>楼栋差异化晚归线</h2>
    <el-table :data="draft.buildings"
      ><el-table-column prop="building" label="楼栋" /><el-table-column label="工作日（周一至周五）"
        ><template #default="{ row }"
          ><el-time-select
            v-model="row.weekday"
            start="20:00"
            step="00:15"
            end="23:45"
            :clearable="false" /></template></el-table-column
      ><el-table-column label="周末（周六、周日）"
        ><template #default="{ row }"
          ><el-time-select
            v-model="row.weekend"
            start="20:00"
            step="00:15"
            end="23:45"
            :clearable="false" /></template></el-table-column
    ></el-table>
  </section>
  <section v-if="draft" class="a-card">
    <h2>白名单规则</h2>
    <p class="a-muted">勾选启用的例外类别；具体对象需经人工核实。</p>
    <el-checkbox-group v-model="draft.whitelist" class="a-whitelist"
      ><el-checkbox v-for="v in whitelistOptions" :key="v" :value="v">{{
        v
      }}</el-checkbox></el-checkbox-group
    >
  </section>
  <VersionPanel :versions="store.data!.rules" kind="rules" />
  <el-dialog v-model="confirm" title="发布规则版本" width="780px"
    ><p class="a-muted">请核对调整前后配置，再填写变更原因。</p>
    <div class="a-config-diff">
      <div>
        <b>调整前 · {{ base }}</b>
        <pre>{{ JSON.stringify(store.data?.rules[0]!.config, null, 2) }}</pre>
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
      ><el-button @click="confirm = false">取消</el-button
      ><el-button type="primary" :loading="busy" @click="save">确认发布</el-button></template
    ></el-dialog
  >
</template>
