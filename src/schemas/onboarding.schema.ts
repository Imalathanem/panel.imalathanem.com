import { z } from 'zod'
import { PROCESS_STEPS } from '@/lib/process'

export const onboardingSchema = z.object({
  steps: z
    .array(z.enum(PROCESS_STEPS))
    .min(1, 'En az bir süreç adımı seçmelisiniz'),
})

export type OnboardingFormValues = z.infer<typeof onboardingSchema>
