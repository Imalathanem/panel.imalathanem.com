import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { STOCK_UNIT_LABELS } from '@/lib/stock'
import { cn } from '@/lib/utils'
import { STOCK_UNITS, type StockUnit } from '@/types/stock.types'

interface UnitPickerProps {
  idPrefix: string
  /** Ürünün iş emrinde seçilebileceği birimler. */
  units: StockUnit[]
  /** Stok takip birimi: miktar bu birimden sayılır, units içinde olmak zorunda. */
  unit: StockUnit
  onUnitsChange: (units: StockUnit[]) => void
  onUnitChange: (unit: StockUnit) => void
  unitsError?: string
  unitError?: string
}

/**
 * Bir ürün birden fazla birimde sipariş edilebilir (örneğin hem metre hem m²).
 * Miktar dönüşümü yapılmaz: stok tek bir takip biriminden sayılır, seçilebilir
 * birimler yalnızca iş emrinde hangi birimin girilebileceğini belirler.
 */
export function UnitPicker({
  idPrefix,
  units,
  unit,
  onUnitsChange,
  onUnitChange,
  unitsError,
  unitError,
}: UnitPickerProps) {
  const showTrackUnitSelect = units.length > 1
  const singleTrackUnit = units.length === 1 ? units[0] : null

  const toggle = (candidate: StockUnit) => {
    const selected = units.includes(candidate)
      ? units.filter((item) => item !== candidate)
      : [...units, candidate]

    if (selected.length === 0) {
      // Son birim de kaldırılamaz: ürünün en az bir birimi olmalı.
      return
    }

    onUnitsChange(selected)

    if (selected.length === 1) {
      onUnitChange(selected[0] as StockUnit)
      return
    }

    // Takip birimi listeden çıktıysa kalanların ilkine kaydır.
    if (!selected.includes(unit)) {
      onUnitChange(selected[0] as StockUnit)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${idPrefix}-units`}>Satış birimleri</Label>
        <div
          id={`${idPrefix}-units`}
          className="flex flex-wrap gap-2"
          role="group"
          aria-describedby={unitsError ? `${idPrefix}-units-error` : undefined}
        >
          {STOCK_UNITS.map((candidate) => {
            const checked = units.includes(candidate)
            return (
              <label
                key={candidate}
                className={cn(
                  'cursor-pointer rounded-md border px-3 py-1.5 text-sm select-none',
                  checked
                    ? 'border-primary bg-primary/5 font-semibold'
                    : 'border-input text-muted-foreground hover:bg-accent/40',
                )}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={checked}
                  onChange={() => toggle(candidate)}
                />
                {STOCK_UNIT_LABELS[candidate]}
              </label>
            )
          })}
        </div>
        <p className="text-xs text-muted-foreground">
          İş emri açılırken bu birimlerden biri seçilir.
        </p>
        {unitsError ? (
          <p
            id={`${idPrefix}-units-error`}
            className="text-sm text-destructive"
          >
            {unitsError}
          </p>
        ) : null}
      </div>

      {showTrackUnitSelect ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${idPrefix}-unit`}>Stok takip birimi</Label>
          <p className="text-xs text-muted-foreground">
            Birden fazla satış birimi seçildi; eldeki miktar hangi birimden
            sayılacak?
          </p>
          <Select
            id={`${idPrefix}-unit`}
            value={unit}
            onChange={(event) => onUnitChange(event.target.value as StockUnit)}
          >
            {units.map((candidate) => (
              <option key={candidate} value={candidate}>
                {STOCK_UNIT_LABELS[candidate]}
              </option>
            ))}
          </Select>
          {unitError ? (
            <p className="text-sm text-destructive">{unitError}</p>
          ) : null}
        </div>
      ) : singleTrackUnit ? (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Stok takip birimi:</span>
          <span className="rounded-md border border-border bg-muted/40 px-2 py-0.5 font-medium">
            {STOCK_UNIT_LABELS[singleTrackUnit]}
          </span>
        </div>
      ) : null}
    </div>
  )
}
