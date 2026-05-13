import { memo } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { BrigadirSelectField } from "@/components/common/brigadir-select";
import { EditableCombobox } from "@/components/common/editable-combobox";
import { FormattedNumberInput } from "@/components/common/formatted-number-input";
import { formatDate } from "../utils/editWorkOrderModalUtils";
import type { WorkOrderDetail } from "../api/boardApi";
import type { BoardWorkItem } from "../types";
import type { ChiefCreateRequest } from "@/features/chiefs/types";
import { FloorsDistributionField } from "./FloorsDistributionField";

export interface BuildingOption {
  id: number;
  name: string;
}

export interface SectionOption {
  id: number;
  name: string;
}

export interface BrigadirOption {
  id: number;
  fullName?: string;
  name?: string;
  jobTitle?: string;
  phoneNumber?: string;
}

export interface DetailsSidebarProps {
  fetching: boolean;
  buildingId: number | null;
  buildingSectionId: number | null;
  buildings: BuildingOption[];
  buildingSection: SectionOption[];
  categoryName: string;
  unit: string;
  amount: number;
  unitPrice: number;
  workOrderDetail: WorkOrderDetail | null;
  work: BoardWorkItem;
  brigadirOpen: boolean;
  onBrigadirOpenChange: (open: boolean) => void;
  brigadirSearch: string;
  onBrigadirSearchChange: (v: string) => void;
  filteredBrigadirs: BrigadirOption[];
  brigadirsHasMore?: boolean;
  brigadirsLoadingMore?: boolean;
  onLoadMoreBrigadirs?: () => void;
  bossId: number | null;
  onBossIdChange: (id: number) => void;
  selectedBrigadir: BrigadirOption | null;
  onDetailsDirty: () => void;
  showCreateBrigadir: boolean;
  onShowCreateBrigadirChange: (show: boolean) => void;
  newBrigadirData: ChiefCreateRequest;
  onNewBrigadirDataChange: (data: ChiefCreateRequest) => void;
  creatingBrigadir: boolean;
  onCreateBrigadir: () => void;
  startDate: string;
  endDate: string;
  comment: string;
  onStartDateChange: (v: string) => void;
  onEndDateChange: (v: string) => void;
  onCommentChange: (v: string) => void;
  onAmountChange: (v: number) => void;
  onUnitPriceChange: (v: number) => void;
  tag: string;
  onTagChange: (v: string) => void;
  onTagSearchChange: (v: string) => void;
  tagOptions: { label: string; value: string }[];
  className?: string;
  /** Collapsible section da ishlatilganda sarlavha кўрсатилмасин */
  hideTitle?: boolean;
  /** Қаватлар бўйича тақсимот: { [floor]: amount }. */
  floors?: Record<number, number>;
  /** Объект бўлимидаги жами қаватлар сони. 0 бўлса блок кўринмайди. */
  floorCount?: number;
  /** Қават миқдорлари ўзгарганида чақирилади. */
  onFloorsChange?: (
    v:
      | Record<number, number>
      | ((prev: Record<number, number>) => Record<number, number>),
  ) => void;
}

// EditWorkOrderModal uchun lokal raqam formatlash:
// mingliklar bo'sh joy bilan, kasr vergul (,) bilan, 3 xonagacha: 1 234 567,89
function formatNumberLocal(value: number | null | undefined): string {
  if (value === null || value === undefined || isNaN(value)) return "0";
  const num = Number(value);
  const rounded = Math.round(num * 1000) / 1000;
  return rounded.toLocaleString("ru-RU", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  });
}

function formatNumberWithDecimalsLocal(value: number): string {
  const num = Number(value || 0);
  return num.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
  });
}

export const DetailsSidebar = memo(function DetailsSidebar({
  fetching,
  buildingId,
  buildingSectionId: _buildingSectionId,
  buildings: _buildings,
  buildingSection: _buildingSection,
  categoryName: _categoryName,
  unit,
  amount,
  unitPrice,
  workOrderDetail,
  work,
  brigadirOpen,
  onBrigadirOpenChange,
  brigadirSearch,
  onBrigadirSearchChange,
  filteredBrigadirs,
  brigadirsHasMore,
  brigadirsLoadingMore,
  onLoadMoreBrigadirs,
  bossId,
  onBossIdChange,
  selectedBrigadir,
  onDetailsDirty,
  showCreateBrigadir,
  onShowCreateBrigadirChange,
  newBrigadirData,
  onNewBrigadirDataChange,
  creatingBrigadir,
  onCreateBrigadir,
  startDate,
  endDate,
  comment,
  onStartDateChange,
  onEndDateChange,
  onCommentChange,
  onAmountChange,
  onUnitPriceChange,
  tag,
  onTagChange,
  onTagSearchChange,
  tagOptions,
  className,
  hideTitle = false,
  floors,
  floorCount = 0,
  onFloorsChange,
}: DetailsSidebarProps) {
  const progress = workOrderDetail?.completedPercent ?? work.progress ?? 0;
  const completedAmount =
    workOrderDetail?.completedAmount ?? work.completedAmount ?? 0;
  const planAmount =
    workOrderDetail?.planAmount ??
    work.totalAmount ??
    amount ??
    work.amount ??
    0;

  const totalSum =
    (amount || workOrderDetail?.amount || work.amount || 0) *
    (unitPrice || workOrderDetail?.unitPrice || 0);

  const workCode = workOrderDetail?.workCode || work.workCode || "—";
  const workTypeName =
    workOrderDetail?.workType || work.workType || "—";

  const showFloorsBlock = floorCount > 0 && !!onFloorsChange;

  return (
    <div
      className={cn(
        "space-y-4",
        !hideTitle && "border rounded-xl bg-white p-4 shadow-sm",
        hideTitle && "bg-white",
        className,
      )}
    >
      {!hideTitle && (
        <h3 className="font-semibold text-gray-900">
          Детали
          {fetching && (
            <span className="ml-2 text-xs text-gray-500">(юкланмоқда...)</span>
          )}
        </h3>
      )}

      {/* Row 0 — Иш коди + Иш номи (компакт битта картада) */}
      {(workCode !== "—" || workTypeName !== "—") && (
        <div className="flex items-center gap-3 px-3 py-2 rounded-md border border-gray-200 bg-gradient-to-r from-gray-50 to-white">
          {workCode !== "—" && (
            <span className="font-mono text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-1 rounded shrink-0">
              {workCode}
            </span>
          )}
          {workTypeName !== "—" && (
            <span
              className="text-base font-semibold text-gray-900 truncate flex-1 min-w-0"
              title={workTypeName}
            >
              {workTypeName}
            </span>
          )}
        </div>
      )}

      {/* Row 1 — Бирлик | Иш миқдори | Бирлик нархи | Умумий сумма */}
      <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-[120px_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <div className="text-xs text-gray-600 mb-1">Бирлик</div>
          <div className="inline-flex h-9 min-w-12 items-center justify-center rounded-md border border-gray-300 bg-gray-50 px-3 text-base font-semibold text-gray-700">
            {unit || work.unit || "—"}
          </div>
        </div>
        <div>
          <div className="text-xs text-gray-600 mb-1">
            Иш миқдори <span className="text-red-500">*</span>
          </div>
          <FormattedNumberInput
            value={amount}
            onChange={(value) => {
              onAmountChange(value);
              onDetailsDirty();
            }}
            allowDecimals={true}
            className="h-9 text-sm"
          />
        </div>
        <div>
          <div className="text-xs text-gray-600 mb-1">Бирлик нархи</div>
          <FormattedNumberInput
            value={unitPrice}
            onChange={(value) => {
              onUnitPriceChange(value);
              onDetailsDirty();
            }}
            allowDecimals={true}
            className="h-9 text-sm"
          />
        </div>
        <div>
          <div className="text-xs text-gray-600 mb-1">Умумий сумма</div>
          <div className="flex h-9 items-center text-sm font-semibold text-gray-900">
            {totalSum
              ? `${formatNumberWithDecimalsLocal(totalSum)} UZS`
              : fetching
                ? "Юкланмоқда..."
                : "—"}
          </div>
        </div>
      </div>

      {/* Row 2 — Бригадир | Бошланиш сана | Тугаш сана | Қаватлар | Тэг */}
      <div
        className={cn(
          "grid grid-cols-1 gap-3",
          showFloorsBlock ? "md:grid-cols-5" : "md:grid-cols-4",
        )}
      >
        <div>
          <BrigadirSelectField
            open={brigadirOpen}
            onOpenChange={onBrigadirOpenChange}
            search={brigadirSearch}
            onSearchChange={onBrigadirSearchChange}
            filteredBrigadirs={filteredBrigadirs}
            hasMore={brigadirsHasMore}
            loadingMore={brigadirsLoadingMore}
            onLoadMore={onLoadMoreBrigadirs}
            bossId={bossId}
            onBossIdChange={onBossIdChange}
            selectedBrigadir={selectedBrigadir}
            showCreateBrigadir={showCreateBrigadir}
            onShowCreateBrigadirChange={onShowCreateBrigadirChange}
            newBrigadirData={newBrigadirData}
            onNewBrigadirDataChange={onNewBrigadirDataChange}
            creatingBrigadir={creatingBrigadir}
            onCreateBrigadir={onCreateBrigadir}
            buildingId={buildingId}
            onAfterSelect={onDetailsDirty}
          />
        </div>
        <div>
          <div className="text-xs text-gray-600 mb-1">
            Бошланиш сана <span className="text-red-500">*</span>
          </div>
          <Input
            type="date"
            value={startDate ? formatDate(startDate) : ""}
            onChange={(e) => {
              onStartDateChange(e.target.value);
              onDetailsDirty();
            }}
            className="h-9 text-sm"
          />
        </div>
        <div>
          <div className="text-xs text-gray-600 mb-1">
            Тугаш сана <span className="text-red-500">*</span>
          </div>
          <Input
            type="date"
            value={endDate ? formatDate(endDate) : ""}
            onChange={(e) => {
              onEndDateChange(e.target.value);
              onDetailsDirty();
            }}
            className="h-9 text-sm"
          />
        </div>
        {showFloorsBlock && (
          <FloorsDistributionField
            floorCount={floorCount}
            floors={floors ?? {}}
            onChange={(next) => onFloorsChange?.(next)}
            totalAmount={amount || 0}
            unit={unit || work.unit || ""}
            onDirty={onDetailsDirty}
          />
        )}
        <div>
          <div className="text-xs text-gray-600 mb-1">Тэг</div>
          <EditableCombobox
            value={tag}
            options={tagOptions}
            onChange={onTagChange}
            onSearch={onTagSearchChange}
            placeholder="Тэг танланг ёки киритинг"
            searchPlaceholder="Қидириш..."
            emptyMessage="Топилмади"
            allowCustomValue={true}
          />
        </div>
      </div>

      {/* Row 3 — Tag va İzoҳ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="flex-1 min-w-0 space-y-3 border-2 border-gray-200 rounded-md p-3">
          <div>
            <div className="flex items-center justify-between">
              <label className="block text-sm font-bold text-gray-600 mb-2">
                Бажарилиш
              </label>
              <span className="flex items-center gap-2">
                <span className="text-gray-500 text-xs">Бажарилган фоиз:</span>
                <span className="font-semibold text-gray-900 text-xs">
                  {formatNumberLocal(progress)}%
                </span>
              </span>
            </div>
            <div className="mb-3">
              <div
                className={cn(
                  "h-2 bg-gray-100 rounded-full overflow-hidden border-2 transition-all",
                  progress >= 100 && "border-green-500",
                  progress >= 20 && progress < 100 && "border-yellow-500",
                  progress < 20 && "border-red-500",
                )}
              >
                <div
                  className={cn(
                    "h-full transition-all",
                    progress >= 100 && "bg-green-500",
                    progress >= 20 && progress < 100 && "bg-yellow-500",
                    progress < 20 && "bg-red-500",
                  )}
                  style={{
                    width: `${Math.min(100, Math.max(0, progress))}%`,
                  }}
                />
              </div>
            </div>
            <div className="mt-2 pt-2 border-t border-gray-100">
              <div className="flex justify-between text-xs flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-gray-500">Бажарилган миқдор:</span>
                  <span className="font-semibold text-gray-900">
                    {formatNumberLocal(completedAmount)}{" "}
                    {unit || work.unit || ""}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500">Режа бўйича миқдор:</span>
                  <span className="font-semibold text-gray-900">
                    {formatNumberLocal(planAmount)} {unit || work.unit || ""}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div>
          <div className="text-xs text-gray-600 mb-1">Изоҳ</div>
          <Textarea
            value={comment}
            onChange={(e) => {
              onCommentChange(e.target.value);
              onDetailsDirty();
            }}
            placeholder="Изоҳ қолдиринг..."
            className="min-h-[80px] text-sm w-full resize-none"
          />
        </div>
      </div>
    </div>
  );
});
