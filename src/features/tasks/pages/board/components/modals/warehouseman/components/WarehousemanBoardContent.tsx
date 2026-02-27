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
}

export const WarehousemanBoardContent = ({
  work,
  state,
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

  const buildingName =
    workOrderDetail?.buildingName || work.buildingName || "—";
  const sectionName =
    (workOrderDetail as any)?.buildingSection ||
    work.buildingSectionName ||
    "—";
  const bossName =
    (workOrderDetail as any)?.bossName || (work as any).bossName || "—";
  const start = workOrderDetail?.start || startDate || "";
  const end = workOrderDetail?.end || endDate || "";

  return (
    <>
      <div className="flex-1 overflow-y-auto flex flex-col gap-4 pr-5">
        {/* Compact header: two rows + progress */}
        <div className="border rounded-xl bg-white p-4 shadow-sm space-y-3">
          {/* Row 1 */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <div className="text-xs text-gray-500 mb-1">Объект номи</div>
              <div className="text-sm font-medium text-gray-900 truncate">
                {buildingName}
              </div>
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">Объект бўлими</div>
              <div className="text-sm font-medium text-gray-900 truncate">
                {sectionName}
              </div>
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">Бирлик нархи</div>
              <div className="text-sm font-medium text-gray-900">
                {safeUnitPrice
                  ? `${formatNumber(safeUnitPrice)} UZS`
                  : fetching
                    ? "Юкланмоқда..."
                    : "—"}
              </div>
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">Умумий сумма</div>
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
              <div className="text-xs text-gray-500 mb-1">Иш миқдори</div>
              <div className="text-sm font-medium text-gray-900">
                {formatNumber(planAmount)} {unit || work.unit || ""}
              </div>
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">Биргадир</div>
              <div className="text-sm font-medium text-gray-900 truncate">
                {bossName}
              </div>
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">Бошланиш сана</div>
              <div className="text-sm font-medium text-gray-900">
                {start ? formatDate(start) : "—"}
              </div>
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">Тугаш сана</div>
              <div className="text-sm font-medium text-gray-900">
                {end ? formatDate(end) : "—"}
              </div>
            </div>
          </div>

          {/* Row 3: Progress */}
          <div className="space-y-2">
            <div className="text-xs text-gray-500 mb-1">Бажарилиш</div>
            <div className="mb-2">
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden border-2 border-gray-200">
                <div
                  className="h-full bg-[#635bff] transition-all"
                  style={{
                    width: `${Math.min(100, Math.max(0, progress))}%`,
                  }}
                />
              </div>
            </div>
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
                  {formatNumber(planAmount)} {unit || work.unit || ""}
                </span>
              </div>
            </div>
          </div>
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
            work={work}
            currentStatus={state.currentStatus}
            isForeman={false}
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
    </>
  );
}

