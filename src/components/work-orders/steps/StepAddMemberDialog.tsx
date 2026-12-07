import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { createPortal } from 'react-dom'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import type { ProcessStep } from '@/lib/process'
import {
  createStepMemberSchema,
  type CreateStepMemberFormValues,
} from '@/schemas/member.schema'
import { workOrdersService } from '@/services/work-orders.service'
import type { StepMember } from '@/types/work-order.types'

interface StepAddMemberDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  stepKey: ProcessStep
  title: string
  onCreated: (member: StepMember) => void
}

/**
 * Adım formundan ekip üyesi. Rol istemciden gitmez: sunucu `:key`'den türetir.
 */
export function StepAddMemberDialog({
  open,
  onOpenChange,
  stepKey,
  title,
  onCreated,
}: StepAddMemberDialogProps) {
  const queryClient = useQueryClient()

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateStepMemberFormValues>({
    resolver: zodResolver(createStepMemberSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
    },
  })

  const createMutation = useMutation({
    mutationFn: (values: CreateStepMemberFormValues) =>
      workOrdersService.createStepMember(stepKey, values),
    onSuccess: async (member) => {
      reset({ name: '', email: '', phone: '', password: '' })
      toast.success('Ekip üyesi eklendi')
      await queryClient.invalidateQueries({
        queryKey: ['work-orders', 'step-members', stepKey],
      })
      await queryClient.invalidateQueries({ queryKey: ['users'] })
      onCreated(member)
      onOpenChange(false)
    },
  })

  return createPortal(
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description="Bu kişi ekibe eklenir ve bu adımın rolünü alır."
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          // Portal DOM'da ayri olsa da React submit olayi agaca bubble eder;
          // ust adim formunun da gonderilmesini engelle.
          event.stopPropagation()
          void handleSubmit((values) => createMutation.mutate(values))(event)
        }}
      >
        <Controller
          name="name"
          control={control}
          render={({ field }) => (
            <FormField
              {...field}
              id="step-member-name"
              label="Ad soyad"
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
              id="step-member-email"
              label="E-posta"
              type="email"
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
              id="step-member-phone"
              label="Telefon"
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
              id="step-member-password"
              label="Şifre"
              type="password"
              error={errors.password?.message}
            />
          )}
        />

        <FormError error={createMutation.error} />

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Vazgeç
          </Button>
          <Button type="submit" disabled={createMutation.isPending}>
            {createMutation.isPending ? 'Ekleniyor...' : 'Üye ekle'}
          </Button>
        </div>
      </form>
    </Dialog>,
    document.body,
  )
}
