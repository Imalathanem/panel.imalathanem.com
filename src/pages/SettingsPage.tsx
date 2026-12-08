import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useMemo, useState } from 'react'
import { FormError } from '@/components/FormError'
import { PageHeader } from '@/components/PageHeader'
import { ProcessRail } from '@/components/process/ProcessRail'
import { ProcessStepPicker } from '@/components/process/ProcessStepPicker'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { BillingSettingsCard } from '@/components/settings/BillingSettingsCard'
import { useAuth } from '@/hooks/useAuth'
import { ROLE_LABELS, STEP_TO_ROLES, type ProcessStep } from '@/lib/process'
import {
  onboardingSchema,
  type OnboardingFormValues,
} from '@/schemas/onboarding.schema'
import { organizationsService } from '@/services/organizations.service'
import { usersService } from '@/services/users.service'

export function SettingsPage() {
  const { profile, setProfile } = useAuth()
  const queryClient = useQueryClient()
  const [saved, setSaved] = useState(false)

  const organization = profile?.organization
  const initialSteps = useMemo(
    () => organization?.processSteps ?? [],
    [organization?.processSteps],
  )

  const usersQuery = useQuery({
    queryKey: ['users'],
    queryFn: usersService.list,
  })

  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<OnboardingFormValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      steps: initialSteps,
    },
  })

  const watchedSteps = useWatch({ control, name: 'steps' })
  const selectedSteps = useMemo(() => watchedSteps ?? [], [watchedSteps])

  const warnings = useMemo(() => {
    const users = usersQuery.data ?? []
    const removed = initialSteps.filter((step) => !selectedSteps.includes(step))
    const messages: string[] = []

    for (const step of removed) {
      const roles = STEP_TO_ROLES[step]
      const affected = users.filter(
        (user) =>
          user.role !== 'owner' &&
          roles.includes(user.role as (typeof roles)[number]) &&
          user.status === 'active',
      )
      if (affected.length > 0) {
        messages.push(
          `${ROLE_LABELS[roles[0]!]} rolündeki ${affected.length} üye seçili adımlarla uyumsuz kalacak`,
        )
      }
    }

    return messages
  }, [initialSteps, selectedSteps, usersQuery.data])

  const saveMutation = useMutation({
    mutationFn: (steps: ProcessStep[]) =>
      organizationsService.updateProcessSteps(steps),
    onSuccess: (organizationResult) => {
      if (profile) {
        setProfile({
          ...profile,
          organization: organizationResult,
        })
      }
      void queryClient.invalidateQueries({ queryKey: ['auth', 'me'] })
      setSaved(true)
      window.setTimeout(() => setSaved(false), 2500)
    },
  })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ayarlar"
        description="İmalathane bilgileri ve süreç yapılandırması"
      />

      <Card>
        <CardHeader>
          <CardTitle>İmalathane bilgileri</CardTitle>
          <CardDescription>
            Organizasyon adı şu an salt okunur — API’de güncelleme endpoint’i
            yok.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div>
            <p className="text-[0.6875rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">
              Ad
            </p>
            <p className="mt-0.5 font-medium">{organization?.name ?? '—'}</p>
          </div>
          <div>
            <p className="text-[0.6875rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">
              Slug
            </p>
            <p className="mono mt-0.5">{organization?.slug ?? '—'}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>İmalat süreci</CardTitle>
          <CardDescription>
            Adımları sürükleyerek sıralayın. Sıra ve seçim, yeni açılan iş
            emirlerinde kullanılır; açık iş emirleri etkilenmez. Adımları
            değiştirmek rollerin görünürlüğünü de etkiler.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-6"
            onSubmit={handleSubmit((values) => {
              setSaved(false)
              saveMutation.mutate(values.steps)
            })}
          >
            <Controller
              name="steps"
              control={control}
              render={({ field }) => (
                <ProcessStepPicker
                  value={field.value}
                  onChange={field.onChange}
                  disabled={saveMutation.isPending}
                />
              )}
            />

            {errors.steps ? (
              <p className="text-sm text-destructive">{errors.steps.message}</p>
            ) : null}

            {selectedSteps.length > 0 ? (
              <div>
                <p className="mb-2 text-xs font-bold tracking-[0.1em] text-muted-foreground uppercase">
                  Önizleme
                </p>
                <ProcessRail steps={selectedSteps} />
              </div>
            ) : null}

            {warnings.length > 0 ? (
              <ul className="space-y-1 rounded-md border border-status-run/35 bg-status-run/10 px-3 py-2 text-sm text-status-run-text">
                {warnings.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            ) : null}

            <FormError error={saveMutation.error} />

            <div className="flex items-center gap-3">
              <Button
                type="submit"
                disabled={saveMutation.isPending || !isDirty}
              >
                {saveMutation.isPending ? 'Kaydediliyor...' : 'Kaydet'}
              </Button>
              {saved ? (
                <p className="text-sm font-medium text-status-ok-text">
                  Kaydedildi
                </p>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>

      <BillingSettingsCard />
    </div>
  )
}
