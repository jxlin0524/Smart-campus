import { mkdir, readFile, writeFile } from 'node:fs/promises'

const source = new URL('../data/raw/response(1).json', import.meta.url)
const target = new URL('../src/mock/fixtures/real-access-events.json', import.meta.url)
const response = JSON.parse((await readFile(source, 'utf8')).replace(/^\uFEFF/, ''))
const rows = response?.data?.list
if (!Array.isArray(rows) || !rows.length) throw new Error('缺少门禁流水 data.list')

// Number by first appearance in this export. Raw identifiers stay in memory.
const people = new Map()
const channels = new Map()
function alias(map, key, prefix, digits) {
  if (!map.has(key)) map.set(key, prefix + String(map.size + 1).padStart(digits, '0'))
  return map.get(key)
}

const events = rows.map((row, index) => {
  const { personId, channelIndexCode, eventTime } = row ?? {}
  if (
    typeof personId !== 'string' ||
    !personId.trim() ||
    typeof channelIndexCode !== 'string' ||
    !channelIndexCode.trim() ||
    typeof eventTime !== 'string' ||
    !/(?:Z|[+-]\d{2}:\d{2})$/.test(eventTime) ||
    !Number.isFinite(Date.parse(eventTime))
  )
    throw new Error(`第 ${index + 1} 条流水缺少人员、通道或带时区的事件时间`)
  return {
    person_alias: alias(people, personId, '人员P', 3),
    timestamp: new Date(eventTime).toISOString(),
    location: alias(channels, channelIndexCode, '通道G', 2),
  }
})
events.sort((a, b) => a.timestamp.localeCompare(b.timestamp))
await mkdir(new URL('.', target), { recursive: true })
await writeFile(target, JSON.stringify(events, null, 2) + '\n', 'utf8')
console.log(
  `已生成 ${events.length} 条脱敏流水，涉及 ${people.size} 位人员、${channels.size} 个通道。`,
)
