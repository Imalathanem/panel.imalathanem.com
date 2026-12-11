import type { User } from '@/types/auth.types'
import { useState } from 'react'
import { RolePicker } from './RolePicker'
import { RoleEditorDialog } from './RoleEditorDialog'
import type { RoleCatalog, RoleOption } from '@/services/roles.service'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import {
  createMemberSchema,
  type CreateMemberFormValues,
} from '@/schemas/member.schema'
import { usersService } from '@/services/users.service'

interface AddMemberDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  catalog: RoleCatalog
  roles: RoleOption[]
  onCreated: (member: User) => void
}

export function AddMemberDialog({
  open,
  onOpenChange,
  catalog,
  roles,
  onCreated,
}: AddMemberDialogProps) {
  const [editorOpen, setEditorOpen] = useState(false)
  const queryClient = useQueryClient()

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<CreateMemberFormValues>({
    resolver: zodResolver(createMemberSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      role: '',
    },
  })

  const createMutation = useMutation({
    mutationFn: usersService.create,
    onSuccess: (member) => {
      reset({
        name: '',
        email: '',
        phone: '',
        role: '',
      })
      toast.success('Ekip üyesi eklendi')
      void queryClient.invalidateQueries({ queryKey: ['users'] })
      onCreated(member)
      onOpenChange(false)
    },
  })

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange} title="Üye ekle">
        <form
          className="space-y-4"
          onSubmit={handleSubmit((values) => createMutation.mutate(values))}
        >
          <Controller
            name="name"
            control={control}
            render={({ field }) => (
              <FormField
                {...field}
                id="member-name"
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
                id="member-email"
                label="E-posta (isteğe bağlı)"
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
                id="member-phone"
                label="Telefon (isteğe bağlı)"
                error={errors.phone?.message}
              />
            )}
          />
          <Controller
            name="role"
            control={control}
            render={({ field }) => (
              <RolePicker
                catalog={catalog}
                roles={roles}
                value={field.value}
                onChange={field.onChange}
                error={errors.role?.message}
              />
            )}
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => setEditorOpen(true)}
          >
            Yeni rol oluştur
          </Button>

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
      </Dialog>
      {editorOpen ? (
        <RoleEditorDialog
          catalog={catalog}
          onClose={() => setEditorOpen(false)}
          onSaved={(role) =>
            setValue('role', role.id, { shouldValidate: true })
          }
        />
      ) : null}
    </>
  )
}
