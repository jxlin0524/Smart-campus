<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import type { RuleConfig, SpatialConfig, Version } from '../../types/admin'
import { useAdminStore } from '../../store/admin'
import { getErrorMessage } from '../../api/request'
const props = defineProps<{
  versions: Version<RuleConfig>[] | Version<SpatialConfig>[]
  kind: 'rules' | 'spatial'
  readonly?: boolean
}>()
const store = useAdminStore(),
  selected = ref(''),
  reason = ref(''),
  open = ref(false),
  busy = ref(false)
const target = computed(() => props.versions.find((v) => v.id === selected.value))
function inspect(id: string) {
  selected.value = id
  reason.value = ''
  open.value = true
}
async function rollback() {
  busy.value = true
  try {
    await store.act({
      kind: props.kind === 'rules' ? 'rollback-rules' : 'rollback-spatial',
      id: selected.value,
      reason: reason.value,
    })
    open.value = false
    ElMessage.success('已生成新的回滚版本，历史记录保留')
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
        <h2>版本记录</h2>
        <p class="a-muted">对比历史配置；回滚会创建新版本，保留完整变更轨迹。</p>
      </div>
      <el-tag effect="plain">{{ versions[0]?.id }}</el-tag>
    </div>
    <el-table :data="versions"
      ><el-table-column prop="id" label="版本" width="140" /><el-table-column
        prop="time"
        label="发布时间"
        width="170"
      /><el-table-column prop="actor" label="操作人" width="140" /><el-table-column
        prop="reason"
        label="变更原因"
        min-width="200"
      /><el-table-column label="操作" width="145"
        ><template #default="{ row }"
          ><el-button link type="primary" @click="inspect(row.id)">{{
            row.id === versions[0]?.id ? '查看当前版本' : '对比 / 回滚'
          }}</el-button></template
        ></el-table-column
      ></el-table
    >
  </section>
  <el-dialog v-model="open" title="版本对比与追溯" width="850px">
    <template v-if="target"
      ><div class="a-config-diff">
        <div>
          <b>当前 · {{ versions[0]?.id }}</b>
          <pre>{{ JSON.stringify(versions[0]?.config, null, 2) }}</pre>
        </div>
        <div>
          <b>选中 · {{ target.id }}</b>
          <pre>{{ JSON.stringify(target.config, null, 2) }}</pre>
        </div>
      </div>
      <template v-if="!readonly && target.id !== versions[0]?.id"
        ><el-input
          v-model="reason"
          type="textarea"
          placeholder="回滚原因（5–300 字）"
          maxlength="300"
          show-word-limit
        />
        <p class="a-muted">确认后将复制选中版本为新的当前配置。</p></template
      ></template
    >
    <template #footer
      ><el-button @click="open = false">关闭</el-button
      ><el-button
        v-if="!readonly && target?.id !== versions[0]?.id"
        type="warning"
        :loading="busy"
        @click="rollback"
        >确认回滚</el-button
      ></template
    >
  </el-dialog>
</template>
