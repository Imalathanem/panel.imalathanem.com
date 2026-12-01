import { Plus, Trash2 } from 'lucide-react'
import {
  useFieldArray,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
  type UseFormSetValue,
} from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import {
  EXEMPTION_CODES,
  INVOICE_UNIT_LABELS,
  INVOICE_UNITS,
  SPECIAL_BASE_CODES,
  VAT_RATES,
  WITHHOLDING_CODES,
} from '@/lib/invoice'
import { formatKurus } from '@/lib/money'
import { emptyLine, type InvoiceFormValues } from '@/schemas/invoice.schema'
import type { Currency } from '@/types/account.types'
import type { LineAmounts } from '@/types/invoice.types'

interface InvoiceLinesEditorProps {
  control: Control<InvoiceFormValues>
  register: UseFormRegister<InvoiceFormValues>
  setValue: UseFormSetValue<InvoiceFormValues>
  errors: FieldErrors<InvoiceFormValues>
  advanced: boolean
  amounts: LineAmounts[] | null
  currency: Currency
}

/** Bos input null olur; sayi alanlari icin. */
const nullableNumber = (value: unknown) =>
  value === '' || value === null || value === undefined ? null : Number(value)

/**
 * Fatura kalemleri. Her kalem bir kart: mobilde alt alta, genis ekranda tek
 * satir. Gelismis alanlar (iskonto, tevkifat, istisna, ozel matrah) anahtarla.
 */
export function InvoiceLinesEditor({
  control,
  register,
  setValue,
  errors,
  advanced,
  amounts,
  currency,
}: InvoiceLinesEditorProps) {
  const { fields, append, remove } = useFieldArray({ control, name: 'lines' })
  const lines = useWatch({ control, name: 'lines' })
  const type = useWatch({ control, name: 'type' })

  return (
    <div className="space-y-3">
      {fields.map((field, index) => {
        const line = lines?.[index]
        const lineErrors = errors.lines?.[index]
        const prefix = `line-${index}`
        return (
          <div
            key={field.id}
            className="rounded-lg border bg-card p-3"
            data-testid="invoice-line"
          >
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-12">
              <div className="col-span-2 flex flex-col gap-1 sm:col-span-4">
                <Label htmlFor={`${prefix}-desc`}>Açıklama</Label>
                <Input
                  id={`${prefix}-desc`}
                  {...register(`lines.${index}.description`)}
                />
                {lineErrors?.description ? (
                  <p className="text-xs text-destructive">
                    {lineErrors.description.message}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-col gap-1 sm:col-span-2">
                <Label htmlFor={`${prefix}-qty`}>Miktar</Label>
                <Input
                  id={`${prefix}-qty`}
                  type="number"
                  step="any"
                  inputMode="decimal"
                  {...register(`lines.${index}.quantity`)}
                />
              </div>
              <div className="flex flex-col gap-1 sm:col-span-2">
                <Label htmlFor={`${prefix}-unit`}>Birim</Label>
                <Select
                  id={`${prefix}-unit`}
                  {...register(`lines.${index}.unit`)}
                >
                  {INVOICE_UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {INVOICE_UNIT_LABELS[unit]}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex flex-col gap-1 sm:col-span-2">
                <Label htmlFor={`${prefix}-price`}>Birim fiyat</Label>
                <Input
                  id={`${prefix}-price`}
                  type="number"
                  step="0.01"
                  inputMode="decimal"
                  {...register(`lines.${index}.unitPrice`)}
                />
              </div>
              <div className="flex flex-col gap-1 sm:col-span-2">
                <Label htmlFor={`${prefix}-vat`}>KDV</Label>
                <Select
                  id={`${prefix}-vat`}
                  {...register(`lines.${index}.vatRate`)}
                >
                  {VAT_RATES.map((rate) => (
                    <option key={rate} value={rate}>
                      %{rate}
                    </option>
                  ))}
                </Select>
              </div>

              {advanced ? (
                <>
                  <div className="flex flex-col gap-1 sm:col-span-2">
                    <Label htmlFor={`${prefix}-disc`}>İskonto %</Label>
                    <Input
                      id={`${prefix}-disc`}
                      type="number"
                      step="0.01"
                      min={0}
                      max={100}
                      {...register(`lines.${index}.discountRate`)}
                    />
                  </div>
                  <div className="col-span-2 flex flex-col gap-1 sm:col-span-4">
                    <Label htmlFor={`${prefix}-wh`}>Tevkifat</Label>
                    <Select
                      id={`${prefix}-wh`}
                      value={line?.withholdingCode ?? ''}
                      onChange={(event) => {
                        const code = event.target.value || null
                        const found = WITHHOLDING_CODES.find(
                          (item) => item.code === code,
                        )
                        setValue(`lines.${index}.withholdingCode`, code, {
                          shouldDirty: true,
                        })
                        setValue(
                          `lines.${index}.withholdingRate`,
                          found?.defaultRate ?? null,
                          { shouldDirty: true },
                        )
                      }}
                    >
                      <option value="">Yok</option>
                      {WITHHOLDING_CODES.map((item) => (
                        <option key={item.code} value={item.code}>
                          {item.code} — {item.label} ({item.defaultRate}/10)
                        </option>
                      ))}
                    </Select>
                  </div>
                  {Number(line?.vatRate) === 0 ? (
                    <div className="col-span-2 flex flex-col gap-1 sm:col-span-3">
                      <Label htmlFor={`${prefix}-ex`}>İstisna kodu</Label>
                      <Select
                        id={`${prefix}-ex`}
                        {...register(`lines.${index}.vatExemptionCode`, {
                          setValueAs: (v: string) => v || null,
                        })}
                      >
                        <option value="">Seçin</option>
                        {EXEMPTION_CODES.map((item) => (
                          <option key={item.code} value={item.code}>
                            {item.code} — {item.label}
                          </option>
                        ))}
                      </Select>
                    </div>
                  ) : null}
                  {type === 'OZELMATRAH' ? (
                    <>
                      <div className="flex flex-col gap-1 sm:col-span-2">
                        <Label htmlFor={`${prefix}-sb`}>Özel matrah</Label>
                        <Input
                          id={`${prefix}-sb`}
                          type="number"
                          step="0.01"
                          {...register(`lines.${index}.specialBase`, {
                            setValueAs: nullableNumber,
                          })}
                        />
                      </div>
                      <div className="col-span-2 flex flex-col gap-1 sm:col-span-3">
                        <Label htmlFor={`${prefix}-sbc`}>
                          Özel matrah kodu
                        </Label>
                        <Select
                          id={`${prefix}-sbc`}
                          {...register(`lines.${index}.specialBaseCode`, {
                            setValueAs: (v: string) => v || null,
                          })}
                        >
                          <option value="">Seçin</option>
                          {SPECIAL_BASE_CODES.map((item) => (
                            <option key={item.code} value={item.code}>
                              {item.code} — {item.label}
                            </option>
                          ))}
                        </Select>
                      </div>
                    </>
                  ) : null}
                </>
              ) : null}
            </div>

            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">
                Tutar:{' '}
                <span className="mono font-medium text-foreground">
                  {amounts?.[index]
                    ? formatKurus(amounts[index].net, currency)
                    : '—'}
                </span>
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={fields.length === 1}
                onClick={() => remove(index)}
                aria-label={`${index + 1}. kalemi sil`}
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        )
      })}
      <Button
        type="button"
        variant="outline"
        onClick={() => append(emptyLine())}
      >
        <Plus className="mr-1.5 size-4" aria-hidden="true" />
        Kalem ekle
      </Button>
    </div>
  )
}
