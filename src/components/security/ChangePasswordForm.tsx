import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
} from '@/schemas/password.schema'
import { authService } from '@/services/auth.service'

const EMPTY: ChangePasswordFormValues = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
}

/** Kendi şifresini değiştirme. Başarılı olunca diğer cihazlar kapanır. */
export function ChangePasswordForm() {
  const queryClient = useQueryClient()

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: EMPTY,
  })

  const mutation = useMutation({
    mutationFn: authService.changePassword,
    onSuccess: async () => {
      reset(EMPTY)
      toast.success('Şifreniz değişti. Diğer cihazlardan çıkış yapıldı.')
      await queryClient.invalidateQueries({ queryKey: ['auth', 'sessions'] })
    },
  })

  return (
    <form
      className="max-w-sm space-y-4"
      onSubmit={handleSubmit(({ currentPassword, newPassword }) =>
        mutation.mutate({ currentPassword, newPassword }),
      )}
    >
      <FormError error={mutation.error} />
      <Controller
        name="currentPassword"
        control={control}
        render={({ field }) => (
          <FormField
            {...field}
            id="current-password"
            label="Mevcut şifre"
            type="password"
            autoComplete="current-password"
            error={errors.currentPassword?.message}
          />
        )}
      />
      <Controller
        name="newPassword"
        control={control}
        render={({ field }) => (
          <FormField
            {...field}
            id="new-password"
            label="Yeni şifre"
            type="password"
            autoComplete="new-password"
            error={errors.newPassword?.message}
          />
        )}
      />
      <Controller
        name="confirmPassword"
        control={control}
        render={({ field }) => (
          <FormField
            {...field}
            id="confirm-password"
            label="Yeni şifre (tekrar)"
            type="password"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
          />
        )}
      />
      <Button type="submit" disabled={mutation.isPending}>
        Şifreyi değiştir
      </Button>
    </form>
  )
}
