/**
 * `steps[].data` sunucudan serbest biçimli bir nesne olarak gelir (gövde adım
 * tipine göre değişiyor). Formlara bağlarken tek yerden güvenli okunur.
 */

export function stepText(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

/** `<input type="date">` YYYY-MM-DD ister; girilmemişse boş. */
export function toDateInput(value: unknown): string {
  return typeof value === 'string' && value.length >= 10 ? value.slice(0, 10) : ''
}
