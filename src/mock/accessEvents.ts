import events from './fixtures/real-access-events.json'
import { accessSampleBindings } from './accessSampleBindings'

export interface AccessEvent {
  timestamp: string
  time: string
  location: string
}

const localTime = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

const byPerson = new Map<string, AccessEvent[]>()
const ordered = [...events].sort((a, b) => a.timestamp.localeCompare(b.timestamp))
for (const { person_alias, timestamp, location } of ordered) {
  const items = byPerson.get(person_alias) ?? []
  items.push({ timestamp, location, time: localTime.format(new Date(timestamp)) })
  byPerson.set(person_alias, items)
}

function hourMinute(timestamp?: string) {
  return timestamp ? localTime.format(new Date(timestamp)).slice(11, 16) : '—'
}

export const accessSampleSummary = {
  records: events.length,
  people: byPerson.size,
  start: hourMinute(ordered[0]?.timestamp),
  end: hourMinute(ordered.at(-1)?.timestamp),
}

export function accessTimeline(studentId: string) {
  const personAlias = accessSampleBindings.get(studentId)
  const items = personAlias ? (byPerson.get(personAlias) ?? []) : []
  return { items, personAlias, notice: '该学生暂无关联门禁流水' }
}
