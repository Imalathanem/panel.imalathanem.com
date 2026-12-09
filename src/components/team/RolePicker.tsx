import { useId } from 'react'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import type { RoleCatalog, RoleOption } from '@/services/roles.service'

export function RolePicker({
  catalog,
  roles,
  value,
  onChange,
  error,
}: {
  catalog: RoleCatalog
  roles: RoleOption[]
  value: string
  onChange: (id: string) => void
  error?: string
}) {
  const id = useId()
  const selected = roles.find((role) => role.id === value)
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>Rol</Label>
      <Select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-summary`}
      >
        <option value="">Rol seçin</option>
        {roles.map((role) => (
          <option key={role.id} value={role.id}>
            {role.name}
          </option>
        ))}
      </Select>
      <div id={`${id}-summary`} aria-live="polite">
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        {selected ? (
          <ul className="max-h-32 space-y-1 overflow-auto rounded-md border p-2 text-sm text-muted-foreground">
            {catalog.groups
              .flatMap(({ options }) => options)
              .filter(({ id: permission }) =>
                selected.permissions.includes(permission),
              )
              .map(({ id: permission, label }) => (
                <li key={permission}>{label}</li>
              ))}
          </ul>
        ) : null}
      </div>
    </div>
  )
}
