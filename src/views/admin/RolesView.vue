<script setup lang="ts">
import { computed, ref } from 'vue'
import { roleMatrix } from '../../utils/admin'
import { useAdminStore } from '../../store/admin'
const store = useAdminStore(),
  search = ref('')
const logs = computed(() =>
  store.data!.logs.filter((l) => (l.actor + l.action + l.detail).includes(search.value)),
)
</script>
<template>
  <section class="a-card">
    <div class="a-card-head">
      <div>
        <h2>角色与数据边界</h2>
        <p class="a-muted">
          五类固定角色。顶部切换演示身份后，菜单、按钮与 mock 查询范围同步变化。
        </p>
      </div>
      <el-tag type="success" effect="plain">最小权限</el-tag>
    </div>
    <el-table :data="roleMatrix" stripe
      ><el-table-column prop="role" label="系统角色" width="160" /><el-table-column
        prop="scope"
        label="数据可见范围"
        min-width="170" /><el-table-column
        prop="rights"
        label="主要权限"
        min-width="260" /><el-table-column prop="forbidden" label="禁止事项" min-width="230"
    /></el-table>
    <p class="a-muted">
      演示辅导员：信息工程学院（C01）；演示宿管：东1舍（D01）；演示学生：仅本人。角色边界固定，不提供扩大权限的配置。
    </p>
  </section>
  <section class="a-card">
    <div class="a-card-head">
      <div>
        <h2>操作审计日志</h2>
        <p class="a-muted">记录规则与空间版本、回滚、设备维护、运维处置及导出动作。</p>
      </div>
      <el-input
        v-model="search"
        style="width: 260px"
        placeholder="搜索操作人 / 动作 / 详情"
        clearable
      />
    </div>
    <el-table :data="logs" max-height="480"
      ><el-table-column prop="id" label="日志编号" width="110" /><el-table-column
        prop="time"
        label="时间"
        width="175" /><el-table-column prop="actor" label="操作人" width="130" /><el-table-column
        prop="role"
        label="角色"
        width="160" /><el-table-column prop="action" label="操作" width="150" /><el-table-column
        prop="detail"
        label="详情"
        min-width="240"
    /></el-table>
  </section>
</template>
