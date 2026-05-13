/**
 * MoveToProgressModal — CREATED → IN_PROGRESS (ишни жараёнга олиш).
 * Мантик useMoveToProgress* hookларда; UI — MoveToProgressResourcesSection, Details Sidebar, MoveToProgressModalFooter.
 */
import { useState, useMemo, memo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormattedNumberInput } from "@/components/common/formatted-number-input";
import type { BoardWorkItem, MoveToProgressRequest } from "./types";
import {
  useMoveToProgressPermissions,
  useMoveToProgressForm,
  useMoveToProgressResources,
  useMoveToProgressBrigadir,
  useMoveToProgressSubmit,
} from "./hooks";
import {
  MoveToProgressResourcesSection,
  MoveToProgressModalFooter,
} from "./components";
import { cn } from "@/lib/utils";
import {
  getDisplayName,
  formatDate,
} from "../../../utils/editWorkOrderModalUtils";
import { EditableCombobox } from "@/components/common/editable-combobox";
import { useWorkOrderTags } from "@/features/tasks/pages/board/hooks/useBoardDataQuery";
import { FloorsDistributionField } from "../../FloorsDistributionField";

/** MoveToProgressModal: mingliklar bo'sh joy, kasr vergul (,) bilan, max 3 xona (xxx xxx xxx / 2,61) */
function formatNumberSpace(value: number | null | undefined): string {
  if (value === null || value === undefined || isNaN(value)) return "0";
  const num = Number(value);
  return num.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
  });
}

import { BrigadirSelectField } from "@/components/common/brigadir-select";
import { ChevronDown, ChevronUp, FileText } from "lucide-react";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

interface MoveToProgressModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  work: BoardWorkItem | null;
  onConfirm: (data: MoveToProgressRequest) => Promise<void>;
  permissions?: {
    isRequestMoney: boolean;
    isCreate: boolean;
    isUpdateStatus: boolean;
    isUpdateChildStatus: boolean;
    isUpdate: boolean;
    isDelete: boolean;
  } | null;
}

export const MoveToProgressModal = memo(function MoveToProgressModal({
  open,
  onOpenChange,
  work,
  onConfirm,
  permissions,
}: MoveToProgressModalProps) {
  const [resourcesOpen, setResourcesOpen] = useState(true);
  const [detailsOpen, setDetailsOpen] = useState(true);
  const [tag, setTag] = useState("");
  const [tagSearch, setTagSearch] = useState("");

  // Modal yopiq bo‘lganda teglar so‘rovi ketmaydi — yuklanish va tarmoq yuki kamayadi
  const { data: tagsData } = useWorkOrderTags(tagSearch, { enabled: open });
  const tagOptions = useMemo(() => {
    return (tagsData?.data || []).map((t: string) => ({ value: t, label: t }));
  }, [tagsData]);

  const { user } = useAuthStore();
  const canEditDetails = (user?.roles ?? []).some(
    (r) =>
      String(r).toUpperCase() === "ADMIN" ||
      String(r).toUpperCase() === "FOREMAN",
  );

  const form = useMoveToProgressForm({ work, open });
  const { effectivePermissions } = useMoveToProgressPermissions({
    permissions: permissions ?? null,
    open,
  });
  const resources = useMoveToProgressResources({
    open,
    work,
    amount: form.amount,
    unitPrice: form.unitPrice,
  });
  const brigadir = useMoveToProgressBrigadir({
    work,
    open,
    buildingId: form.buildingId,
    bossId: form.bossId,
    setBossId: form.setBossId,
  });
  const submit = useMoveToProgressSubmit({
    work,
    onConfirm,
    onOpenChange,
    effectivePermissions,
    form: { ...form.formForSubmit, tag },
    summaryConsumeItems: resources.summaryConsumeItems,
    quantities: resources.quantities,
    unitPrices: resources.unitPrices,
    refetchResources: resources.refetchResources,
  });

  const {
    buildings,
    buildingSection,
    buildingId,
    buildingSectionId,
    categoryName,
    workTypeName,
    workCode,
    unit,
    amount,
    setAmount,
    unitPrice,
    setUnitPrice,
    moneyTypeId,
    bossId,
    setBossId,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    comment,
    setComment,
    createdWorkOrderId,
    floors,
    setFloors,
  } = form;

  // Қаватлар сонини 2 манбадан излаймиз — қайси биринчи мусбат бўлса:
  //   1) `work.floorCount` (board API janovında келади)
  //   2) танланган бўлимнинг `floorCount` (sections API'дан, fallback)
  const workFloorCount =
    typeof work?.floorCount === "number" ? work.floorCount : 0;
  const sectionFloorCount =
    buildingSection.find((s) => s.id === buildingSectionId)?.floorCount ?? 0;
  const floorCount =
    workFloorCount > 0
      ? workFloorCount
      : sectionFloorCount > 0
        ? sectionFloorCount
        : 0;
  const showFloorsBlock = floorCount > 0;

  const {
    tab,
    setTab,
    resourcesLoading,
    resourcesError,
    items,
    total,
    selectedIds,
    unitPrices,
    updateUnitPrice,
    summaryConsumeItems,
  } = resources;

  const {
    filteredBrigadirs,
    selectedBrigadir,
    brigadirOpen,
    setBrigadirOpen,
    brigadirSearch,
    setBrigadirSearch,
    showCreateBrigadir,
    setShowCreateBrigadir,
    creatingBrigadir,
    hasMore,
    loadingMore,
    loadMore,
    newBrigadirData,
    setNewBrigadirData,
    handleCreateBrigadir,
  } = brigadir;

  const { handleSubmit, handleConsumeResources, loading, consumeLoading } =
    submit;

  if (!work) return null;

  const plannedAmount = work.amount || 0;
  const completedAmount = work.completedAmount || 0;

  const currentProgressPercent = (() => {
    if (!plannedAmount || !completedAmount) return 0;
    const raw = (completedAmount / plannedAmount) * 100;
    return Math.max(0, Math.min(100, raw));
  })();

  const progress = currentProgressPercent;

  const buildingName =
    work.buildingName ||
    buildings.find((b) => b.id === buildingId)?.name ||
    "Танланмаган";

  const sectionName =
    work.buildingSectionName ||
    buildingSection.find((s) => s.id === buildingSectionId)?.name ||
    "Танланмаган";

  const totalSum = (amount || 0) * (unitPrice || 0);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          aria-describedby={undefined}
          className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col"
        >
          <DialogHeader>
            <DialogTitle className="text-xl truncate">
              <div className="flex items-center gap-3 flex-wrap">
                {work.categoryName && (
                  <span className="text-blue-500 border border-blue-500 rounded-md px-2 py-1 text-sm font-medium shrink-0">
                    {work.categoryName}
                  </span>
                )}
                {(buildingName || sectionName) && (
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-gray-100 border border-gray-200 px-3 py-1.5 text-base font-semibold text-gray-800 shrink-0">
                    {buildingName && (
                      <span
                        className="truncate max-w-[260px]"
                        title={buildingName}
                      >
                        {buildingName}
                      </span>
                    )}
                    {buildingName && sectionName && (
                      <span className="text-gray-400">/</span>
                    )}
                    {sectionName && (
                      <span
                        className="truncate max-w-[220px]"
                        title={sectionName}
                      >
                        {sectionName}
                      </span>
                    )}
                  </span>
                )}
              </div>
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto flex flex-col gap-4">
            <div className="space-y-4">
              {/* Асосий маълумотлар — dropdown */}
              <div className="border rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => setDetailsOpen(!detailsOpen)}
                  className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <FileText size={18} className="text-gray-600" />
                    <span className="font-medium text-gray-900">
                      Асосий маълумотлар
                    </span>
                  </div>
                  {detailsOpen ? (
                    <ChevronUp size={20} className="text-gray-500" />
                  ) : (
                    <ChevronDown size={20} className="text-gray-500" />
                  )}
                </button>

                {detailsOpen && (
                  <div className="p-4 bg-white space-y-4">
                    {/* Row 0 — Иш коди + Иш номи (компакт битта картада) */}
                    {(() => {
                      const code = workCode || work.workCode || "";
                      const name = workTypeName || work.workType || "";
                      if (!code && !name) return null;
                      return (
                        <div className="flex items-center gap-3 px-3 py-2 rounded-md border border-gray-200 bg-gradient-to-r from-gray-50 to-white">
                          {code && (
                            <span className="font-mono text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-1 rounded shrink-0">
                              {code}
                            </span>
                          )}
                          {name && (
                            <span
                              className="text-base font-semibold text-gray-900 truncate flex-1 min-w-0"
                              title={name}
                            >
                              {name}
                            </span>
                          )}
                        </div>
                      );
                    })()}

                    {/* Row 1 */}
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-[40px_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
                      <div>
                        <div className="text-xs text-gray-600 mb-1">
                          Бирлик
                        </div>
                        <div className="inline-flex h-9 min-w-12 items-center justify-center rounded-md border border-gray-300 bg-gray-50 px-3 text-base font-semibold text-gray-700">
                          {unit || work.unit || "—"}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-600 mb-1">
                          Иш миқдори
                        </div>
                        {canEditDetails ? (
                          <FormattedNumberInput
                            value={amount}
                            onChange={(value) => {
                              setAmount(value);
                            }}
                            placeholder="0"
                            className={cn(
                              "h-9 text-sm",
                              (!amount || amount === 0) &&
                                "border-2 border-red-500 rounded-md",
                            )}
                          />
                        ) : (
                          <div className="text-sm font-medium text-gray-900">
                            {formatNumberSpace(amount)}
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="text-xs text-gray-600 mb-1">
                          Бирлик нархи
                        </div>
                        {canEditDetails ? (
                          <FormattedNumberInput
                            value={unitPrice}
                            onChange={(value) => {
                              setUnitPrice(value);
                            }}
                            placeholder="0"
                            className={cn(
                              "h-9 text-sm",
                              (!unitPrice || unitPrice === 0) &&
                                "border-2 border-red-500 rounded-md",
                            )}
                          />
                        ) : (
                          <div className="text-sm font-medium text-gray-900">
                            {unitPrice
                              ? `${formatNumberSpace(unitPrice)} UZS`
                              : "—"}
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="text-xs text-gray-600 mb-1">
                          Умумий сумма
                        </div>
                        <div className="text-sm font-semibold text-gray-900">
                          {totalSum
                            ? `${totalSum.toLocaleString("en-US", { maximumFractionDigits: 4 })} UZS`
                            : "—"}
                        </div>
                      </div>
                    </div>

                    {/* Row 2 — Бригадир | Бошланиш | Тугаш | (Қаватлар) | Тэг */}
                    <div
                      className={cn(
                        "grid grid-cols-1 gap-3",
                        showFloorsBlock ? "md:grid-cols-5" : "md:grid-cols-4",
                      )}
                    >
                      <div className={cn("rounded-md")}>
                        {/* <div className="text-xs text-gray-600 mb-1">Бригадир</div> */}
                        {canEditDetails ? (
                          <BrigadirSelectField
                            open={brigadirOpen}
                            onOpenChange={setBrigadirOpen}
                            search={brigadirSearch}
                            onSearchChange={setBrigadirSearch}
                            filteredBrigadirs={filteredBrigadirs}
                            hasMore={hasMore}
                            loadingMore={loadingMore}
                            onLoadMore={loadMore}
                            bossId={bossId}
                            onBossIdChange={setBossId}
                            selectedBrigadir={selectedBrigadir}
                            showCreateBrigadir={showCreateBrigadir}
                            onShowCreateBrigadirChange={setShowCreateBrigadir}
                            newBrigadirData={newBrigadirData}
                            onNewBrigadirDataChange={setNewBrigadirData}
                            creatingBrigadir={creatingBrigadir}
                            onCreateBrigadir={handleCreateBrigadir}
                            buildingId={buildingId}
                          />
                        ) : (
                          <div className="text-sm font-medium text-gray-900">
                            {selectedBrigadir?.name ?? "—"}
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="text-xs text-gray-600 mb-1">
                          Бошланиш сана <span className="text-red-500">*</span>
                        </div>
                        {canEditDetails ? (
                          <Input
                            type="date"
                            value={startDate ? formatDate(startDate) : ""}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="h-9 text-sm"
                          />
                        ) : (
                          <div className="text-sm font-medium text-gray-900">
                            {startDate ? formatDate(startDate) : "—"}
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="text-xs text-gray-600 mb-1">
                          Тугаш сана <span className="text-red-500">*</span>
                        </div>
                        {canEditDetails ? (
                          <Input
                            type="date"
                            value={endDate ? formatDate(endDate) : ""}
                            onChange={(e) => setEndDate(e.target.value)}
                            min={new Date().toISOString().split("T")[0]}
                            className={cn(
                              "h-9 text-sm rounded-md",
                              !endDate && "border-2 border-red-500",
                            )}
                          />
                        ) : (
                          <div className="text-sm font-medium text-gray-900">
                            {endDate ? formatDate(endDate) : "—"}
                          </div>
                        )}
                      </div>
                      {showFloorsBlock && (
                        <FloorsDistributionField
                          floorCount={floorCount}
                          floors={floors}
                          onChange={setFloors}
                          totalAmount={amount}
                          unit={unit || work.unit || ""}
                        />
                      )}
                      <div>
                        <div className="text-xs text-gray-600 mb-1">Тэг</div>
                        <EditableCombobox
                          value={tag}
                          options={tagOptions}
                          onChange={setTag}
                          onSearch={setTagSearch}
                          placeholder="Тэг танланг..."
                          searchPlaceholder="Қидириш..."
                          allowCustomValue={true}
                        />
                      </div>
                    </div>

                    {/* Row 3: Progress va Изоҳ бир қаторда (flex) */}
                    <div className="flex flex-col md:flex-row gap-3">
                      <div className="flex-1 min-w-0 space-y-3 border-2 border-gray-200 rounded-md p-3">
                        <div>
                          <div className="flex items-center justify-between">
                            <label className="block text-sm font-bold text-gray-600 mb-2">
                              Бажарилиш
                            </label>
                            <span className="flex items-center gap-2">
                              <span className="text-gray-500 text-xs">
                                Бажарилган фоиз:
                              </span>
                              <span className="font-semibold text-gray-900 text-xs">
                                {formatNumberSpace(progress)}%
                              </span>
                            </span>
                          </div>

                          <div className="mb-3">
                            <div
                              className={cn(
                                "h-2 bg-gray-100 rounded-full overflow-hidden border-2 transition-all",
                                progress >= 100 && "border-green-500",
                                progress >= 20 &&
                                  progress < 100 &&
                                  "border-yellow-500",
                                progress < 20 && "border-red-500",
                              )}
                            >
                              <div
                                className={cn(
                                  "h-full transition-all",
                                  progress >= 100 && "bg-green-500",
                                  progress >= 20 &&
                                    progress < 100 &&
                                    "bg-yellow-500",
                                  progress < 20 && "bg-red-500",
                                )}
                                style={{
                                  width: `${Math.min(100, Math.max(0, progress))}%`,
                                }}
                              />
                            </div>
                          </div>
                          <div className="mt-2 pt-2 border-t border-gray-100">
                            <div className="flex justify-between text-xs">
                              <div className="flex items-center gap-2">
                                <span className="text-gray-500">
                                  Бажарилган миқдор:
                                </span>
                                <span className="font-semibold text-gray-900">
                                  {formatNumberSpace(completedAmount)}{" "}
                                  {unit || work.unit || ""}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-gray-500">
                                  Режа бўйича миқдор:
                                </span>
                                <span className="font-semibold text-gray-900">
                                  {formatNumberSpace(plannedAmount)}{" "}
                                  {unit || work.unit || ""}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="flex-1 min-w-0 space-y-3">
                        <div>
                          <div className="text-xs text-gray-600 mb-1">Изоҳ</div>
                          {canEditDetails ? (
                            <Textarea
                              value={comment}
                              onChange={(e) => setComment(e.target.value)}
                              placeholder="Изоҳ қолдиринг..."
                              className="min-h-[100px] text-sm w-full"
                            />
                          ) : (
                            <div className="text-sm font-medium text-gray-900 min-h-[100px] p-3 rounded-md border border-gray-200 bg-gray-50 whitespace-pre-wrap">
                              {comment || "—"}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Row 4: Resources dropdown section */}
              <MoveToProgressResourcesSection
                resourcesOpen={resourcesOpen}
                setResourcesOpen={setResourcesOpen}
                tab={tab}
                setTab={setTab}
                resourcesLoading={resourcesLoading}
                resourcesError={resourcesError}
                items={items}
                total={total}
                selectedIds={selectedIds}
                unitPrices={unitPrices}
                updateUnitPrice={updateUnitPrice}
                formatNumber={formatNumberSpace}
                getDisplayName={getDisplayName}
              />
            </div>
          </div>

          <MoveToProgressModalFooter
            onClose={() => onOpenChange(false)}
            onSubmit={handleSubmit}
            onConsumeResources={
              createdWorkOrderId != null && summaryConsumeItems.length > 0
                ? handleConsumeResources
                : undefined
            }
            loading={loading}
            consumeLoading={consumeLoading}
            showConsumeButton={
              createdWorkOrderId != null && summaryConsumeItems.length > 0
            }
            submitDisabled={
              !canEditDetails ||
              loading ||
              consumeLoading ||
              !effectivePermissions?.isCreate ||
              !effectivePermissions?.isUpdateStatus ||
              !buildingId ||
              !buildingSectionId ||
              !categoryName ||
              !workTypeName ||
              !workCode ||
              !unit ||
              !amount ||
              !unitPrice ||
              !moneyTypeId ||
              !bossId ||
              !startDate ||
              !endDate
            }
          />
        </DialogContent>
      </Dialog>
    </>
  );
});
