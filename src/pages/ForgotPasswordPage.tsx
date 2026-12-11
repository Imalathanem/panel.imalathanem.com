import { loginIdentityField } from '@/schemas/auth.schema'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { AuthLayout } from '@/components/AuthLayout'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { authService } from '@/services/auth.service'

const forgotSchema = z.object({
  email: loginIdentityField,
})

type ForgotFormValues = z.infer<typeof forgotSchema>

/**
 * Sunucu her durumda aynı yanıtı verir; ekran da e-postanın kayıtlı olup
 * olmadığını söylemez.
 */
export function ForgotPasswordPage() {
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotFormValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  })

  const mutation = useMutation({
    mutationFn: (values: ForgotFormValues) =>
      authService.forgotPassword(values.email),
  })

  return (
    <AuthLayout
      title="Şifremi unuttum"
      subtitle="E-posta adresinizi veya cep telefonu numaranızı girin, şifre sıfırlama bağlantısı gönderelim."
      footer={
        <Link className="font-medium text-foreground underline" to="/giris">
          Girişe dön
        </Link>
      }
    >
      {mutation.isSuccess ? (
        <p
          role="status"
          className="rounded-md bg-muted px-3 py-3 text-sm leading-relaxed"
        >
          Girdiğiniz e-posta veya cep telefonu kayıtlıysa bir sıfırlama
          bağlantısı gönderdik. Bağlantı 30 dakika geçerlidir.
        </p>
      ) : (
        <form
          className="space-y-4"
          onSubmit={handleSubmit((values) => mutation.mutate(values))}
        >
          <Controller
            name="email"
            control={control}
            render={({ field }) => (
              <FormField
                {...field}
                id="forgot-email"
                label="E-posta veya cep telefonu"
                type="text"
                autoComplete="username"
                placeholder="ornek@imalathane.com"
                error={errors.email?.message}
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
            Sıfırlama bağlantısı gönder
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
