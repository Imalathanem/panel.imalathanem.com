import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Send } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormError } from '@/components/FormError'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { workOrdersService } from '@/services/work-orders.service'

interface AddNoteFormProps {
  workOrderId: string
}

const MAX_LENGTH = 1000

/**
 * Sahadan iş emrine bilgi düşmek için. Not ekleme her role açık —
 * ölçüyü alan da, üreten de, taşıyan da aynı akışa yazabilsin.
 */
export function AddNoteForm({ workOrderId }: AddNoteFormProps) {
  const queryClient = useQueryClient()
  const [message, setMessage] = useState('')

  const addNoteMutation = useMutation({
    mutationFn: (text: string) => workOrdersService.addNote(workOrderId, text),
    onSuccess: (updated) => {
      queryClient.setQueryData(['work-orders', 'detail', workOrderId], updated)
      void queryClient.invalidateQueries({ queryKey: ['audit'] })
      setMessage('')
      toast.success('Not eklendi')
    },
  })

  const trimmed = message.trim()

  return (
    <form
      className="mb-4 space-y-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (trimmed) addNoteMutation.mutate(trimmed)
      }}
    >
      <Textarea
        aria-label="İş emrine not ekle"
        placeholder="Not ekleyin — ölçü değişikliği, müşteri talebi, gecikme sebebi…"
        value={message}
        maxLength={MAX_LENGTH}
        onChange={(event) => setMessage(event.target.value)}
        rows={2}
      />

      <FormError error={addNoteMutation.error} />

      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">
          {message.length > MAX_LENGTH - 100
            ? `${MAX_LENGTH - message.length} karakter kaldı`
            : ''}
        </span>
        <Button
          type="submit"
          size="sm"
          disabled={!trimmed || addNoteMutation.isPending}
        >
          <Send className="mr-1.5 size-4" aria-hidden="true" />
          {addNoteMutation.isPending ? 'Ekleniyor...' : 'Not ekle'}
        </Button>
      </div>
    </form>
  )
}
