import { useId, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { FormError } from '@/components/FormError'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import {
  expandRolePermissions,
  rolesQueryKey,
  rolesService,
  type CustomRole,
  type RoleCatalog,
} from '@/services/roles.service'

export function RoleEditorDialog({
  catalog,
  role,
  onClose,
  onSaved,
}: {
  catalog: RoleCatalog
  role?: CustomRole
  onClose: () => void
  onSaved?: (role: CustomRole) => void
}) {
  const id = useId()
  const [name, setName] = useState(role?.name ?? '')
  const [selected, setSelected] = useState<string[]>(
    role?.selectedPermissions ?? [],
  )
  const [template, setTemplate] = useState('')
  const expanded = expandRolePermissions(catalog, selected)
  const required = new Set(
    selected.flatMap((permission) =>
      [...expandRolePermissions(catalog, [permission])].filter(
        (id) => id !== permission,
      ),
    ),
  )
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: () =>
      rolesService.save(role?.id, { name: name.trim(), permissions: selected }),
    onSuccess: (saved) => {
      queryClient.setQueryData<RoleCatalog>(
        rolesQueryKey,
        (current) =>
          current && {
            ...current,
            roles: [
              ...current.roles.filter(({ id }) => id !== saved.id),
              saved,
            ].sort((a, b) => a.name.localeCompare(b.name, 'tr')),
          },
      )
      void queryClient.invalidateQueries({ queryKey: rolesQueryKey })
      void queryClient.invalidateQueries({ queryKey: ['users'] })
      onSaved?.(saved)
      onClose()
    },
  })

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !save.isPending) onClose()
      }}
      title={role ? 'Rolü düzenle' : 'Yeni rol oluştur'}
      description={
        role
          ? 'Bu değişiklik, rolün atandığı tüm üyelere uygulanır.'
          : undefined
      }
      className="max-h-[calc(100dvh-2rem)] w-[min(48rem,calc(100vw-2rem))] overflow-y-auto"
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          save.mutate()
        }}
      >
        <FormField
          id={`${id}-name`}
          label="Rol adı"
          value={name}
          maxLength={80}
          required
          onChange={(event) => setName(event.target.value)}
        />
        {!role ? (
          <div className="space-y-2">
            <Label htmlFor={`${id}-template`}>Başlangıç şablonu</Label>
            <Select
              id={`${id}-template`}
              value={template}
              onChange={(event) => {
                setTemplate(event.target.value)
                const preset = catalog.presets.find(
                  ({ id }) => id === event.target.value,
                )
                const permissions = preset?.permissions ?? []
                setSelected(
                  permissions.filter(
                    (permission) =>
                      !permissions.some(
                        (other) =>
                          other !== permission &&
                          expandRolePermissions(catalog, [other]).has(
                            permission,
                          ),
                      ),
                  ),
                )
              }}
            >
              <option value="">Boş rol</option>
              {catalog.presets.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.name}
                </option>
              ))}
            </Select>
          </div>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-2">
          {catalog.groups.map((group) => (
            <fieldset
              key={group.label}
              className="space-y-2 rounded-lg border p-3"
            >
              <legend className="px-1 text-sm font-semibold">
                {group.label}
              </legend>
              {group.options.map((option) => (
                <label
                  key={option.id}
                  className="flex items-start gap-2 text-sm"
                >
                  <input
                    type="checkbox"
                    className="mt-1 accent-primary"
                    checked={expanded.has(option.id)}
                    disabled={required.has(option.id)}
                    onChange={(event) =>
                      setSelected(
                        event.target.checked
                          ? [...selected, option.id]
                          : selected.filter(
                              (permission) => permission !== option.id,
                            ),
                      )
                    }
                  />
                  <span>
                    {option.label}
                    {required.has(option.id) ? (
                      <span className="block text-xs text-muted-foreground">
                        Seçili işlemler için gerekli
                      </span>
                    ) : null}
                  </span>
                </label>
              ))}
            </fieldset>
          ))}
        </div>
        <FormError error={save.error} />
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {expanded.size} yetki seçili
          </p>
          <Button
            type="submit"
            disabled={!name.trim() || !selected.length || save.isPending}
          >
            {save.isPending ? 'Kaydediliyor…' : 'Rolü kaydet'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
