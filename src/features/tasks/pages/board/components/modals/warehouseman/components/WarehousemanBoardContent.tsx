import { ResourcesSection } from "../../../ResourcesSection";
import { HistorySection } from "../../../HistorySection";
import { FilesSection } from "../../../FilesSection";
import { DetailsSidebar } from "../../../DetailsSidebar";
import type { BoardWorkItem } from "../types";
import type { UseWarehousemanBoardModalReturn } from "../hooks/useWarehousemanBoardModal";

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
    buildingSectionId,
    categoryName,
    unit,
    amount,
    unitPrice,
    bossId,
    startDate,
    endDate,
    comment,
    files,
    buildings,
    buildingSection,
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
    setBuildingId,
    setBuildingSectionId,
    setStartDate,
    setEndDate,
    setComment,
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

  return (
    <>
      <div className="flex-1 overflow-y-auto flex flex-col gap-4 pr-5">
        {/* Details + progress (reusable sidebar in card) */}
        <DetailsSidebar
          fetching={fetching}
          buildingId={buildingId}
          buildingSectionId={buildingSectionId}
          onBuildingIdChange={setBuildingId}
          onBuildingSectionIdChange={setBuildingSectionId}
          buildings={buildings}
          buildingSection={buildingSection}
          categoryName={categoryName}
          unit={unit}
          amount={amount}
          unitPrice={unitPrice}
          workOrderDetail={workOrderDetail}
          work={work}
          brigadirOpen={false}
          onBrigadirOpenChange={() => {}}
          brigadirSearch=""
          onBrigadirSearchChange={() => {}}
          filteredBrigadirs={[]}
          bossId={bossId}
          onBossIdChange={() => {}}
          selectedBrigadir={null}
          onDetailsDirty={() => {}}
          showCreateBrigadir={false}
          onShowCreateBrigadirChange={() => {}}
          newBrigadirData={{
            fullName: "",
            phoneNumber: "",
            password: "default123@",
            buildingIds: [],
            salary: null,
            moneyTypeId: 1,
            jobTitle: "",
            roles: [],
            comment: null,
          }}
          onNewBrigadirDataChange={() => {}}
          creatingBrigadir={false}
          onCreateBrigadir={() => {}}
          startDate={startDate}
          endDate={endDate}
          comment={comment}
          onStartDateChange={setStartDate}
          onEndDateChange={setEndDate}
          onCommentChange={setComment}
          className="w-full border rounded-xl p-4 shadow-sm border-gray-200 pl-4"
        />

        {/* Resources, History, Files — stacked like ViewCreatedWork */}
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

