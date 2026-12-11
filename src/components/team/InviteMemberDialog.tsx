import { createPortal } from 'react-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { usersService, type InvitationChannel } from '@/services/users.service'

interface InviteMemberDialogProps {
  member: { id: string; name: string; email?: string; phone?: string }
  onClose: () => void
}

export function InviteMemberDialog({
  member,
  onClose,
}: InviteMemberDialogProps) {
  const [channel, setChannel] = useState<InvitationChannel>('email')
  const [email, setEmail] = useState(member.email ?? '')
  const [phone, setPhone] = useState(member.phone ?? '')
  const queryClient = useQueryClient()
  const isEmail = channel === 'email'
  const destination = isEmail ? email : phone
  const invite = useMutation({
    mutationFn: () =>
      usersService.invite(member.id, channel, destination.trim()),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
    onSuccess: () => {
      toast.success('Davet gönderildi')
      onClose()
    },
  })

  return createPortal(
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
      title="Davet et"
      description={member.name}
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          event.stopPropagation()
          invite.mutate()
        }}
      >
        <fieldset className="flex gap-4" disabled={invite.isPending}>
          <legend className="mb-2 text-sm font-medium">Davet yöntemi</legend>
          <label className="flex gap-2">
            <input
              type="radio"
              name="invite-channel"
              checked={isEmail}
              onChange={() => {
                setChannel('email')
                invite.reset()
              }}
            />
            E-posta
          </label>
          <label className="flex gap-2">
            <input
              type="radio"
              name="invite-channel"
              checked={!isEmail}
              onChange={() => {
                setChannel('sms')
                invite.reset()
              }}
            />
            SMS
          </label>
        </fieldset>
        <FormField
          id="invite-destination"
          label={isEmail ? 'E-posta' : 'Cep telefonu'}
          type={isEmail ? 'email' : 'tel'}
          value={destination}
          onChange={(event) =>
            isEmail
              ? setEmail(event.target.value)
              : setPhone(event.target.value)
          }
          disabled={invite.isPending}
          required
        />
        <FormError error={invite.error} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Kapat
          </Button>
          <Button type="submit" disabled={invite.isPending}>
            {invite.isPending ? 'Gönderiliyor…' : 'Daveti gönder'}
          </Button>
        </div>
      </form>
    </Dialog>,
    document.body,
  )
}
