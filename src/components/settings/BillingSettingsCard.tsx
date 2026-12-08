import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useAuth } from '@/hooks/useAuth'
import { billingSchema, type BillingFormValues } from '@/schemas/billing.schema'
import { organizationsService } from '@/services/organizations.service'

const EMPTY: BillingFormValues = {
  legalName: '',
  taxNumber: '',
  taxOffice: '',
  address: '',
  district: '',
  city: '',
  phone: '',
  email: '',
  iban: '',
  invoiceSeries: 'IMA',
}

/** Faturanin satici blogu. Eksikse fatura kesilemez; sunucu da reddeder. */
export function BillingSettingsCard() {
  const { profile, setProfile } = useAuth()
  const billing = profile?.organization.billing

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<BillingFormValues>({
    resolver: zodResolver(billingSchema),
    defaultValues: billing ? { ...billing, iban: billing.iban ?? '' } : EMPTY,
  })

  const mutation = useMutation({
    mutationFn: (values: BillingFormValues) =>
      organizationsService.updateBilling({
        ...values,
        iban: values.iban || null,
      }),
    onSuccess: (organization) => {
      if (profile) setProfile({ ...profile, organization })
      reset(
        organization.billing
          ? { ...organization.billing, iban: organization.billing.iban ?? '' }
          : EMPTY,
      )
      toast.success('Fatura bilgileri kaydedildi')
    },
  })

  if (profile?.user.role !== 'owner') return null

  const field = (name: keyof BillingFormValues, label: string, extra = {}) => (
    <FormField
      id={`billing-${name}`}
      label={label}
      error={errors[name]?.message}
      {...register(name)}
      {...extra}
    />
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>Fatura bilgileri</CardTitle>
        <CardDescription>
          Kestiğiniz faturalarda satıcı olarak bu bilgiler yazılır.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={handleSubmit((values) => mutation.mutate(values))}
        >
          <div className="sm:col-span-2">{field('legalName', 'Unvan')}</div>
          {field('taxNumber', 'VKN / TCKN', { inputMode: 'numeric' })}
          {field('taxOffice', 'Vergi dairesi')}
          <div className="sm:col-span-2">{field('address', 'Adres')}</div>
          {field('district', 'İlçe')}
          {field('city', 'İl')}
          {field('phone', 'Telefon')}
          {field('email', 'E-posta', { type: 'email' })}
          {field('iban', 'IBAN (fatura altına yazılır)')}
          {field('invoiceSeries', 'Fatura seri öneki', { maxLength: 3 })}
          <div className="flex items-center justify-end gap-3 sm:col-span-2">
            <FormError error={mutation.error} />
            <Button type="submit" disabled={!isDirty || mutation.isPending}>
              {mutation.isPending ? 'Kaydediliyor...' : 'Kaydet'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
