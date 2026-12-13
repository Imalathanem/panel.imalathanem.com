import type { VariantProps } from 'class-variance-authority'
import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'
import { statusChipVariants, statusDotVariants } from './status-chip-variants'

interface StatusChipProps
  extends
    HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof statusChipVariants> {}

function StatusChip({ className, tone, children, ...props }: StatusChipProps) {
  return (
    <span className={cn(statusChipVariants({ tone }), className)} {...props}>
      <span className={statusDotVariants({ tone })} aria-hidden="true" />
      {children}
    </span>
  )
}

export { StatusChip }
export type { StatusChipProps }
