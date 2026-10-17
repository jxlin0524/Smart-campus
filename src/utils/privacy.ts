/** 仅负责展示脱敏；范围授权由数据查询和路由分别检查。 */
export function maskedName(value: string): string {
  if (!value) return '—'
  return Array.from(value)[0] + '*'.repeat(Math.max(1, Array.from(value).length - 1))
}
export function maskedPhone(value: string): string {
  const digits = value.replace(/[\s-]/g, '')
  return /^1\d{10}$/.test(digits)
    ? digits.slice(0, 3) + '****' + digits.slice(-4)
    : value
      ? '***'
      : '—'
}
export const maskedId = (id: string) =>
  id.length > 8 ? id.slice(0, 4) + '••••' + id.slice(-4) : '••••'
export function maskPhoneText(value: string): string {
  return value.replace(/(?<!\d)1\d{10}(?!\d)/g, maskedPhone)
}
