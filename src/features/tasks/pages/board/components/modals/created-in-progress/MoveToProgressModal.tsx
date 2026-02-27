/**
 * MoveToProgressModal — CREATED → IN_PROGRESS (ишни жараёнга олиш).
 * Мантик useMoveToProgress* hookларда; UI — MoveToProgressResourcesSection, Details Sidebar, MoveToProgressModalFooter.
 */
import { useState, memo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormattedNumberInput } from "@/components/common/inputs/FormattedNumberInput";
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
  formatNumber,
  formatNumberWithDecimals,
  getDisplayName,
  formatDate,
} from "../../../utils/editWorkOrderModalUtils";
import { BrigadirSelectField } from "@/components/common/BrigadirSelectField";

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

  const form = useMoveToProgressForm({ work, open });
  const { effectivePermissions } = useMoveToProgressPermissions({
    permissions: permissions ?? null,
    open,
  });
  const resources = useMoveToProgressResources({
    open,
    work,
    amount: form.amount,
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
    form: form.formForSubmit,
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
  } = form;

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

  const totalSum =
    (work.amount || 0) *
    (unitPrice || 0);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          aria-describedby={undefined}
          className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col"
        >
          <DialogHeader>
            <DialogTitle className="text-xl truncate">
              {work.workType} ({work.unit})
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto flex flex-col gap-4">
            <div className="space-y-4">
              {/* Details card: rows 1–3 + editable fields */}
              <div className="border rounded-xl bg-white p-4 shadow-sm space-y-4">
                <h3 className="font-semibold text-gray-900">Детали</h3>

                {/* Row 1 */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div>
                    <div className="text-xs text-gray-600 mb-1">
                      Объект номи <span className="text-red-500">*</span>
                    </div>
                    <div className="text-sm font-medium text-gray-900 truncate">
                      {buildingName}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600 mb-1">
                      Объект бўлими <span className="text-red-500">*</span>
                    </div>
                    <div className="text-sm font-medium text-gray-900 truncate">
                      {sectionName}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600 mb-1">
                      Бирлик нархи
                    </div>
                    <div className="text-sm font-medium text-gray-900">
                      {unitPrice
                        ? `${formatNumber(unitPrice)} UZS`
                        : "—"}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-600 mb-1">Умумий сумма</div>
                    <div className="text-sm font-semibold text-gray-900">
                      {totalSum
                        ? `${formatNumberWithDecimals(totalSum)} UZS`
                        : "—"}
                    </div>
                  </div>
                </div>

                {/* Row 2 */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div>
                    <div className="text-xs text-gray-600 mb-1">
                      Иш миқдори
                    </div>
                    <div className="text-sm font-medium text-gray-900">
                      {formatNumber(plannedAmount)} {work.unit || ""}
                    </div>
                  </div>
                  <div>
                    <BrigadirSelectField
                      open={brigadirOpen}
                      onOpenChange={setBrigadirOpen}
                      search={brigadirSearch}
                      onSearchChange={setBrigadirSearch}
                      filteredBrigadirs={filteredBrigadirs}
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
                  </div>
                  <div>
                    <div className="text-xs text-gray-600 mb-1">
                      Бошланиш сана <span className="text-red-500">*</span>
                    </div>
                    <Input
                      type="date"
                      value={startDate ? formatDate(startDate) : ""}
                      onChange={(e) => setStartDate(e.target.value)}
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
                      onChange={(e) => setEndDate(e.target.value)}
                      min={new Date().toISOString().split("T")[0]}
                      className="h-9 text-sm"
                    />
                  </div>
                </div>

                {/* Row 3: Progress (same style as EditWorkOrder) */}
                <div className="space-y-3 border-2 border-gray-200 rounded-md p-3">
                  <div>
                    <label className="block text-sm font-bold text-gray-600 mb-2">
                      Бажарилиш
                    </label>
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
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-gray-500">Бажарилган фоиз:</span>
                          <span className="font-semibold text-gray-900">
                            {formatNumber(progress)}%
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-gray-500">Бажарилган миқдор:</span>
                          <span className="font-semibold text-gray-900">
                            {formatNumber(completedAmount)} {unit || work.unit || ""}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-gray-500">Режа бўйича миқдор:</span>
                          <span className="font-semibold text-gray-900">
                            {formatNumber(plannedAmount)} {unit || work.unit || ""}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Editable fields: amount, unit price, brigadir, dates, comment */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Жараёнга олинаётган миқдор
                    </label>
                    <FormattedNumberInput
                      value={amount}
                      onChange={(value) => {
                        setAmount(value);
                      }}
                      placeholder="0"
                      className="h-9 text-sm"
                      allowDecimals={true}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Бирлик нархи (жараён)
                    </label>
                    <FormattedNumberInput
                      value={unitPrice}
                      onChange={(value) => setUnitPrice(value)}
                      placeholder="0"
                      className="h-9 text-sm"
                      allowDecimals={true}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-gray-600 mb-1">
                    Изоҳ
                  </label>
                  <Textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="1-2 қаторли маълумот..."
                    className="min-h-[80px] text-sm"
                  />
                </div>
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
                formatNumber={formatNumber}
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
