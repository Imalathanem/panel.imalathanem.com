import type { AllowedContentType } from '@/types/file.types'
import { ALLOWED_CONTENT_TYPES, MAX_FILE_BYTES } from '@/types/file.types'

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function isAllowedType(type: string): type is AllowedContentType {
  return (ALLOWED_CONTENT_TYPES as readonly string[]).includes(type)
}

/**
 * Windows HEIC gibi dosyalara tip vermez (bos ya da octet-stream). O durumda
 * uzantiya bakilir; asil kontrol sunucuda icerigin ilk baytlariyla yapilir.
 */
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp|heic|heif|pdf)$/i
const UNKNOWN_TYPES = ['', 'application/octet-stream']

function looksAllowed(file: File): boolean {
  if (isAllowedType(file.type)) return true
  return UNKNOWN_TYPES.includes(file.type) && ALLOWED_EXTENSIONS.test(file.name)
}

/** Sunucuya gitmeden once yerelde eleyerek bosuna yukleme baslatmayi onler. */
export function validateFile(file: File): string | null {
  if (!looksAllowed(file)) {
    return `${file.name}: yalnızca JPEG, PNG, WEBP, HEIC ve PDF yüklenebilir`
  }

  if (file.size <= 0) {
    return `${file.name}: dosya boş`
  }

  if (file.size > MAX_FILE_BYTES) {
    return `${file.name}: dosya en fazla ${formatBytes(MAX_FILE_BYTES)} olabilir`
  }

  return null
}

export function isImage(contentType: string): boolean {
  return contentType.startsWith('image/')
}
