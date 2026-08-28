import type { ComponentType } from 'react'
import type { ProcessStep } from '@/lib/process'
import { ImalatStepForm } from './ImalatStepForm'
import { MontajStepForm } from './MontajStepForm'
import { OlcuStepForm } from './OlcuStepForm'
import { TeklifStepForm } from './TeklifStepForm'
import { TeslimatStepForm } from './TeslimatStepForm'
import type { StepFormProps } from './step-form.types'

interface StepFormEntry {
  Component: ComponentType<StepFormProps>
  /** Adım formunun altında görünen kısa açıklama. */
  hint: string
}

export const STEP_FORMS: Record<ProcessStep, StepFormEntry> = {
  olcu: {
    Component: OlcuStepForm,
    hint: 'Sahada alınan ölçüler, fotoğraf ve belgeler.',
  },
  teklif: {
    Component: TeklifStepForm,
    hint: 'Adım, onaylı bir teklif olduğunda kaydedilebilir.',
  },
  imalat: {
    Component: ImalatStepForm,
    hint: 'İşi yapacak usta ve üretim süreci notları.',
  },
  teslimat: {
    Component: TeslimatStepForm,
    hint: 'Sevkiyatı yapacak şoför ve sevkiyat notları.',
  },
  montaj: {
    Component: MontajStepForm,
    hint: 'Montajı yapacak usta ve montaj notları.',
  },
}

export type { StepFormProps }
