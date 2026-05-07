import { FileText, ChevronDown, ChevronUp } from "lucide-react";
import { ResourcesSection } from "../../../ResourcesSection";
import { HistorySection } from "../../../HistorySection";
import { FilesSection } from "../../../FilesSection";
import type { BoardWorkItem } from "../types";
import type { UseWarehousemanBoardModalReturn } from "../hooks/useWarehousemanBoardModal";
import {
  formatNumber,
  formatNumberWithDecimals,
  formatDate,
} from "../../../../utils/editWorkOrderModalUtils";

export interface WarehousemanBoardContentProps {
  work: BoardWorkItem;
  state: UseWarehousemanBoardModalReturn;
  detailsOpen: boolean;
  setDetailsOpen: (open: boolean) => void;
}

export const WarehousemanBoardContent = ({
  work,
  state,
  detailsOpen,
  setDetailsOpen,
}: WarehousemanBoardContentProps) => {
  const {
    canRequestResource,
    fetching,
    isFinishedOrArchived,
    workOrderDetail,
    buildingId,
    unit,
    amount,
    unitPrice,
    startDate,
    endDate,
    files,
    images,
    resourcesOpen,
    setResourcesOpen,
    historyOpen,
    setHistoryOpen,
    filesOpen,
    setFilesOpen,
    tab,
    setTab,
    resourcesLoading,
    resourcesError,
    items,
    total,
    selectedIds,
    quantities,
    unitPrices,
    quantityExceededId,
    clearQuantityExceeded,
    toggleSelect,
    updateQuantity,
    updateUnitPrice,
    ensureItemInSummary,
    removeItemFromSummary,
    allSelected,
    toggleSelectAll,
    refetchResources,
    summaryItems,
    addResourcePopoverOpen,
    setAddResourcePopoverOpen,
    addResourceSearch,
    setAddResourceSearch,
    addResourceListLoading,
    addResourceListError,
    filteredAddResources,
    addResourceQuantities,
    setAddResourceQuantities,
    addResourceUnitPrices,
    setAddResourceUnitPrices,
    addResourceSubmitLoading,
    newResourceForm,
    setNewResourceForm,
    newResourceCreating,
    newResourceIdsForPlan,
    addResourceHasNextPage,
    addResourceFetchNextPage,
    addResourceIsFetchingNextPage,
    imageUploading,
    historyTab,
    setHistoryTab,
    historyItems,
    historyLoading,
    historyError,
    handleSpendResources,
    handleAddResourcesFromPopover,
    handleAddNewResource,
    handleOpenReturnModal,
    handleFileSelect,
    handleRemoveFile,
    setImagePreviewUrl,
    setImageModalOpen,
    spendResourcesLoading,
  } = state;

  const planAmount =
    workOrderDetail?.planAmount ??
    work.totalAmount ??
    amount ??
    work.amount ??
    0;

  const completedAmount =
    workOrderDetail?.completedAmount ?? work.completedAmount ?? 0;

  const progress =
    workOrderDetail?.completedPercent ??
    work.progress ??
    (planAmount > 0 ? (completedAmount / planAmount) * 100 : 0);

  const safeUnitPrice = workOrderDetail?.unitPrice ?? unitPrice ?? 0;
  const baseAmount = amount || workOrderDetail?.amount || work.amount || 0;
  const totalSum = baseAmount * safeUnitPrice;

  const bossName =
    (workOrderDetail as any)?.bossName || (work as any).bossName || "—";
  const start = workOrderDetail?.start || startDate || "";
  const end = workOrderDetail?.end || endDate || "";

  return (
    <div className="overflow-y-auto">
      <div className="flex-1 overflow-y-auto flex flex-col gap-4 pr-5">
        {/* Асосий маълумотлар — collapsible (EditWorkOrderModal / ViewCreatedWorkModal га мос) */}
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
                const code = workOrderDetail?.workCode || work.workCode || "";
                const name = workOrderDetail?.workType || work.workType || "";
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

              {/* Row 1 — Иш миқдори | Бирлик нархи | Умумий сумма | Бригадир */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <div className="text-xs text-gray-600 mb-1">Иш миқдори</div>
                  <div className="text-sm font-medium text-gray-900">
                    {formatNumber(work.amount)} {unit || work.unit || ""}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 mb-1">Бирлик нархи</div>
                  <div className="text-sm font-medium text-gray-900">
                    {safeUnitPrice
                      ? `${formatNumber(safeUnitPrice)} UZS`
                      : fetching
                        ? "Юкланмоқда..."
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
                <div>
                  <div className="text-xs text-gray-600 mb-1">Бригадир</div>
                  <div className="text-sm font-medium text-gray-900 truncate">
                    {bossName}
                  </div>
                </div>
              </div>

              {/* Row 2 — Бошланиш сана | Тугаш сана */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <div className="text-xs text-gray-600 mb-1">
                    Бошланиш сана
                  </div>
                  <div className="text-sm font-medium text-gray-900">
                    {start ? formatDate(start) : "—"}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 mb-1">Тугаш сана</div>
                  <div className="text-sm font-medium text-gray-900">
                    {end ? formatDate(end) : "—"}
                  </div>
                </div>
              </div>

              {/* Row 3 — Progress va Изоҳ бир қаторда (ViewCreatedWorkContent га мос) */}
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
                          {formatNumber(progress)}%
                        </span>
                      </span>
                    </div>
                    <div className="mb-3">
                      <div
                        className={`h-2 bg-gray-100 rounded-full overflow-hidden border-2 transition-all ${
                          progress >= 100
                            ? "border-green-500"
                            : progress >= 20
                              ? "border-yellow-500"
                              : "border-red-500"
                        }`}
                      >
                        <div
                          className={`h-full transition-all ${
                            progress >= 100
                              ? "bg-green-500"
                              : progress >= 20
                                ? "bg-yellow-500"
                                : "bg-red-500"
                          }`}
                          style={{
                            width: `${Math.min(100, Math.max(0, progress))}%`,
                          }}
                        />
                      </div>
                    </div>
                    <div className="mt-2 pt-2 border-t border-gray-100">
                      <div className="flex justify-between text-xs flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-gray-500">
                            Бажарилган миқдор:
                          </span>
                          <span className="font-semibold text-gray-900">
                            {formatNumber(completedAmount)}{" "}
                            {unit || work.unit || ""}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-gray-500">
                            Режа бўйича миқдор:
                          </span>
                          <span className="font-semibold text-gray-900">
                            {formatNumber(planAmount)} {unit || work.unit || ""}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-gray-600 mb-1">Изоҳ</div>
                  <div className="text-sm text-gray-900 bg-gray-50 rounded-lg px-3 py-2 min-h-[100px] border border-gray-200 break-words">
                    {state.comment
                      ? state.comment
                      : fetching
                        ? "Юкланмоқда..."
                        : "Изоҳ мавжуд эмас"}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Row 4: Resources / History / Files dropdowns */}
        <div className="space-y-4">
          <ResourcesSection
            open={resourcesOpen}
            onOpenChange={setResourcesOpen}
            onRefetch={refetchResources}
            tab={tab}
            onTabChange={setTab}
            canShowAddResource={!isFinishedOrArchived}
            addResourcePopoverOpen={addResourcePopoverOpen}
            onAddResourcePopoverOpenChange={setAddResourcePopoverOpen}
            addResourceSearch={addResourceSearch}
            onAddResourceSearchChange={setAddResourceSearch}
            addResourceListLoading={addResourceListLoading}
            addResourceListError={addResourceListError}
            buildingId={buildingId}
            filteredAddResources={filteredAddResources}
            addResourceQuantities={addResourceQuantities}
            onAddResourceQuantitiesChange={setAddResourceQuantities}
            addResourceUnitPrices={addResourceUnitPrices}
            onAddResourceUnitPricesChange={setAddResourceUnitPrices}
            onAddResourcesFromPopover={handleAddResourcesFromPopover}
            addResourceSubmitLoading={addResourceSubmitLoading}
            newResourceForm={newResourceForm}
            onNewResourceFormChange={(v: Record<string, unknown>) =>
              setNewResourceForm((prev) => ({ ...prev, ...v }))
            }
            onAddNewResource={handleAddNewResource}
            newResourceCreating={newResourceCreating}
            newResourceIdsForPlan={newResourceIdsForPlan}
            addResourceHasNextPage={addResourceHasNextPage}
            addResourceFetchNextPage={addResourceFetchNextPage}
            addResourceIsFetchingNextPage={addResourceIsFetchingNextPage}
            onAddResourceFromTypes={() => {}}
            resourcesLoading={resourcesLoading}
            resourcesError={resourcesError}
            items={items}
            total={total}
            selectedIds={selectedIds}
            toggleSelect={toggleSelect}
            quantities={quantities}
            updateQuantity={updateQuantity}
            ensureItemInSummary={ensureItemInSummary}
            removeItemFromSummary={removeItemFromSummary}
            unitPrices={unitPrices}
            updateUnitPrice={updateUnitPrice}
            allSelected={allSelected}
            toggleSelectAll={toggleSelectAll}
            work={work}
            currentStatus={state.currentStatus}
            isWarehouseman
            canRequestResource={canRequestResource && !isFinishedOrArchived}
            summaryItems={summaryItems}
            onSpendResources={handleSpendResources}
            onRequestResourcesClick={
              canRequestResource && !isFinishedOrArchived
                ? state.handleRequestResourcesClick
                : undefined
            }
            submitLoading={spendResourcesLoading}
            quantityExceededId={quantityExceededId ?? undefined}
            onClearQuantityExceeded={clearQuantityExceeded}
            historyItems={historyItems}
            onOpenReturnModal={
              isFinishedOrArchived ? undefined : handleOpenReturnModal
            }
          />

          <HistorySection
            open={historyOpen}
            onOpenChange={setHistoryOpen}
            tab={historyTab}
            onTabChange={setHistoryTab}
            items={historyItems}
            loading={historyLoading}
            error={historyError}
            onRefetch={state.refetchHistory}
            isWarehouseman
            isForeman={false}
          />

          <FilesSection
            open={filesOpen}
            onOpenChange={setFilesOpen}
            files={files}
            images={images}
            uploading={imageUploading}
            onFileSelect={handleFileSelect}
            onRemoveFile={handleRemoveFile}
            onPreview={(url: string) => {
              setImagePreviewUrl(url);
              setImageModalOpen(true);
            }}
            reportData={null}
            onReportClick={() => {}}
          />
        </div>
      </div>
    </div>
  );
};
