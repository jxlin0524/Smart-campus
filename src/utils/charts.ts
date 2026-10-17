import type { EChartsOption } from 'echarts'
import { stateColors, stateLabels } from './screen'
const ink = '#8da7c4'
export function donut(
  data: { name: string; value: number; color?: string }[],
  title = '',
): EChartsOption {
  return {
    color: data.map((d) => d.color || '#40bddb'),
    tooltip: { trigger: 'item' },
    legend: { bottom: 0, textStyle: { color: ink }, itemWidth: 9, itemHeight: 9 },
    title: {
      text: title,
      left: 'center',
      top: '38%',
      textStyle: { color: '#e6f4ff', fontSize: title.includes('%') ? 25 : 16 },
    },
    series: [
      {
        type: 'pie',
        radius: ['53%', '72%'],
        center: ['50%', '44%'],
        label: { show: false },
        data,
        itemStyle: { borderWidth: 3, borderColor: '#102337' },
      },
    ],
  }
}
export function stateDonut(counts: Record<string, number>, title: string) {
  return donut(
    Object.entries(counts).map(([s, value]) => ({
      name: stateLabels[s as keyof typeof stateLabels],
      value,
      color: stateColors[s as keyof typeof stateColors],
    })),
    title,
  )
}
export function cartesian(
  labels: string[],
  series: { name: string; values: number[]; color: string; type?: 'line' | 'bar' }[],
  percent = false,
): EChartsOption {
  return {
    tooltip: { trigger: 'axis' },
    legend: { top: 0, textStyle: { color: ink }, itemWidth: 12, itemHeight: 6 },
    grid: { top: 40, bottom: 30, left: 48, right: 22 },
    xAxis: {
      type: 'category',
      data: labels,
      axisLabel: { color: ink, fontSize: 11 },
      axisLine: { lineStyle: { color: '#294258' } },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      ...(percent ? { max: 100 } : {}),
      axisLabel: { color: ink, formatter: percent ? '{value}%' : '{value}' },
      splitLine: { lineStyle: { color: '#1b354b' } },
    },
    series: series.map((s) => ({
      name: s.name,
      type: s.type || 'line',
      smooth: true,
      data: s.values,
      itemStyle: { color: s.color },
      barMaxWidth: 22,
      symbolSize: 5,
    })),
  }
}
export function gauge(value: number, max: number, unit: string, passed: boolean): EChartsOption {
  return {
    series: [
      {
        type: 'gauge',
        min: 0,
        max,
        startAngle: 210,
        endAngle: -30,
        radius: '92%',
        center: ['50%', '58%'],
        progress: { show: true, width: 9 },
        axisLine: { lineStyle: { width: 9, color: [[1, '#213a50']] } },
        itemStyle: { color: passed ? '#32d6aa' : '#ff667c' },
        pointer: { show: false },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        detail: {
          offsetCenter: [0, 0],
          fontSize: 29,
          color: '#eff8ff',
          formatter: '{value}' + unit,
        },
        title: { show: false },
        data: [{ value }],
      },
    ],
  }
}
