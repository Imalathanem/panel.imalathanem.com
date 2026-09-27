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
    hint: 'Ürün satırları girin; birim fiyat ile satır ve toplam tutar hesaplanır.',
  },
  teklif: {
    Component: TeklifStepForm,
    hint: 'Teklif ekleyin ve onaylayın; adım onaylı teklifle tamamlanır.',
  },
  imalat: {
    Component: ImalatStepForm,
    hint: 'Usta ataması zorunlu değil; birden fazla usta seçilebilir. Kayıttan sonra da usta eklenebilir.',
  },
  teslimat: {
    Component: TeslimatStepForm,
    hint: 'Şoför ataması zorunlu değil. Kayıttan sonra da şoför değiştirilebilir.',
  },
  montaj: {
    Component: MontajStepForm,
    hint: 'Usta ataması zorunlu değil; birden fazla usta seçilebilir. Kayıttan sonra da usta eklenebilir.',
  },
}

export type { StepFormProps }
