/** Yerel takvime gore YYYY-AA; API ayni bicimi bekler. */
export function currentMonth(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0')
  return `${now.getFullYear()}-${month}`
}

/** Ayin tum gunleri YYYY-AA-GG olarak. */
export function monthDays(month: string): string[] {
  const [year, monthIndex] = month.split('-').map(Number)
  const count = new Date(year, monthIndex, 0).getDate()
  return Array.from(
    { length: count },
    (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`,
  )
}

export function isWeekend(date: string): boolean {
  const [year, month, day] = date.split('-').map(Number)
  const weekday = new Date(year, month - 1, day).getDay()
  return weekday === 0 || weekday === 6
}

export function formatDayLabel(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    weekday: 'long',
  })
}
