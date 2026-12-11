import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { AuthLayout } from '@/components/AuthLayout'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'
import { FormError } from '@/components/FormError'
import { loginSchema, type LoginFormValues } from '@/schemas/auth.schema'
import { authService } from '@/services/auth.service'

export function LoginPage() {
  const navigate = useNavigate()
  const { setProfile } = useAuth()

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  const loginMutation = useMutation({
    mutationFn: authService.login,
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
      title="Giriş yap"
      subtitle="İmalathane hesabınızla panele erişin."
      footer={
        <>
          Hesabınız yok mu?{' '}
          <Link className="font-medium text-foreground underline" to="/kayit">
            Kayıt olun
          </Link>
        </>
      }
    >
      <form
        className="space-y-4"
        onSubmit={handleSubmit((values) => loginMutation.mutate(values))}
      >
        <Controller
          name="email"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="email"
              label="E-posta veya cep telefonu"
              type="text"
              autoComplete="username"
              placeholder="ornek@imalathane.com"
              error={errors.email?.message}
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
              autoComplete="current-password"
              placeholder="••••••••"
              error={errors.password?.message}
            />
          )}
        />

        <div className="-mt-1 text-right">
          <Link
            to="/sifremi-unuttum"
            className="text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
          >
            Şifremi unuttum
          </Link>
        </div>

        <FormError error={loginMutation.error} />

        <Button
          type="submit"
          disabled={loginMutation.isPending}
          className="w-full"
          size="lg"
        >
          {loginMutation.isPending ? 'Giriş yapılıyor...' : 'Giriş yap'}
        </Button>
      </form>
    </AuthLayout>
  )
}
