/**
 * `steps[].data` sunucudan serbest biçimli bir nesne olarak gelir (gövde adım
 * tipine göre değişiyor). Formlara bağlarken tek yerden güvenli okunur.
 */

export function stepText(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

/** `<input type="date">` YYYY-MM-DD ister; girilmemişse boş. */
export function toDateInput(value: unknown): string {
  return typeof value === 'string' && value.length >= 10
    ? value.slice(0, 10)
    : ''
}

function assigneeIdOf(item: unknown): string {
  if (!item || typeof item !== 'object' || !('id' in item)) return ''
  return typeof item.id === 'string' ? item.id : ''
}

function assigneeNameOf(item: unknown): string {
  if (!item || typeof item !== 'object' || !('name' in item)) return ''
  return typeof item.name === 'string' ? item.name : ''
}

/**
 * Çoklu atama `assignees[]`; eski kayıtlar yalnızca `assigneeId`.
 */
export function stepAssigneeIds(
  data: Record<string, unknown> | null | undefined,
): string[] {
  if (!data) return []

  if (Array.isArray(data.assignees)) {
    return data.assignees.map(assigneeIdOf).filter((id) => id.length > 0)
  }

  const id = stepText(data.assigneeId)
  return id ? [id] : []
}

/** Listede olmayan kayıtlı kişiler için id → isim. */
export function stepAssigneeNames(
  data: Record<string, unknown> | null | undefined,
): Record<string, string> {
  if (!data) return {}

  const names: Record<string, string> = {}

  if (Array.isArray(data.assignees)) {
    for (const item of data.assignees) {
      const id = assigneeIdOf(item)
      const name = assigneeNameOf(item)
      if (id && name) names[id] = name
    }
  }

  const legacyId = stepText(data.assigneeId)
  const legacyName = stepText(data.assigneeName)
  if (legacyId && legacyName && !names[legacyId]) {
    names[legacyId] = legacyName
  }

  return names
}

/** Timeline'da ustaları virgülle birleştir; eski kayıtlarda assigneeName. */
export function formatAssigneeNames(
  data: Record<string, unknown> | null | undefined,
): string {
  if (!data) return ''

  if (Array.isArray(data.assignees) && data.assignees.length > 0) {
    return data.assignees
      .map(assigneeNameOf)
      .filter((name) => name.length > 0)
      .join(', ')
  }

  return stepText(data.assigneeName)
}
