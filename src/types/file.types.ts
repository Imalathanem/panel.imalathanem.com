export const ALLOWED_CONTENT_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'application/pdf',
] as const

export type AllowedContentType = (typeof ALLOWED_CONTENT_TYPES)[number]

export const MAX_FILE_BYTES = 15 * 1024 * 1024

export type FileOwnerEntity =
  | 'work_order'
  | 'production'
  | 'shipment'
  | 'customer'
  | 'stock'

export const FILE_PURPOSES = ['olcu'] as const

export type FilePurpose = (typeof FILE_PURPOSES)[number]

export type FileListPurpose = FilePurpose | 'untagged'

export interface StoredFile {
  id: string
  name: string
  contentType: AllowedContentType
  size: number
  ownerEntity: FileOwnerEntity
  ownerId: string
  purpose: FilePurpose | null
  uploadedByName: string
  createdAt: string
}
