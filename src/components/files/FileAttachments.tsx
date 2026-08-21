import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, FileText, Image as ImageIcon, Trash2, Upload } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { getApiErrorMessage } from '@/lib/api'
import { formatDateTimeTr } from '@/lib/accounts'
import { formatBytes, isImage, validateFile } from '@/lib/files'
import { filesService } from '@/services/files.service'
import {
  ALLOWED_CONTENT_TYPES,
  type AllowedContentType,
  type FileOwnerEntity,
  type StoredFile,
} from '@/types/file.types'

interface FileAttachmentsProps {
  ownerEntity: FileOwnerEntity
  ownerId: string
  /** Yükleme ve silme yetkisi; yoksa yalnızca liste görünür. */
  canManage: boolean
}

/**
 * Dosyalar tarayıcıdan doğrudan R2'ye gider; API yalnızca imzalı bağlantı
 * üretir ve yükleme sonrası kaydı doğrular. Böylece büyük dosyalar
 * sunucudan geçmez.
 */
export function FileAttachments({
  ownerEntity,
  ownerId,
  canManage,
}: FileAttachmentsProps) {
  const queryClient = useQueryClient()
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<string[]>([])
  const [toDelete, setToDelete] = useState<StoredFile | null>(null)

  const statusQuery = useQuery({
    queryKey: ['files', 'status'],
    queryFn: filesService.getStatus,
    staleTime: 5 * 60 * 1000,
  })

  const configured = statusQuery.data?.configured ?? false

  const listQuery = useQuery({
    queryKey: ['files', ownerEntity, ownerId],
    queryFn: () => filesService.list(ownerEntity, ownerId),
    enabled: configured,
  })

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['files', ownerEntity, ownerId] })

  const deleteMutation = useMutation({
    mutationFn: (file: StoredFile) => filesService.remove(file.id),
    onSuccess: () => {
      void invalidate()
      setToDelete(null)
      toast.success('Dosya silindi')
    },
  })

  const uploadOne = async (file: File): Promise<void> => {
    const ticket = await filesService.createUploadUrl({
      name: file.name,
      contentType: file.type as AllowedContentType,
      size: file.size,
      ownerEntity,
      ownerId,
    })

    const put = await fetch(ticket.uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': file.type },
      body: file,
    })

    if (!put.ok) {
      throw new Error(
        'Dosya depoya yüklenemedi. Bucket CORS ayarlarını kontrol edin.',
      )
    }

    await filesService.confirm(ticket.key)
  }

  const handleFiles = async (fileList: FileList | null): Promise<void> => {
    if (!fileList || fileList.length === 0) return

    const files = Array.from(fileList)

    for (const file of files) {
      const problem = validateFile(file)
      if (problem) {
        toast.error(problem)
        continue
      }

      setPending((current) => [...current, file.name])

      try {
        await uploadOne(file)
        toast.success(`${file.name} yüklendi`)
        void invalidate()
      } catch (error) {
        toast.error(getApiErrorMessage(error))
      } finally {
        setPending((current) => current.filter((name) => name !== file.name))
      }
    }

    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  const openFile = async (file: StoredFile): Promise<void> => {
    try {
      const url = file.publicUrl ?? (await filesService.getDownloadUrl(file.id))
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    }
  }

  if (statusQuery.isPending) {
    return null
  }

  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-bold tracking-[0.1em] text-muted-foreground uppercase">
          Dosyalar
        </h2>

        {configured && canManage ? (
          <>
            <input
              ref={inputRef}
              id={inputId}
              type="file"
              multiple
              accept={ALLOWED_CONTENT_TYPES.join(',')}
              className="sr-only"
              onChange={(event) => void handleFiles(event.target.files)}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => inputRef.current?.click()}
              disabled={pending.length > 0}
            >
              <Upload className="mr-1.5 size-4" aria-hidden="true" />
              {pending.length > 0 ? 'Yükleniyor...' : 'Dosya ekle'}
            </Button>
          </>
        ) : null}
      </div>

      {!configured ? (
        <p className="text-sm text-muted-foreground">
          Dosya depolama henüz yapılandırılmamış. Sunucu ayarlarına R2 bilgileri
          eklenince bu bölüm etkinleşir.
        </p>
      ) : listQuery.isPending ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : listQuery.isError ? (
        <p className="text-sm text-destructive">
          {getApiErrorMessage(listQuery.error)}
        </p>
      ) : listQuery.data.length === 0 && pending.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Henüz dosya yok. Fotoğraf, ölçü veya teklif belgesi ekleyebilirsiniz.
        </p>
      ) : (
        <ul className="divide-y divide-border/60">
          {pending.map((name) => (
            <li
              key={`pending-${name}`}
              className="flex items-center gap-3 py-2.5 text-sm text-muted-foreground"
            >
              <Skeleton className="size-8 shrink-0 rounded" />
              <span className="truncate">{name} — yükleniyor…</span>
            </li>
          ))}

          {listQuery.data.map((file) => {
            const Icon = isImage(file.contentType) ? ImageIcon : FileText

            return (
              <li key={file.id} className="flex items-center gap-3 py-2.5">
                <Icon
                  className="size-8 shrink-0 rounded bg-muted p-1.5 text-muted-foreground"
                  aria-hidden="true"
                />

                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => void openFile(file)}
                    className="block max-w-full truncate text-left text-sm font-medium text-brand-dark hover:underline"
                  >
                    {file.name}
                  </button>
                  <p className="text-xs text-muted-foreground">
                    <span className="mono">{formatBytes(file.size)}</span> ·{' '}
                    {file.uploadedByName} ·{' '}
                    <span className="mono">
                      {formatDateTimeTr(file.createdAt)}
                    </span>
                  </p>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`${file.name} indir`}
                  onClick={() => void openFile(file)}
                >
                  <Download className="size-4" />
                </Button>

                {canManage ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`${file.name} sil`}
                    onClick={() => setToDelete(file)}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(open) => {
          if (!open) setToDelete(null)
        }}
        title="Dosyayı sil"
        description={`${toDelete?.name ?? ''} kalıcı olarak silinecek.`}
        pending={deleteMutation.isPending}
        error={deleteMutation.error}
        onConfirm={() => {
          if (toDelete) deleteMutation.mutate(toDelete)
        }}
      />
    </section>
  )
}
