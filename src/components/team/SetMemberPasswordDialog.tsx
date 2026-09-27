import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import {
  setMemberPasswordSchema,
  type SetMemberPasswordFormValues,
} from '@/schemas/password.schema'
import { usersService } from '@/services/users.service'

interface SetMemberPasswordDialogProps {
  /** Seçili üye; null ise diyalog kapalı. */
  member: { id: string; name: string } | null
  onOpenChange: (open: boolean) => void
}

/**
 * Şifresini unutan ekip üyesine sahip yeni şifre verir. Üyenin açık
 * oturumları kapanır; yeni şifreyi üyeye kendisi iletir.
 */
export function SetMemberPasswordDialog({
  member,
  onOpenChange,
}: SetMemberPasswordDialogProps) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SetMemberPasswordFormValues>({
    resolver: zodResolver(setMemberPasswordSchema),
    defaultValues: { password: '' },
  })

  const mutation = useMutation({
    mutationFn: (password: string) =>
      usersService.setPassword(member?.id ?? '', password),
    onSuccess: () => {
      reset({ password: '' })
      toast.success(`${member?.name ?? 'Üye'} için yeni şifre kaydedildi`)
      onOpenChange(false)
    },
  })

  const close = (open: boolean) => {
    if (!open) {
      reset({ password: '' })
      mutation.reset()
    }
    onOpenChange(open)
  }

  return (
    <Dialog
      open={member !== null}
      onOpenChange={close}
      title="Şifre ver"
      description={
        member
          ? `${member.name} için yeni şifre belirleyin. Açık oturumları kapanır; şifreyi kendisine siz iletin.`
          : undefined
      }
    >
      <form
        className="space-y-4"
        onSubmit={handleSubmit((values) => mutation.mutate(values.password))}
      >
        <FormError error={mutation.error} />
        <Controller
          name="password"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="member-new-password"
              label="Yeni şifre"
              type="password"
              autoComplete="new-password"
              error={errors.password?.message}
            />
          )}
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => close(false)}>
            Vazgeç
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            Şifreyi kaydet
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
