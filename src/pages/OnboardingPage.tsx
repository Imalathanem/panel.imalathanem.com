import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { FormError } from '@/components/FormError'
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
import { useAuth } from '@/hooks/useAuth'
import {
  onboardingSchema,
  type OnboardingFormValues,
} from '@/schemas/onboarding.schema'
import { organizationsService } from '@/services/organizations.service'

export function OnboardingPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { profile, setProfile } = useAuth()

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<OnboardingFormValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      steps: [],
    },
  })

  const selectedSteps = useWatch({ control, name: 'steps' }) ?? []

  const saveMutation = useMutation({
    mutationFn: organizationsService.updateProcessSteps,
    onSuccess: (organization) => {
      if (profile) {
        setProfile({
          ...profile,
          organization,
        })
      }

      void queryClient.invalidateQueries({ queryKey: ['auth', 'me'] })
      navigate('/', { replace: true })
    },
  })

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <p className="text-xs font-semibold tracking-[0.18em] text-brand-dark uppercase">
            Kurulum
          </p>
          <CardTitle className="text-2xl">İmalat süreciniz</CardTitle>
          <CardDescription>
            Nasıl bir imalat süreci izliyorsunuz? Atölyenizde kullandığınız
            adımları seçin. Bu adımlara göre panelde roller açılacak.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-6"
            onSubmit={handleSubmit((values) =>
              saveMutation.mutate(values.steps),
            )}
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
                  Seçilen sıra
                </p>
                <ProcessRail steps={selectedSteps} />
              </div>
            ) : null}

            <FormError error={saveMutation.error} />

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending ? 'Kaydediliyor...' : 'Devam et'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
