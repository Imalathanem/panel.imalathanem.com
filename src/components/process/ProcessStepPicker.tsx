import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Check, GripVertical } from 'lucide-react'
import {
  PROCESS_STEP_LABELS,
  PROCESS_STEPS,
  ROLE_LABELS,
  STEP_TO_ROLES,
  type ProcessStep,
} from '@/lib/process'
import { cn } from '@/lib/utils'

interface ProcessStepPickerProps {
  value: ProcessStep[]
  onChange: (steps: ProcessStep[]) => void
  disabled?: boolean
}

/**
 * Onboarding ve Ayarlar aynı seçiciyi kullanır. Seçilen adımlar sürüklenerek
 * sıralanır — sıra artık anlamlı: iş emri açılırken bu sırayla kopyalanır.
 */
export function ProcessStepPicker({
  value,
  onChange,
  disabled,
}: ProcessStepPickerProps) {
  const sensors = useSensors(
    // Kucuk bir esik: kutuyu isaretleme tiklamasi surukleme sayilmasin.
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  const unused = PROCESS_STEPS.filter((step) => !value.includes(step))

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const from = value.indexOf(active.id as ProcessStep)
    const to = value.indexOf(over.id as ProcessStep)
    if (from < 0 || to < 0) return

    onChange(arrayMove(value, from, to))
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2.5">
        <p className="text-[0.6875rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">
          Seçili adımlar
        </p>

        {value.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
            Aşağıdan en az bir adım seçin.
          </p>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={value}
              strategy={verticalListSortingStrategy}
            >
              <ul className="space-y-2.5">
                {value.map((step, index) => (
                  <SortableStepRow
                    key={step}
                    step={step}
                    index={index}
                    disabled={disabled}
                    onRemove={() =>
                      onChange(value.filter((candidate) => candidate !== step))
                    }
                  />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        )}
      </div>

      {unused.length > 0 ? (
        <div className="space-y-2.5">
          <p className="text-[0.6875rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">
            Kullanılmayan adımlar
          </p>
          <ul className="space-y-2.5">
            {unused.map((step) => (
              <li key={step}>
                <StepToggleLabel
                  step={step}
                  checked={false}
                  disabled={disabled}
                  /* Isaretlenen adim listenin sonuna eklenir; sirayi kullanici kurar. */
                  onToggle={() => onChange([...value, step])}
                />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

function SortableStepRow({
  step,
  index,
  disabled,
  onRemove,
}: {
  step: ProcessStep
  index: number
  disabled?: boolean
  onRemove: () => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: step, disabled })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'flex items-stretch gap-2 rounded-lg border border-primary bg-primary/5',
        isDragging && 'z-10 shadow-lg',
        disabled && 'opacity-60',
      )}
    >
      {/* Surukleme yalnizca tutamaktan: satirin tamami label, tiklama ile cakisir. */}
      <button
        type="button"
        className={cn(
          'flex shrink-0 items-center rounded-l-lg px-2 text-muted-foreground',
          disabled ? 'cursor-not-allowed' : 'cursor-grab active:cursor-grabbing',
          'hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        )}
        aria-label={`${PROCESS_STEP_LABELS[step]} adımını taşı`}
        disabled={disabled}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" aria-hidden="true" />
      </button>

      <span
        aria-hidden="true"
        className="mono flex shrink-0 items-center text-xs font-bold text-muted-foreground"
      >
        {String(index + 1).padStart(2, '0')}
      </span>

      <StepToggleLabel
        step={step}
        checked
        disabled={disabled}
        onToggle={onRemove}
        className="flex-1 border-0 bg-transparent p-4 pl-2"
      />
    </li>
  )
}

function StepToggleLabel({
  step,
  checked,
  disabled,
  onToggle,
  className,
}: {
  step: ProcessStep
  checked: boolean
  disabled?: boolean
  onToggle: () => void
  className?: string
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition',
        checked
          ? 'border-primary bg-primary/5'
          : 'border-border hover:bg-accent/40',
        disabled && 'cursor-not-allowed opacity-60',
        className,
      )}
    >
      <input
        type="checkbox"
        className="sr-only"
        checked={checked}
        disabled={disabled}
        onChange={onToggle}
      />
      <span
        aria-hidden="true"
        className={cn(
          'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border',
          checked
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-input bg-card',
        )}
      >
        {checked ? <Check className="size-3.5" /> : null}
      </span>
      <span className="flex-1">
        <span className="block font-medium">{PROCESS_STEP_LABELS[step]}</span>
        <span className="text-sm text-muted-foreground">
          Rol: {STEP_TO_ROLES[step].map((role) => ROLE_LABELS[role]).join(', ')}
        </span>
      </span>
    </label>
  )
}
