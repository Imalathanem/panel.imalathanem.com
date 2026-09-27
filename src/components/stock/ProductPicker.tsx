import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronDown, Plus, Search, X } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { FormError } from "@/components/FormError";
import { FormField } from "@/components/FormField";
import { UnitPicker } from "@/components/stock/UnitPicker";
import { UnitPricePicker } from "@/components/stock/UnitPricePicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useOnClickOutside } from "@/hooks/useOnClickOutside";
import { canManageStock } from "@/lib/permissions";
import { STOCK_UNIT_LABELS, syncUnitPricesForUnits } from "@/lib/stock";
import { cn } from "@/lib/utils";
import {
  createStockSchema,
  type CreateStockFormValues,
} from "@/schemas/stock.schema";
import { stockService } from "@/services/stock.service";
import type { StockItem, StockUnit, StockUnitPrices } from "@/types/stock.types";

export interface PickedProduct {
  id: string
  name: string
  /** Bu ürünün iş emrinde seçilebileceği birimler. */
  units: StockUnit[]
  /** Stok kartındaki birim fiyatları (TRY). */
  unitPrices: StockUnitPrices
}

interface ProductPickerProps {
  id?: string;
  label?: string;
  value: PickedProduct | null;
  onChange: (product: PickedProduct | null) => void;
  error?: string;
  /**
   * Serbest metinle açılmış eski kayıtlarda stok kartı yok ama ürün adı var.
   * Seçici boş görünmesin diye mevcut ad burada gösterilir.
   */
  legacyName?: string;
}

/**
 * İş emri ürünü stok kartlarından seçilir. Kart yoksa açılır listenin içinden
 * hızlı kart açılabilir — iş emri formundan çıkmak gerekmez. Miktar birimi,
 * seçilen kartın tanımlı birimleriyle sınırlanır.
 */
export function ProductPicker({
  id = "product-picker",
  label = "Ürün",
  value,
  onChange,
  error,
  legacyName,
}: ProductPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const debouncedSearch = useDebouncedValue(search, 250);
  const { profile } = useAuth();
  // Stok karti acmak owner/usta yetkisi; teklif rolu yalnizca secim yapar.
  const canCreate = canManageStock(profile?.user.role);

  const close = useCallback(() => {
    setOpen(false);
    setCreating(false);
  }, []);

  useOnClickOutside(containerRef, close, open);

  // Zarf onbellekte kalir; bilesene yalnizca items verilir. Dizi yazmak,
  // ayni oneke iyimser ekleme gelirse "items is not iterable" uretir.
  const listQuery = useQuery({
    queryKey: ["stock", "picker", debouncedSearch],
    queryFn: () =>
      stockService.list({
        search: debouncedSearch || undefined,
        sort: "ad",
        limit: 8,
      }),
    select: (page) => page.items,
    enabled: open && !creating,
  });

  const select = (item: StockItem) => {
    onChange({
      id: item.id,
      name: item.name,
      units: item.units.length ? item.units : [item.unit],
      unitPrices: item.unitPrices ?? {},
    });
    setSearch("");
    close();
  };

  return (
    <div className="flex flex-col gap-2" ref={containerRef}>
      <Label htmlFor={id}>{label}</Label>

      {value ? (
        <div className="flex items-center justify-between gap-2 rounded-md border border-input px-3 py-1.5">
          <span className="truncate text-sm font-medium">{value.name}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Ürün seçimini temizle"
            onClick={() => {
              onChange(null);
              setOpen(true);
            }}
          >
            <X className="size-4" />
          </Button>
        </div>
      ) : (
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id={id}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            placeholder="Stoktan ürün ara veya yeni ekle…"
            className="pl-9"
            autoComplete="off"
            aria-expanded={open}
            aria-describedby={error ? `${id}-error` : undefined}
          />
          <ChevronDown
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
        </div>
      )}

      {open && !value ? (
        <div className="rounded-md border border-border bg-card p-1 shadow-sm">
          {creating ? (
            <InlineProductForm
              initialName={search}
              onCancel={() => setCreating(false)}
              onCreated={select}
            />
          ) : (
            <ProductOptions
              query={listQuery}
              search={search}
              canCreate={canCreate}
              onSelect={select}
              onCreate={() => setCreating(true)}
            />
          )}
        </div>
      ) : null}

      {!value && legacyName ? (
        <p className="text-xs text-muted-foreground">
          Kayıtlı ürün: <span className="font-medium">{legacyName}</span> — stok
          kartına bağlı değil. Seçim yapmazsanız bu ad korunur.
        </p>
      ) : null}

      {error ? (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function ProductOptions({
  query,
  search,
  canCreate,
  onSelect,
  onCreate,
}: {
  query: ReturnType<typeof useQuery<StockItem[]>>;
  search: string;
  canCreate: boolean;
  onSelect: (item: StockItem) => void;
  onCreate: () => void;
}) {
  if (query.isPending) {
    return (
      <div className="space-y-1 p-1">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
      </div>
    );
  }

  const items = query.data ?? [];

  return (
    <ul className="max-h-56 overflow-y-auto">
      {items.map((item) => {
        const units = item.units.length ? item.units : [item.unit];
        return (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onSelect(item)}
              className={cn(
                "flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-sm",
                "hover:bg-accent/60",
              )}
            >
              <span className="min-w-0">
                <span className="block truncate">{item.name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {units.map((unit) => STOCK_UNIT_LABELS[unit]).join(" · ")}
                </span>
              </span>
              <span className="mono shrink-0 text-xs text-muted-foreground">
                {item.sku}
              </span>
            </button>
          </li>
        );
      })}

      {items.length === 0 ? (
        <li className="px-2 py-2 text-sm text-muted-foreground">
          Eşleşen ürün yok.
        </li>
      ) : null}

      {canCreate ? (
        <li className="mt-1 border-t border-border pt-1">
          <button
            type="button"
            onClick={onCreate}
            className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm font-medium text-brand-dark hover:bg-accent/60"
          >
            <Plus className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {search.trim()
                ? `“${search.trim()}” adıyla yeni ürün`
                : "Yeni ürün"}
            </span>
          </button>
        </li>
      ) : null}
    </ul>
  );
}

function InlineProductForm({
  initialName,
  onCancel,
  onCreated,
}: {
  initialName: string;
  onCancel: () => void;
  onCreated: (item: StockItem) => void;
}) {
  const queryClient = useQueryClient();

  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<CreateStockFormValues>({
    resolver: zodResolver(createStockSchema),
    defaultValues: {
      name: initialName.trim(),
      sku: "",
      quantity: 0,
      unit: "adet",
      units: ["adet"],
      minLevel: 0,
      unitPrices: { adet: 0 },
      location: "",
      note: "",
    },
  });

  // watch() yerine useWatch: watch'in dondurdugu fonksiyon memoize edilemedigi
  // icin React Compiler bilesenin tamamini optimizasyon disi birakiyor.
  const units = useWatch({ control, name: "units" });
  const unit = useWatch({ control, name: "unit" });
  const unitPrices = useWatch({ control, name: "unitPrices" }) ?? {};

  const syncUnits = (nextUnits: StockUnit[]) => {
    setValue("units", nextUnits, { shouldValidate: true });
    setValue(
      "unitPrices",
      syncUnitPricesForUnits(nextUnits, getValues("unitPrices")),
      { shouldValidate: true },
    );
  };

  const unitPriceErrors = errors.unitPrices as
    | Partial<Record<StockUnit, { message?: string }>>
    | undefined;

  const createMutation = useMutation({
    mutationFn: stockService.create,
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ["stock"] });
      onCreated(created);
    },
  });

  return (
    <div className="space-y-3 p-2">
      <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
        Yeni ürün
      </p>

      <Controller
        name="name"
        control={control}
        render={({ field }) => (
          <FormField
            {...field}
            id="product-picker-name"
            label="Malzeme"
            error={errors.name?.message}
          />
        )}
      />
      <Controller
        name="sku"
        control={control}
        render={({ field }) => (
          <FormField
            {...field}
            id="product-picker-sku"
            label="SKU"
            error={errors.sku?.message}
          />
        )}
      />

      <UnitPicker
        idPrefix="product-picker"
        units={units}
        unit={unit}
        onUnitsChange={syncUnits}
        onUnitChange={(unit) =>
          setValue("unit", unit, { shouldValidate: true })
        }
        unitsError={errors.units?.message}
        unitError={errors.unit?.message}
      />

      <Controller
        name="unitPrices"
        control={control}
        render={({ field }) => (
          <UnitPricePicker
            idPrefix="product-picker"
            units={units}
            unitPrices={unitPrices}
            errors={Object.fromEntries(
              units.map((item) => [item, unitPriceErrors?.[item]?.message]),
            )}
            onUnitPriceChange={(unit, value) => {
              field.onChange({ ...field.value, [unit]: value });
            }}
          />
        )}
      />

      <Controller
        name="quantity"
        control={control}
        render={({ field }) => (
          <FormField
            {...field}
            id="product-picker-qty"
            label={`Başlangıç stoku (${STOCK_UNIT_LABELS[unit]})`}
            type="number"
            min={0}
            step="any"
            error={errors.quantity?.message}
          />
        )}
      />

      <FormError error={createMutation.error} />

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>
          Vazgeç
        </Button>
        {/* İş emri formunun içindeyiz: submit yerine tıklama ile kaydet. */}
        <Button
          type="button"
          size="sm"
          disabled={createMutation.isPending}
          onClick={handleSubmit((values) =>
            createMutation.mutate({
              name: values.name,
              sku: values.sku,
              quantity: values.quantity,
              unit: values.unit,
              units: values.units,
              minLevel: 0,
              location: "",
              note: null,
              unitPrices: values.unitPrices,
            }),
          )}
        >
          <Check className="mr-1 size-4" aria-hidden="true" />
          {createMutation.isPending ? "Kaydediliyor..." : "Kaydet ve seç"}
        </Button>
      </div>
    </div>
  );
}
