import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { AuthLayout } from '@/components/AuthLayout'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { newPasswordField } from '@/schemas/password.schema'
import { authService } from '@/services/auth.service'

const resetSchema = z
  .object({
    newPassword: newPasswordField,
    confirmPassword: z.string().min(1, 'Yeni şifreyi tekrar girin'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: 'Şifreler eşleşmiyor',
    path: ['confirmPassword'],
  })

type ResetFormValues = z.infer<typeof resetSchema>

/** E-postadaki bağlantı buraya gelir: /sifre-sifirla?token=... */
export function ResetPasswordPage({
  invitation = false,
}: {
  invitation?: boolean
}) {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const navigate = useNavigate()

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetFormValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  })

  const mutation = useMutation({
    mutationFn: (values: ResetFormValues) =>
      invitation
        ? authService.acceptInvitation(token, values.newPassword)
        : authService.resetPassword(token, values.newPassword),
    onSuccess: () => {
      toast.success(
        invitation
          ? 'Davet kabul edildi. Şifrenizle giriş yapın.'
          : 'Şifreniz değişti. Yeni şifrenizle giriş yapın.',
      )
      navigate('/giris', { replace: true })
    },
  })

  const footer = (
    <Link className="font-medium text-foreground underline" to="/giris">
      Girişe dön
    </Link>
  )

  if (!token) {
    return (
      <AuthLayout
        title={invitation ? 'Davetinizi kabul edin' : 'Yeni şifre'}
        subtitle={
          invitation
            ? 'Davet bağlantısı eksik veya bozuk.'
            : 'Şifre sıfırlama bağlantısı eksik veya bozuk.'
        }
        footer={footer}
      >
        <p className="text-sm text-muted-foreground">
          Gönderilen bağlantıyı tam olarak açın veya yeni bir bağlantı isteyin.
        </p>
        {!invitation && (
          <Button asChild className="mt-4 w-full" size="lg">
            <Link to="/sifremi-unuttum">Yeni bağlantı iste</Link>
          </Button>
        )}
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title={invitation ? 'Davetinizi kabul edin' : 'Yeni şifre'}
      subtitle="Hesabınız için yeni bir şifre belirleyin."
      footer={footer}
    >
      <form
        className="space-y-4"
        onSubmit={handleSubmit((values) => mutation.mutate(values))}
      >
        <Controller
          name="newPassword"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="reset-new-password"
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
              id="reset-confirm-password"
              label="Yeni şifre (tekrar)"
              type="password"
              autoComplete="new-password"
              error={errors.confirmPassword?.message}
            />
          )}
        />
        <FormError error={mutation.error} />
        <Button
          type="submit"
          disabled={mutation.isPending}
          className="w-full"
          size="lg"
        >
          Şifreyi kaydet
        </Button>
      </form>
    </AuthLayout>
  )
}
