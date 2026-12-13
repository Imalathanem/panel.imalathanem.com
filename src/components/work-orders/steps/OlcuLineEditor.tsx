import { Plus, Trash2 } from 'lucide-react'
import {
  type Control,
  Controller,
  type FieldErrors,
  type UseFormSetValue,
  useFieldArray,
  useWatch,
} from 'react-hook-form'
import {
  ProductPicker,
  type PickedProduct,
} from '@/components/stock/ProductPicker'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import {
  emptyOlcuLine,
  formatOlcuMeasureTr,
  olcuLineDiscount,
  olcuLineMeasure,
  olcuLineTotal,
  olcuMeasurementSectionTitle,
  olcuQuantityLabel,
  olcuUnitPriceLabel,
  sumOlcuLineTotals,
} from '@/lib/olcu-line'
import { pickStockUnitPrice, STOCK_UNIT_LABELS } from '@/lib/stock'
import { formatQuoteAmountTr } from '@/lib/work-order'
import type { OlcuLineFormValues } from '@/schemas/work-order-step.schema'
import type { StockUnit, StockUnitPrices } from '@/types/stock.types'

/**
 * Editör yalnızca `lines` alanına dokunur. Ölçü adımı ve teklif formu farklı
 * form tipleri kullanır; ikisi de bu biçime daraltılarak (cast) verilir.
 */
export interface MeasuredLinesForm {
  lines: OlcuLineFormValues[]
}

/**
 * olcu: sahada ölçü alınır, fiyat opsiyonel ve toplam "tahmini" gösterilir.
 * teklif: fiyat zorunlu; toplamı teklif formu kendi özetinde gösterir.
 */
type LineEditorVariant = 'olcu' | 'teklif'

interface OlcuLineEditorProps {
  control: Control<MeasuredLinesForm>
  setValue: UseFormSetValue<MeasuredLinesForm>
  errors: FieldErrors<MeasuredLinesForm>
  readOnly: boolean
  onDirtyChange: (dirty: boolean) => void
  variant?: LineEditorVariant
}

export function OlcuLineEditor({
  control,
  setValue,
  errors,
  readOnly,
  onDirtyChange,
  variant = 'olcu',
}: OlcuLineEditorProps) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'lines',
  })

  const lines = useWatch({ control, name: 'lines' }) ?? []
  const total = sumOlcuLineTotals(lines)
  const isOlcu = variant === 'olcu'

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Label>{isOlcu ? 'Ölçü satırları' : 'Kalemler'}</Label>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {isOlcu
              ? 'Her ürün için ölçüyü girin. Birim fiyat stok kartından gelir.'
              : 'Ölçüden gelen kalemlerin fiyatını kontrol edin; gerekirse kalem ekleyin.'}
          </p>
        </div>
        {!readOnly ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              append(emptyOlcuLine())
              onDirtyChange(true)
            }}
          >
            <Plus className="mr-1.5 size-4" aria-hidden="true" />
            {isOlcu ? 'Satır ekle' : 'Kalem ekle'}
          </Button>
        ) : null}
      </div>

      <div className="space-y-4">
        {fields.map((field, index) => (
          <OlcuLineRow
            key={field.id}
            index={index}
            control={control}
            setValue={setValue}
            errors={errors.lines?.[index]}
            readOnly={readOnly}
            priceOptional={isOlcu}
            allowFree={!isOlcu}
            canRemove={fields.length > 1}
            onRemove={() => {
              remove(index)
              onDirtyChange(true)
            }}
            onDirtyChange={onDirtyChange}
          />
        ))}
      </div>

      {isOlcu && total > 0 ? (
        <div className="rounded-md border border-primary/30 bg-primary/5 px-4 py-3">
          <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
            Tahmini tutar (KDV hariç)
          </p>
          <p className="mono mt-0.5 text-2xl font-semibold tracking-tight">
            {formatQuoteAmountTr(total)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Yalnızca fiyatı girilen satırlar. Kesin tutar teklifte belirlenir.
          </p>
        </div>
      ) : null}
    </div>
  )
}

function OlcuLineRow({
  index,
  control,
  setValue,
  errors,
  readOnly,
  priceOptional,
  allowFree,
  canRemove,
  onRemove,
  onDirtyChange,
}: {
  index: number
  control: Control<MeasuredLinesForm>
  setValue: UseFormSetValue<MeasuredLinesForm>
  errors?: FieldErrors<MeasuredLinesForm['lines']>[number]
  readOnly: boolean
  priceOptional: boolean
  /** Teklif kalemi stok kartı yerine elle başlık ve fiyatla girilebilir. */
  allowFree: boolean
  canRemove: boolean
  onRemove: () => void
  onDirtyChange: (dirty: boolean) => void
}) {
  const line = useWatch({ control, name: `lines.${index}` }) ?? emptyOlcuLine()
  const lineTotal = olcuLineTotal(line)
  const lineDiscount = olcuLineDiscount(line)
  const measure = olcuLineMeasure(line)
  const unit = line.unit
  const isFree = allowFree && line.free
  const hasProduct = isFree || Boolean(line.productName.trim())
  const hasPrice = line.unitPrice !== ''

  const availableUnits = line.productUnits?.length ? line.productUnits : []

  const showUnitSelect = !isFree && hasProduct && availableUnits.length > 1
  const singleUnit =
    !isFree && hasProduct && availableUnits.length === 1
      ? availableUnits[0]
      : null

  const pickedProduct: PickedProduct | null = line.productName.trim()
    ? {
        id: line.productId,
        name: line.productName,
        units: availableUnits,
        unitPrices: line.productUnitPrices ?? {},
      }
    : null

  const applyUnitPrice = (nextUnit: StockUnit, prices: StockUnitPrices) => {
    const price = pickStockUnitPrice(prices, nextUnit)
    if (price > 0) {
      setValue(`lines.${index}.unitPrice`, price)
    }
  }

  const resetMeasurementFields = () => {
    setValue(`lines.${index}.width`, '')
    setValue(`lines.${index}.length`, '')
    setValue(`lines.${index}.quantity`, '')
    setValue(`lines.${index}.unitPrice`, '')
    setValue(`lines.${index}.discountValue`, '')
  }

  const handleSourceChange = (free: boolean) => {
    if (free === line.free) return
    onDirtyChange(true)
    setValue(`lines.${index}.free`, free)
    setValue(`lines.${index}.productId`, '')
    setValue(`lines.${index}.productName`, '')
    setValue(`lines.${index}.productUnits`, free ? ['adet'] : [])
    setValue(`lines.${index}.productUnitPrices`, {})
    resetMeasurementFields()
    setValue(`lines.${index}.unit`, 'adet')
    if (free) setValue(`lines.${index}.quantity`, 1)
  }

  const handleUnitChange = (next: StockUnit) => {
    onDirtyChange(true)
    if (next === 'metrekare' || next === 'metre') {
      setValue(`lines.${index}.quantity`, '')
    } else {
      setValue(`lines.${index}.width`, '')
      setValue(`lines.${index}.length`, '')
    }
    applyUnitPrice(next, line.productUnitPrices ?? {})
  }

  return (
    <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-2 border-b border-border/60 pb-3">
        <div>
          <p className="mono text-xs font-semibold text-muted-foreground">
            {priceOptional ? 'Satır' : 'Kalem'} {index + 1}
          </p>
          {line.productName.trim() ? (
            <p className="mt-0.5 text-sm font-medium">{line.productName}</p>
          ) : null}
        </div>
        {!readOnly && canRemove ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Satırı sil"
            onClick={onRemove}
          >
            <Trash2 className="size-4" />
          </Button>
        ) : null}
      </div>

      <div className="space-y-4">
        {allowFree && !readOnly ? (
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label={`Kalem ${index + 1} kaynağı`}
          >
            <Button
              type="button"
              size="sm"
              variant={isFree ? 'outline' : 'default'}
              aria-pressed={!isFree}
              onClick={() => handleSourceChange(false)}
            >
              Stoktan
            </Button>
            <Button
              type="button"
              size="sm"
              variant={isFree ? 'default' : 'outline'}
              aria-pressed={isFree}
              onClick={() => handleSourceChange(true)}
            >
              Serbest
            </Button>
          </div>
        ) : null}

        {isFree ? (
          <Controller
            name={`lines.${index}.productName`}
            control={control}
            render={({ field }) => (
              <FormField
                {...field}
                id={`olcu-line-title-${index}`}
                label="Başlık"
                placeholder="Örn. Montaj işçiliği"
                disabled={readOnly}
                error={errors?.productName?.message}
                onChange={(event) => {
                  onDirtyChange(true)
                  field.onChange(event.target.value)
                }}
              />
            )}
          />
        ) : (
          <ProductPicker
            id={`olcu-line-product-${index}`}
            label="Ürün"
            value={pickedProduct}
            error={errors?.productName?.message}
            onChange={(product) => {
              onDirtyChange(true)
              if (!product) {
                setValue(`lines.${index}.productId`, '')
                setValue(`lines.${index}.productName`, '')
                setValue(`lines.${index}.productUnits`, [])
                setValue(`lines.${index}.productUnitPrices`, {})
                resetMeasurementFields()
                return
              }

              setValue(`lines.${index}.productId`, product.id)
              setValue(`lines.${index}.productName`, product.name)
              setValue(`lines.${index}.productUnits`, product.units)
              setValue(`lines.${index}.productUnitPrices`, product.unitPrices)
              resetMeasurementFields()

              const firstUnit = product.units[0] ?? 'adet'
              setValue(`lines.${index}.unit`, firstUnit)
              applyUnitPrice(firstUnit, product.unitPrices)
            }}
          />
        )}

        {!hasProduct ? (
          <p className="rounded-md border border-dashed border-border bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
            Ölçü girmek için önce ürün seçin.
          </p>
        ) : (
          <>
            {showUnitSelect ? (
              <Controller
                name={`lines.${index}.unit`}
                control={control}
                render={({ field }) => (
                  <div className="flex flex-col gap-2">
                    <Label htmlFor={`olcu-line-unit-${index}`}>
                      Satış birimi
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Bu ürün birden fazla birimde satılabiliyor; hangi birimden
                      ölçü gireceğinizi seçin.
                    </p>
                    <Select
                      id={`olcu-line-unit-${index}`}
                      value={field.value}
                      disabled={readOnly}
                      onChange={(event) => {
                        const next = event.target.value as StockUnit
                        field.onChange(next)
                        handleUnitChange(next)
                      }}
                    >
                      {availableUnits.map((item) => (
                        <option key={item} value={item}>
                          {STOCK_UNIT_LABELS[item]}
                        </option>
                      ))}
                    </Select>
                  </div>
                )}
              />
            ) : singleUnit ? (
              <Controller
                name={`lines.${index}.unit`}
                control={control}
                render={() => (
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-muted-foreground">Satış birimi:</span>
                    <span className="rounded-md border border-border bg-muted/40 px-2 py-0.5 font-medium">
                      {STOCK_UNIT_LABELS[singleUnit]}
                    </span>
                  </div>
                )}
              />
            ) : null}

            <div className="space-y-3 rounded-md border border-border/80 bg-muted/20 p-3">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {olcuMeasurementSectionTitle(unit)}
              </p>

              <div className="grid gap-3 sm:grid-cols-2">
                {unit === 'metrekare' ? (
                  <>
                    <Controller
                      name={`lines.${index}.width`}
                      control={control}
                      render={({ field }) => (
                        <FormField
                          {...field}
                          value={field.value === '' ? '' : field.value}
                          id={`olcu-line-width-${index}`}
                          label="En (m)"
                          type="number"
                          min={0}
                          step="0.001"
                          disabled={readOnly}
                          error={errors?.width?.message}
                          onChange={(event) => {
                            onDirtyChange(true)
                            field.onChange(
                              event.target.value === ''
                                ? ''
                                : Number(event.target.value),
                            )
                          }}
                        />
                      )}
                    />
                    <Controller
                      name={`lines.${index}.length`}
                      control={control}
                      render={({ field }) => (
                        <FormField
                          {...field}
                          value={field.value === '' ? '' : field.value}
                          id={`olcu-line-length-${index}`}
                          label="Boy (m)"
                          type="number"
                          min={0}
                          step="0.001"
                          disabled={readOnly}
                          error={errors?.length?.message}
                          onChange={(event) => {
                            onDirtyChange(true)
                            field.onChange(
                              event.target.value === ''
                                ? ''
                                : Number(event.target.value),
                            )
                          }}
                        />
                      )}
                    />
                  </>
                ) : null}

                {unit === 'metre' ? (
                  <Controller
                    name={`lines.${index}.length`}
                    control={control}
                    render={({ field }) => (
                      <FormField
                        {...field}
                        value={field.value === '' ? '' : field.value}
                        id={`olcu-line-length-${index}`}
                        label="Uzunluk (m)"
                        type="number"
                        min={0}
                        step="0.001"
                        disabled={readOnly}
                        error={errors?.length?.message}
                        onChange={(event) => {
                          onDirtyChange(true)
                          field.onChange(
                            event.target.value === ''
                              ? ''
                              : Number(event.target.value),
                          )
                        }}
                      />
                    )}
                  />
                ) : null}

                {unit !== 'metrekare' && unit !== 'metre' ? (
                  <Controller
                    name={`lines.${index}.quantity`}
                    control={control}
                    render={({ field }) => (
                      <FormField
                        {...field}
                        value={field.value === '' ? '' : field.value}
                        id={`olcu-line-quantity-${index}`}
                        label={olcuQuantityLabel(unit)}
                        type="number"
                        min={0}
                        step="0.001"
                        disabled={readOnly}
                        error={errors?.quantity?.message}
                        onChange={(event) => {
                          onDirtyChange(true)
                          field.onChange(
                            event.target.value === ''
                              ? ''
                              : Number(event.target.value),
                          )
                        }}
                      />
                    )}
                  />
                ) : null}

                <Controller
                  name={`lines.${index}.unitPrice`}
                  control={control}
                  render={({ field }) => (
                    <FormField
                      {...field}
                      value={field.value === '' ? '' : field.value}
                      id={`olcu-line-price-${index}`}
                      label={olcuUnitPriceLabel(unit)}
                      type="number"
                      min={0}
                      step="0.01"
                      // Ölçü adımında fiyat stok kartından gelir, elle girilmez.
                      disabled={readOnly || priceOptional}
                      error={errors?.unitPrice?.message}
                      onChange={(event) => {
                        onDirtyChange(true)
                        field.onChange(
                          event.target.value === ''
                            ? ''
                            : Number(event.target.value),
                        )
                      }}
                    />
                  )}
                />

                {!priceOptional ? (
                  <>
                    <Controller
                      name={`lines.${index}.discountType`}
                      control={control}
                      render={({ field }) => (
                        <div className="flex flex-col gap-2">
                          <Label htmlFor={`olcu-line-discount-type-${index}`}>
                            Kalem iskontosu
                          </Label>
                          <Select
                            id={`olcu-line-discount-type-${index}`}
                            value={field.value}
                            disabled={readOnly}
                            onChange={(event) =>
                              field.onChange(event.target.value)
                            }
                          >
                            <option value="tutar">Tutar (TL)</option>
                            <option value="yuzde">Yüzde (%)</option>
                          </Select>
                        </div>
                      )}
                    />
                    <Controller
                      name={`lines.${index}.discountValue`}
                      control={control}
                      render={({ field }) => (
                        <FormField
                          {...field}
                          value={field.value === '' ? '' : field.value}
                          id={`olcu-line-discount-${index}`}
                          label={
                            line.discountType === 'yuzde'
                              ? 'İskonto (%)'
                              : 'İskonto (TL)'
                          }
                          type="number"
                          min={0}
                          step="0.01"
                          disabled={readOnly}
                          error={errors?.discountValue?.message}
                          onChange={(event) =>
                            field.onChange(
                              event.target.value === ''
                                ? ''
                                : Number(event.target.value),
                            )
                          }
                        />
                      )}
                    />
                  </>
                ) : null}
              </div>
            </div>

            <div className="rounded-md border border-primary/20 bg-primary/5 px-3 py-2.5 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <span className="text-muted-foreground">Ölçülen miktar</span>
                <span className="mono font-semibold">
                  {formatOlcuMeasureTr(measure, unit)}
                </span>
              </div>
              {measure > 0 && Number(line.unitPrice) > 0 ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatOlcuMeasureTr(measure, unit)} ×{' '}
                  {formatQuoteAmountTr(Number(line.unitPrice))}
                </p>
              ) : null}
              {lineDiscount > 0 ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  İskonto −{formatQuoteAmountTr(lineDiscount)}
                </p>
              ) : null}
              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-primary/15 pt-2">
                <span className="font-medium">Satır tutarı</span>
                <span className="mono text-base font-semibold">
                  {hasPrice
                    ? formatQuoteAmountTr(lineTotal)
                    : priceOptional
                      ? 'Fiyat teklifte'
                      : '—'}
                </span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
