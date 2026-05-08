/**
 * Иш буюрмасини таҳрирлаш модали.
 * Logic: hooks/useEditWorkOrderModal. UI: components/ (Header, Content, Footer, Dialogs).
 */
import { memo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useEditWorkOrderModal } from "./hooks";
import type { BoardWorkItem } from "./types";
import {
  EditWorkOrderModalHeader,
  EditWorkOrderModalFooter,
  EditWorkOrderContent,
  EditWorkOrderDialogs,
} from "./components";
import { BoardLoadingState } from "../../ui";

interface EditWorkOrderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  work: BoardWorkItem | null;
  onSuccess?: () => void;
  permissions?: {
    isRequestMoney: boolean;
    isCreate: boolean;
    isUpdateStatus: boolean;
    isUpdateChildStatus: boolean;
    isUpdate: boolean;
    isDelete: boolean;
  } | null;
  isForeman?: boolean;
  isWarehouseman?: boolean;
  /** Drag Жараёнда → Якунланди сценарийида автоматик hisobot so'rovini o'chirish uchun */
  skipAutoReport?: boolean;
}

export const EditWorkOrderModal = memo(function EditWorkOrderModal({
  open,
  onOpenChange,
  work,
  onSuccess,
  permissions,
  isForeman = false,
  isWarehouseman = false,
  skipAutoReport = false,
}: EditWorkOrderModalProps) {
  const state = useEditWorkOrderModal({
    open,
    work,
    onSuccess,
    onOpenChange,
    permissions,
    isForeman,
    isWarehouseman,
    skipAutoReport,
  });

  const isAdmin = state.isAdmin;

  if (!work) return null;

  const footerDisabled =
    state.loading ||
    !permissions?.isUpdate ||
    // Backend status COMPLETED bo'lsa — hech narsa o'zgartirib bo'lмайди
    state.workOrderDetail?.status === "COMPLETED" ||
    (!skipAutoReport && !state.isDetailsDirty) ||
    !state.buildingId ||
    !state.buildingSectionId ||
    !state.categoryName ||
    !state.unit ||
    !state.amount ||
    !state.unitPrice ||
    !state.moneyTypeId ||
    !state.bossId ||
    !state.startDate ||
    !state.endDate;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          aria-describedby={undefined}
          className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col"
        >
          <DialogHeader>
            <DialogTitle className="text-xl truncate">
              <EditWorkOrderModalHeader
                categoryName={state.categoryName}
                workCode={state.workCode}
                workTypeName={state.workTypeName}
                unit={state.unit}
                work={work}
                workOrderDetail={state.workOrderDetail}
                currentStatus={state.currentStatus}
                statusChanging={state.statusChanging}
                isForeman={isForeman}
                permissions={permissions}
                onStatusChange={state.handleStatusChange}
              />
            </DialogTitle>
          </DialogHeader>

          {work && (
            <>
              {state.fetching ? (
                <div className="flex-1 flex min-h-[280px] w-full items-center justify-center">
                  <BoardLoadingState
                    title="Маълумот юкланмоқда..."
                    subtitle="Илтимос, кутинг."
                  />
                </div>
              ) : (
                <>
                  <EditWorkOrderContent
                    work={work}
                    isWarehouseman={isWarehouseman}
                    isForeman={isForeman}
                    fetching={state.fetching}
                    detailsOpen={state.detailsOpen}
                    setDetailsOpen={state.setDetailsOpen}
                    resourcesOpen={state.resourcesOpen}
                    setResourcesOpen={state.setResourcesOpen}
                    refetchResources={state.refetchResources}
                    tab={state.tab}
                    setTab={state.setTab}
                    canShowAddResource={state.canShowAddResource}
                    addResourcePopoverOpen={state.addResourcePopoverOpen}
                    handleAddResourcePopoverOpenChange={
                      state.handleAddResourcePopoverOpenChange
                    }
                    addResourceSearch={state.addResourceSearch}
                    setAddResourceSearch={state.setAddResourceSearch}
                    addResourceListLoading={state.addResourceListLoading}
                    addResourceListError={state.addResourceListError}
                    buildingId={state.buildingId}
                    filteredAddResources={state.filteredAddResources}
                    addResourceQuantities={state.addResourceQuantities}
                    setAddResourceQuantities={state.setAddResourceQuantities}
                    addResourceUnitPrices={state.addResourceUnitPrices}
                    setAddResourceUnitPrices={state.setAddResourceUnitPrices}
                    handleAddResourcesFromPopover={
                      state.handleAddResourcesFromPopover
                    }
                    addResourceSubmitLoading={state.addResourceSubmitLoading}
                    newResourceForm={state.newResourceForm}
                    setNewResourceForm={state.setNewResourceForm}
                    handleAddNewResource={state.handleAddNewResource}
                    newResourceCreating={state.newResourceCreating}
                    newResourceIdsForPlan={state.newResourceIdsForPlan}
                    addResourceHasNextPage={state.addResourceHasNextPage}
                    addResourceFetchNextPage={state.addResourceFetchNextPage}
                    addResourceIsFetchingNextPage={
                      state.addResourceIsFetchingNextPage
                    }
                    handleAddResourceFromTypes={
                      state.handleAddResourceFromTypes
                    }
                    resourcesLoading={state.resourcesLoading}
                    resourcesError={state.resourcesError}
                    items={state.items}
                    total={state.total}
                    selectedIds={state.selectedIds}
                    toggleSelect={state.toggleSelect}
                    quantities={state.quantities}
                    updateQuantity={state.updateQuantity}
                    allSelected={state.allSelected}
                    toggleSelectAll={state.toggleSelectAll}
                    ensureItemInSummary={state.ensureItemInSummary}
                    removeItemFromSummary={state.removeItemFromSummary}
                    unitPrices={state.unitPrices}
                    updateUnitPrice={state.updateUnitPrice}
                    currentStatus={state.currentStatus}
                    canRequestResource={state.canRequestResource}
                    summaryItems={state.summaryItems}
                    handleSpendResources={state.handleSpendResources}
                    handleRequestResourcesClick={
                      (isWarehouseman || isAdmin) && state.canRequestResource
                        ? state.handleRequestResourcesClick
                        : undefined
                    }
                    loading={state.loading}
                    quantityExceededId={state.quantityExceededId}
                    clearQuantityExceeded={state.clearQuantityExceeded}
                    historyItems={
                      isWarehouseman || isAdmin ? state.historyItems : undefined
                    }
                    handleOpenReturnModal={
                      isWarehouseman || isAdmin
                        ? state.handleOpenReturnModal
                        : undefined
                    }
                    prePaymentsOpen={state.prePaymentsOpen}
                    setPrePaymentsOpen={state.setPrePaymentsOpen}
                    prePaymentsLoading={state.prePaymentsLoading}
                    prePaymentsError={state.prePaymentsError}
                    prePayments={state.prePayments}
                    prePaymentsSum={state.prePaymentsSum}
                    prePaymentsRest={state.prePaymentsRest}
                    refetchPrePayments={state.refetchPrePayments}
                    historyOpen={state.historyOpen}
                    setHistoryOpen={state.setHistoryOpen}
                    historyTab={state.historyTab}
                    setHistoryTab={state.setHistoryTab}
                    historyItemsList={state.historyItems}
                    historyLoading={state.historyLoading}
                    historyError={state.historyError}
                    refetchHistory={state.refetchHistory}
                    filesOpen={state.filesOpen}
                    setFilesOpen={state.setFilesOpen}
                    files={state.files}
                    images={state.images}
                    imageUploading={state.imageUploading}
                    handleFileSelect={state.handleFileSelect}
                    handleRemoveFile={state.handleRemoveFile}
                    handleFileDownload={state.handleFileDownload}
                    setImagePreviewUrl={state.setImagePreviewUrl}
                    setImageModalOpen={state.setImageModalOpen}
                    reportData={state.reportData}
                    setReportOpen={state.setReportOpen}
                    buildingSectionId={state.buildingSectionId}
                    setBuildingId={state.setBuildingId}
                    setBuildingSectionId={state.setBuildingSectionId}
                    buildings={state.buildings}
                    buildingSection={state.buildingSection}
                    categoryName={state.categoryName}
                    unit={state.unit}
                    amount={state.amount}
                    setAmount={state.setAmount}
                    unitPrice={state.unitPrice}
                    setUnitPrice={state.setUnitPrice}
                    workOrderDetail={state.workOrderDetail}
                    brigadirOpen={state.brigadirOpen}
                    setBrigadirOpen={state.setBrigadirOpen}
                    brigadirSearch={state.brigadirSearch}
                    setBrigadirSearch={state.setBrigadirSearch}
                    filteredBrigadirs={state.filteredBrigadirs}
                    brigadirsHasMore={state.brigadirsHasMore}
                    brigadirsLoadingMore={state.brigadirsLoadingMore}
                    loadMoreBrigadirs={state.loadMoreBrigadirs}
                    bossId={state.bossId}
                    setBossId={state.setBossId}
                    selectedBrigadir={state.selectedBrigadir}
                    setIsDetailsDirty={state.setIsDetailsDirty}
                    showCreateBrigadir={state.showCreateBrigadir}
                    setShowCreateBrigadir={state.setShowCreateBrigadir}
                    newBrigadirData={state.newBrigadirData}
                    setNewBrigadirData={state.setNewBrigadirData}
                    creatingBrigadir={state.creatingBrigadir}
                    handleCreateBrigadir={state.handleCreateBrigadir}
                    startDate={state.startDate}
                    setStartDate={state.setStartDate}
                    endDate={state.endDate}
                    setEndDate={state.setEndDate}
                    comment={state.comment}
                    setComment={state.setComment}
                    tag={state.tag}
                    onTagChange={state.setTag}
                    onTagSearchChange={state.setTagSearch}
                    tagOptions={state.tagOptions}
                    floors={state.floors}
                    setFloors={state.setFloors}
                    floorCount={state.floorCount}
                  />
                  <EditWorkOrderModalFooter
                    onClose={() => onOpenChange(false)}
                    onSubmit={state.handleSubmit}
                    loading={state.loading}
                    disabled={footerDisabled}
                    isForeman={isForeman}
                    status={state.currentStatus}
                    statusChanging={state.statusChanging}
                    onStatusChange={state.handleStatusChange}
                  />
                </>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      <EditWorkOrderDialogs
        imageModalOpen={state.imageModalOpen}
        setImageModalOpen={state.setImageModalOpen}
        imagePreviewUrl={state.imagePreviewUrl}
        reportOpen={state.reportOpen}
        setReportOpen={state.setReportOpen}
        reportWorkOrderId={state.reportWorkOrderId}
        reportData={state.reportData}
        reportLoading={state.reportLoading}
        bossName={state.bossName}
        returnModalOpen={state.returnModalOpen}
        setReturnModalOpen={state.setReturnModalOpen}
        selectedReturnItem={state.selectedReturnItem}
        setSelectedReturnItem={state.setSelectedReturnItem}
        returnAmount={state.returnAmount}
        setReturnAmount={state.setReturnAmount}
        handleReturnResource={state.handleReturnResource}
        returning={state.returning}
        showResourceRequest={
          (isWarehouseman || isAdmin) && state.canRequestResource
        }
        requestOpen={state.requestOpen}
        handleRequestDialogClose={state.handleRequestDialogClose}
        requestSource={state.requestSource}
        setRequestSource={state.setRequestSource}
        buildingOptionsForRequest={state.buildingOptionsForRequest}
        buildingId={state.buildingId}
        buildings={state.buildings}
        workBuildingName={work?.buildingName}
        requestItems={state.requestItems}
        requestQty={state.requestQty}
        setRequestQty={state.setRequestQty}
        requestItemsLoading={state.requestItemsLoading}
        requestError={state.requestError}
        requestNote={state.requestNote}
        setRequestNote={state.setRequestNote}
        requestDate={state.requestDate}
        setRequestDate={state.setRequestDate}
        handleRequestSubmit={state.handleRequestSubmit}
        requestSubmitLoading={state.requestSubmitLoading}
      />
    </>
  );
});
