import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { AuthLayout } from '@/components/AuthLayout'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'
import { FormError } from '@/components/FormError'
import {
  registerSchema,
  type RegisterFormValues,
} from '@/schemas/auth.schema'
import { LEGAL_LINKS } from '@/lib/site'
import { authService } from '@/services/auth.service'

export function RegisterPage() {
  const navigate = useNavigate()
  const { setProfile } = useAuth()

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      organizationName: '',
      name: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  })

  const registerMutation = useMutation({
    mutationFn: authService.register,
    onSuccess: (session) => {
      setProfile({
        user: session.user,
        organization: session.organization,
      })
      navigate('/', { replace: true })
    },
  })

  return (
    <AuthLayout
      title="Kayıt ol"
      subtitle="İmalathanenizi oluşturun ve paneli kullanmaya başlayın."
      footer={
        <>
          Zaten hesabınız var mı?{' '}
          <Link className="font-medium text-foreground underline" to="/giris">
            Giriş yapın
          </Link>
        </>
      }
    >
      <form
        className="space-y-4"
        onSubmit={handleSubmit((values) => {
          const payload = {
            organizationName: values.organizationName,
            name: values.name,
            email: values.email,
            phone: values.phone,
            password: values.password,
            acceptTerms: values.acceptTerms,
          }

          registerMutation.mutate(payload)
        })}
      >
        <Controller
          name="organizationName"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="organizationName"
              label="İmalathane adı"
              autoComplete="organization"
              placeholder="Örnek Metal Atölyesi"
              error={errors.organizationName?.message}
            />
          )}
        />

        <Controller
          name="name"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="name"
              label="Ad soyad"
              autoComplete="name"
              placeholder="Adınız Soyadınız"
              error={errors.name?.message}
            />
          )}
        />

        <Controller
          name="email"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="email"
              label="E-posta"
              type="email"
              autoComplete="email"
              placeholder="ornek@imalathane.com"
              error={errors.email?.message}
            />
          )}
        />

        <Controller
          name="phone"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="phone"
              label="Telefon"
              type="tel"
              autoComplete="tel"
              placeholder="05XX XXX XX XX"
              error={errors.phone?.message}
            />
          )}
        />

        <Controller
          name="password"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="password"
              label="Şifre"
              type="password"
              autoComplete="new-password"
              placeholder="En az 8 karakter"
              error={errors.password?.message}
            />
          )}
        />

        <Controller
          name="confirmPassword"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="confirmPassword"
              label="Şifre tekrar"
              type="password"
              autoComplete="new-password"
              placeholder="Şifrenizi tekrar girin"
              error={errors.confirmPassword?.message}
            />
          )}
        />

        <Controller
          name="acceptTerms"
          control={control}
          render={({ field }) => (
            <div className="space-y-1">
              <label className="flex items-start gap-2.5 text-sm leading-snug">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 shrink-0 accent-primary"
                  checked={field.value}
                  onChange={(event) => field.onChange(event.target.checked)}
                  onBlur={field.onBlur}
                  aria-invalid={Boolean(errors.acceptTerms)}
                />
                <span className="text-muted-foreground">
                  <a
                    href={LEGAL_LINKS.terms}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-foreground underline"
                  >
                    Kullanım Koşulları
                  </a>
                  {'’nı okudum, kabul ediyorum. '}
                  <a
                    href={LEGAL_LINKS.kvkk}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-foreground underline"
                  >
                    KVKK Aydınlatma Metni
                  </a>
                  {'’ni okudum.'}
                </span>
              </label>
              {errors.acceptTerms ? (
                <p className="text-[0.8rem] font-medium text-destructive">
                  {errors.acceptTerms.message}
                </p>
              ) : null}
            </div>
          )}
        />

        <FormError error={registerMutation.error} />

        <Button
          type="submit"
          disabled={registerMutation.isPending}
          className="w-full"
          size="lg"
        >
          {registerMutation.isPending ? 'Kayıt oluşturuluyor...' : 'Kayıt ol'}
        </Button>
      </form>
    </AuthLayout>
  )
}
