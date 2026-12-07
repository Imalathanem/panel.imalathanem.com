import { FormField } from '@/components/FormField'
import { Label } from '@/components/ui/label'
import { STOCK_UNIT_LABELS } from '@/lib/stock'
import type { StockUnit, StockUnitPrices } from '@/types/stock.types'

interface UnitPricePickerProps {
  idPrefix: string
  units: StockUnit[]
  unitPrices: StockUnitPrices
  onUnitPriceChange: (unit: StockUnit, value: number) => void
  errors?: Partial<Record<StockUnit, string>>
}

/** Seçili her birim için ayrı satış fiyatı (TRY). */
export function UnitPricePicker({
  idPrefix,
  units,
  unitPrices,
  onUnitPriceChange,
  errors,
}: UnitPricePickerProps) {
  if (units.length === 0) {
    return null
  }

  return (
    <div className="space-y-3">
      <Label>Birim fiyatları (TL)</Label>
      <p className="text-xs text-muted-foreground">
        Her seçili birim için ayrı fiyat girin (ör. metre ve m² farklı olabilir).
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {units.map((unit) => (
          <FormField
            key={unit}
            id={`${idPrefix}-price-${unit}`}
            label={STOCK_UNIT_LABELS[unit]}
            type="number"
            min={0}
            step="0.01"
            value={unitPrices[unit] ?? ''}
            error={errors?.[unit]}
            onChange={(event) => {
              const raw = event.target.value
              onUnitPriceChange(unit, raw === '' ? 0 : Number(raw))
            }}
          />
        ))}
      </div>
    </div>
  )
}
