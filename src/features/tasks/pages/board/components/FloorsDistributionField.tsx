/**
 * Қаватлар бўйича тақсимот учун қайта ишлатиладиган dropdown майдон.
 *
 * Trigger — Тэг каби 1 қатор инпут шаклида: статус нуқтаси, "X / Y (N қв.)" суммаси,
 * Chevron. Босилганида Popover очилади ва ҳар бир қават учун
 * `FormattedNumberInput` миқдорни тузатиш имконини беради.
 *
 * Ишлатилади: `EditWorkOrderModal` (DetailsSidebar) ва `MoveToProgressModal`.
 */
import { memo, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { FormattedNumberInput } from "@/components/common/formatted-number-input";
import { cn } from "@/lib/utils";

interface FloorsDistributionFieldProps {
  /** Жами қаватлар сони (трэггер ва инпутлар сонини белгилайди). */
  floorCount: number;
  /** Қават → миқдор map. */
  floors: Record<number, number>;
  /** Қаватлар миқдори ўзгарганида functional update билан чақирилади. */
  onChange: (
    next:
      | Record<number, number>
      | ((prev: Record<number, number>) => Record<number, number>),
  ) => void;
  /** Жами иш миқдори (`amount` майдони) — статус нуқтаси ва "Тенг тақсимлаш" учун. */
  totalAmount: number;
  /** Бирлик (м2 ва ҳ.к.) — кўрсаткичда ёзилади. */
  unit?: string;
  /**
   * Майдон ўзгартирилганида чақирилади (масалан, dirty флагини белгилаш учун).
   */
  onDirty?: () => void;
  /** Майдон лейбли. Бошқа майдонлар билан мос (default — "Қаватлар"). */
  label?: string;
  /** Trigger тугмасини класси (бошқа инпутлар билан баландлиги мос — `h-9`). */
  triggerClassName?: string;
}

/** Кулранг → бўш, сариқ → тенг эмас, яшил → тенг (ва > 0). */
function statusFromTotals(
  filled: number,
  expected: number,
): "empty" | "uneven" | "match" {
  if (filled <= 0) return "empty";
  if (Math.abs(filled - (expected || 0)) < 0.0001) return "match";
  return "uneven";
}

function formatNumberLocal(value: number | null | undefined): string {
  if (value === null || value === undefined || isNaN(value)) return "0";
  const num = Number(value);
  const rounded = Math.round(num * 1000) / 1000;
  return rounded.toLocaleString("ru-RU", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  });
}

export const FloorsDistributionField = memo(function FloorsDistributionField({
  floorCount,
  floors,
  onChange,
  totalAmount,
  unit,
  onDirty,
  label = "Қаватлар",
  triggerClassName,
}: FloorsDistributionFieldProps) {
  const [open, setOpen] = useState(false);

  if (floorCount <= 0) return null;

  const floorsList = Array.from({ length: floorCount }, (_, i) => i + 1);
  const filledTotal = (() => {
    let sum = 0;
    for (const v of Object.values(floors)) sum += Number(v) || 0;
    return sum;
  })();
  const status = statusFromTotals(filledTotal, totalAmount);

  return (
    <div>
      <div className="text-xs text-gray-600 mb-1">{label}</div>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={cn(
              "h-9 w-full flex items-center justify-between gap-2 rounded-md border bg-white px-3 text-sm transition-colors",
              "border-gray-300 hover:bg-gray-50",
              open && "ring-2 ring-blue-500/20 border-blue-500",
              triggerClassName,
            )}
          >
            <span className="flex items-center gap-1.5 truncate">
              <span
                className={cn(
                  "inline-block h-1.5 w-1.5 rounded-full shrink-0",
                  status === "match"
                    ? "bg-emerald-500"
                    : status === "uneven"
                      ? "bg-amber-500"
                      : "bg-gray-300",
                )}
              />
              <span className="truncate text-gray-900">
                {formatNumberLocal(filledTotal)}
                <span className="text-gray-400"> / </span>
                {formatNumberLocal(totalAmount || 0)}
              </span>
              <span className="text-[11px] text-gray-500 shrink-0">
                ({floorCount} қв.)
              </span>
            </span>
            <ChevronDown
              className={cn(
                "h-4 w-4 text-gray-400 shrink-0 transition-transform",
                open && "rotate-180",
              )}
            />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          className="w-[min(640px,calc(100vw-2rem))] p-0"
          sideOffset={6}
        >
          <div className="px-3 py-2.5 border-b bg-gray-50/60 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-gray-900">
                Қаватлар бўйича тақсимот
              </div>
              <div className="text-[11px] text-gray-500">
                {floorCount} та қаватга миқдорни тақсимланг
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs shrink-0">
              <span className="text-gray-500">Жами:</span>
              <span
                className={cn(
                  "font-semibold",
                  status === "match"
                    ? "text-emerald-600"
                    : status === "uneven"
                      ? "text-amber-600"
                      : "text-gray-700",
                )}
              >
                {formatNumberLocal(filledTotal)}
              </span>
              <span className="text-gray-400">/</span>
              <span className="font-semibold text-gray-700">
                {formatNumberLocal(totalAmount || 0)} {unit || ""}
              </span>
            </div>
          </div>
          <div className="max-h-[320px] overflow-y-auto p-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {floorsList.map((floorNum) => (
                <div
                  key={floorNum}
                  className="flex items-center gap-2 rounded-md border border-gray-200 bg-gray-50/60 px-2 py-1.5"
                >
                  <span className="shrink-0 text-[11px] font-semibold text-gray-600 min-w-[44px]">
                    {floorNum}-Қават
                  </span>
                  <FormattedNumberInput
                    value={floors[floorNum] ?? 0}
                    onChange={(value) => {
                      onChange((prev) => ({ ...prev, [floorNum]: value }));
                      onDirty?.();
                    }}
                    allowDecimals={true}
                    className="h-8 text-sm flex-1 bg-white"
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 px-3 py-2 border-t bg-gray-50/60">
            <button
              type="button"
              onClick={() => {
                const reset: Record<number, number> = {};
                for (const f of floorsList) reset[f] = 0;
                onChange(reset);
                onDirty?.();
              }}
              className="text-[12px] text-gray-600 hover:text-gray-900 hover:underline"
            >
              Тозалаш
            </button>
            <button
              type="button"
              onClick={() => {
                if (floorCount <= 0) return;
                const total = totalAmount || 0;
                const per =
                  total > 0
                    ? Math.floor((total / floorCount) * 1000) / 1000
                    : 0;
                const remainder =
                  Math.round((total - per * floorCount) * 1000) / 1000;
                const next: Record<number, number> = {};
                for (const f of floorsList) next[f] = per;
                if (floorsList.length > 0 && remainder !== 0) {
                  const last = floorsList[floorsList.length - 1];
                  next[last] = Math.round((per + remainder) * 1000) / 1000;
                }
                onChange(next);
                onDirty?.();
              }}
              className="text-[12px] text-blue-700 hover:text-blue-900 hover:underline disabled:opacity-50"
              disabled={!totalAmount || totalAmount <= 0}
            >
              Тенг тақсимлаш
            </button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
});
