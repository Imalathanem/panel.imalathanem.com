import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Pencil, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'

interface DetailActionsProps {
  /** Düzenle butonu; yetki yoksa gizlenir. */
  canEdit: boolean
  onEdit: () => void
  /** Silme yetkisi ayrı: panelde yalnızca sahip siler. */
  canDelete: boolean
  onDelete: () => Promise<void>
  /** Silinince dönülecek liste sayfası. */
  backTo: string
  /** Bu önekle başlayan sorgular silme sonrası tazelenir. */
  invalidateKey: string
  confirmTitle: string
  confirmDescription: string
  /** Duruma göre değişen ana aksiyon (ör. "Üretime al"). */
  primary?: ReactNode
}

/** Detay sayfalarının ortak "Düzenle / Sil" başlık aksiyonları. */
export function DetailActions({
  canEdit,
  onEdit,
  canDelete,
  onDelete,
  backTo,
  invalidateKey,
  confirmTitle,
  confirmDescription,
  primary,
}: DetailActionsProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [confirmOpen, setConfirmOpen] = useState(false)

  const deleteMutation = useMutation({
    mutationFn: onDelete,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [invalidateKey] })
      setConfirmOpen(false)
      toast.success('Kayıt silindi')
      navigate(backTo)
    },
  })

  return (
    <div className="flex flex-wrap items-center gap-2">
      {primary}

      {canEdit ? (
        <Button type="button" variant="outline" onClick={onEdit}>
          <Pencil className="mr-1.5 size-4" aria-hidden="true" />
          Düzenle
        </Button>
      ) : null}

      {canDelete ? (
        <Button
          type="button"
          variant="outline"
          onClick={() => setConfirmOpen(true)}
          aria-label="Sil"
        >
          <Trash2 className="size-4 text-destructive" aria-hidden="true" />
        </Button>
      ) : null}

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={confirmTitle}
        description={confirmDescription}
        pending={deleteMutation.isPending}
        error={deleteMutation.error}
        onConfirm={() => deleteMutation.mutate()}
      />
    </div>
  )
}
