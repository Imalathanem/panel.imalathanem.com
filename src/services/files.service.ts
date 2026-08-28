import { apiClient } from '@/lib/api'
import type {
  FileListPurpose,
  FileOwnerEntity,
  FilePurpose,
  StoredFile,
} from '@/types/file.types'

export const filesService = {
  async getStatus(): Promise<{ configured: boolean }> {
    const response = await apiClient.get<{ configured: boolean }>(
      '/files/status',
    )
    return response.data
  },

  async list(
    ownerEntity: FileOwnerEntity,
    ownerId: string,
    purpose?: FileListPurpose,
  ): Promise<StoredFile[]> {
    const response = await apiClient.get<StoredFile[]>('/files', {
      params: purpose
        ? { ownerEntity, ownerId, purpose }
        : { ownerEntity, ownerId },
    })
    return response.data
  },

  async upload(
    file: File,
    input: {
      ownerEntity: FileOwnerEntity
      ownerId: string
      purpose?: FilePurpose
    },
  ): Promise<StoredFile> {
    const form = new FormData()
    form.append('file', file)
    form.append('ownerEntity', input.ownerEntity)
    form.append('ownerId', input.ownerId)

    if (input.purpose) {
      form.append('purpose', input.purpose)
    }

    const response = await apiClient.post<StoredFile>('/files', form)
    return response.data
  },

  async download(id: string): Promise<Blob> {
    const response = await apiClient.get<Blob>(`/files/${id}/content`, {
      responseType: 'blob',
    })
    return response.data
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/files/${id}`)
  },
}
