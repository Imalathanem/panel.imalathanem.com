import { getApiErrorMessage } from '@/lib/api'

interface FormErrorProps {
  error: unknown
}

export function FormError({ error }: FormErrorProps) {
  if (!error) return null

  return (
    <p
      role="alert"
      className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
    >
      {getApiErrorMessage(error)}
    </p>
  )
}
