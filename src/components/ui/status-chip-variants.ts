import { cva } from 'class-variance-authority'

/**
 * imalathanem.com'daki `.chip` portu.
 * Nokta ve kenarlık --status-*, etiket metni --status-*-text kullanır:
 * tint üzerinde ham durum rengi AA'yı geçmiyor.
 */
export const statusChipVariants = cva(
  'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[0.6875rem] font-semibold leading-5',
  {
    variants: {
      tone: {
        wait: 'border-status-wait/35 bg-status-wait/10 text-status-wait-text',
        run: 'border-status-run/35 bg-status-run/10 text-status-run-text',
        ship: 'border-status-ship/35 bg-status-ship/10 text-status-ship-text',
        ok: 'border-status-ok/35 bg-status-ok/10 text-status-ok-text',
      },
    },
    defaultVariants: {
      tone: 'wait',
    },
  },
)

export const statusDotVariants = cva('size-1.5 shrink-0 rounded-full', {
  variants: {
    tone: {
      wait: 'bg-status-wait',
      run: 'bg-status-run',
      ship: 'bg-status-ship',
      ok: 'bg-status-ok',
    },
  },
  defaultVariants: {
    tone: 'wait',
  },
})
