<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { use, init, type ECharts } from 'echarts/core'
import type { EChartsOption } from 'echarts'
import { BarChart, LineChart, PieChart, GaugeChart } from 'echarts/charts'
import {
  GridComponent,
  MarkLineComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
use([
  BarChart,
  LineChart,
  PieChart,
  GaugeChart,
  GridComponent,
  MarkLineComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
  CanvasRenderer,
])
const props = defineProps<{ option: EChartsOption; label: string }>()
const host = ref<HTMLDivElement>()
let chart: ECharts | undefined
let observer: ResizeObserver | undefined
onMounted(() => {
  chart = init(host.value!)
  chart.setOption({ animation: false, ...props.option })
  observer = new ResizeObserver(() => chart?.resize())
  observer.observe(host.value!)
})
watch(
  () => props.option,
  (value) => chart?.setOption({ animation: false, ...value }, true),
  { deep: true },
)
onBeforeUnmount(() => {
  observer?.disconnect()
  chart?.dispose()
})
</script>
<template><div ref="host" class="stat-chart" role="img" :aria-label="label" /></template>
