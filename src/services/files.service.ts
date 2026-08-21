import { apiClient } from '@/lib/api'
import type {
  CreateUploadUrlInput,
  FileOwnerEntity,
  StoredFile,
  UploadTicket,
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
  ): Promise<StoredFile[]> {
    const response = await apiClient.get<StoredFile[]>('/files', {
      params: { ownerEntity, ownerId },
    })
    return response.data
  },

  async createUploadUrl(payload: CreateUploadUrlInput): Promise<UploadTicket> {
    const response = await apiClient.post<UploadTicket>(
      '/files/upload-url',
      payload,
    )
    return response.data
  },

  async confirm(key: string): Promise<StoredFile> {
    const response = await apiClient.post<StoredFile>('/files/confirm', { key })
    return response.data
  },

  async getDownloadUrl(id: string): Promise<string> {
    const response = await apiClient.get<{ url: string }>(
      `/files/${id}/download-url`,
    )
    return response.data.url
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/files/${id}`)
  },
}
