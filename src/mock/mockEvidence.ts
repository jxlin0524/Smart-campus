import type { EvidenceItem } from '../types'
// 固定场景素材，不参与状态判定。
export const mockEvidence: Record<string, EvidenceItem[]> = Object.fromEntries(
  Array.from({ length: 50 }, (_, i) => {
    const building = '东' + (Math.floor(i / 10) + 1) + '舍'
    const scenes: EvidenceItem[][] = [
      [
        {
          time: '2026-10-15 21:00:00',
          source: '门禁',
          location: building + '入口',
          event: '进入楼栋',
          confidence: 0.99,
        },
        {
          time: '2026-10-15 21:05:00',
          source: '视频',
          location: building + '宿舍区通道',
          event: '通道出现记录（ReID 来源标签）',
          confidence: 0.94,
        },
        {
          time: '2026-10-15 22:45:00',
          source: '水电',
          location: building + '宿舍房间',
          event: '房间用电活动，仅作房间级佐证',
          confidence: 0.61,
        },
      ],
      [
        {
          time: '2026-10-15 21:00:00',
          source: '门禁',
          location: building + '入口',
          event: '进入楼栋',
          confidence: 0.99,
        },
        {
          time: '2026-10-15 23:15:00',
          source: 'Wi-Fi',
          location: building + '办公实验区',
          event: '办公实验区关联记录',
          confidence: 0.86,
        },
      ],
      [
        {
          time: '2026-10-15 22:30:00',
          source: '门禁',
          location: building + '出口',
          event: '离开楼栋',
          confidence: 0.98,
        },
      ],
      [
        {
          time: '2026-10-15 22:50:00',
          source: 'Wi-Fi',
          location: building + '公共通道',
          event: '区域记录置信度不足，待人工核查',
          confidence: 0.42,
        },
      ],
    ]
    return ['MOCK2026' + String(i + 1).padStart(4, '0'), scenes[i % 4]!]
  }),
)
