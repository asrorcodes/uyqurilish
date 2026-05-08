/**
 * EditWorkOrderModal — asosiy kontent: Асосий маълумотлар (collapsible), Resources, PrePayments, History, Files.
 * UI — MoveToProgressModal га мос: collapsible "Асосий маълумотлар", border rounded-lg, ChevronUp/Down.
 */
import { memo } from "react";
import { ChevronDown, ChevronUp, FileText } from "lucide-react";
import { ResourcesSection } from "../../../ResourcesSection";
import { PrePaymentsSection } from "../../../PrePaymentsSection";
import { HistorySection } from "../../../HistorySection";
import { FilesSection } from "../../../FilesSection";
import { DetailsSidebar } from "../../../DetailsSidebar";
import type { BoardWorkItem } from "../types";
import type {
  WorkOrderDetail,
  WorkOrderResourceHistoryItem,
  Files,
} from "../api";
import type { ResourceItem } from "../hooks";
import type { ChiefCreateRequest } from "@/features/chiefs/types";

export interface EditWorkOrderContentProps {
  work: BoardWorkItem;
  isWarehouseman: boolean;
  isForeman: boolean;
  fetching: boolean;
  detailsOpen: boolean;
  setDetailsOpen: (v: boolean) => void;
  // Resources
  resourcesOpen: boolean;
  setResourcesOpen: (v: boolean) => void;
  refetchResources: (() => Promise<void>) | undefined;
  tab: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE";
  setTab: (t: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE") => void;
  canShowAddResource: boolean;
  addResourcePopoverOpen: boolean;
  handleAddResourcePopoverOpenChange: (open: boolean) => void;
  addResourceSearch: string;
  setAddResourceSearch: (v: string) => void;
  addResourceListLoading: boolean;
  addResourceListError: string | null;
  buildingId: number | null;
  addResourceHasNextPage?: boolean;
  addResourceFetchNextPage?: () => void;
  addResourceIsFetchingNextPage?: boolean;
  filteredAddResources: any[];
  addResourceQuantities: Record<number, number>;
  setAddResourceQuantities: (
    v:
      | Record<number, number>
      | ((prev: Record<number, number>) => Record<number, number>),
  ) => void;
  addResourceUnitPrices: Record<number, number>;
  setAddResourceUnitPrices: (
    v:
      | Record<number, number>
      | ((prev: Record<number, number>) => Record<number, number>),
  ) => void;
  handleAddResourcesFromPopover: () => Promise<void>;
  addResourceSubmitLoading: boolean;
  newResourceForm: any;
  setNewResourceForm: (v: any) => void;
  handleAddNewResource: (data: any) => Promise<void>;
  newResourceCreating: boolean;
  newResourceIdsForPlan: number[];
  handleAddResourceFromTypes: (
    resourceType: { id: number; name: string; code: string; unit: string },
    quantity: number,
    unitPrice?: number,
  ) => void;
  resourcesLoading: boolean;
  resourcesError: string | null;
  items: ResourceItem[];
  total: number;
  selectedIds: number[];
  toggleSelect: (id: number, item: ResourceItem) => void;
  quantities: Record<number, number>;
  updateQuantity: (id: number, value: number) => void;
  ensureItemInSummary: (
    id: number,
    item: ResourceItem,
    itemTab: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE",
  ) => void;
  removeItemFromSummary: (id: number) => void;
  unitPrices: Record<number, number>;
  updateUnitPrice: (id: number, value: number) => void;
  currentStatus: "IN_PROGRESS" | "FINISHED" | "ARCHIVED" | "COMPLETED" | null;
  canRequestResource: boolean;
  summaryItems: any[];
  handleSpendResources: () => Promise<void>;
  handleRequestResourcesClick: (() => void) | undefined;
  loading: boolean;
  quantityExceededId: number | null | undefined;
  clearQuantityExceeded: () => void;
  allSelected: boolean;
  toggleSelectAll: () => void;
  historyItems: WorkOrderResourceHistoryItem[] | undefined;
  handleOpenReturnModal:
    | ((item: WorkOrderResourceHistoryItem) => void)
    | undefined;
  // PrePayments
  prePaymentsOpen: boolean;
  setPrePaymentsOpen: (v: boolean) => void;
  prePaymentsLoading: boolean;
  prePaymentsError: string | null;
  prePayments: any[];
  prePaymentsSum: number;
  prePaymentsRest: number;
  refetchPrePayments: () => Promise<void>;
  // History
  historyOpen: boolean;
  setHistoryOpen: (v: boolean) => void;
  historyTab: "all" | "material" | "instrument" | "technique";
  setHistoryTab: (t: "all" | "material" | "instrument" | "technique") => void;
  historyItemsList: WorkOrderResourceHistoryItem[];
  historyLoading: boolean;
  historyError: string | null;
  refetchHistory: () => Promise<void>;
  // Files
  filesOpen: boolean;
  setFilesOpen: (v: boolean) => void;
  files: any[];
  imageUploading: boolean;
  handleFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  handleRemoveFile: (path: string) => Promise<boolean>;
  handleFileDownload?: (url: string, name: string) => void | Promise<void>;
  images?: Files[];
  setImagePreviewUrl: (v: string) => void;
  setImageModalOpen: (v: boolean) => void;
  reportData: any;
  setReportOpen: (v: boolean) => void;
  // Details sidebar
  buildingSectionId: number | null;
  setBuildingId: (id: number) => void;
  setBuildingSectionId: (id: number | null) => void;
  buildings: { id: number; name: string }[];
  buildingSection: { id: number; name: string }[];
  categoryName: string;
  unit: string;
  amount: number;
  setAmount: (v: number) => void;
  unitPrice: number;
  setUnitPrice: (v: number) => void;
  workOrderDetail: WorkOrderDetail | null;
  brigadirOpen: boolean;
  setBrigadirOpen: (v: boolean) => void;
  brigadirSearch: string;
  setBrigadirSearch: (v: string) => void;
  filteredBrigadirs: any[];
  brigadirsHasMore?: boolean;
  brigadirsLoadingMore?: boolean;
  loadMoreBrigadirs?: () => void;
  bossId: number | null;
  setBossId: (v: number | null) => void;
  selectedBrigadir: any;
  setIsDetailsDirty: (v: boolean) => void;
  showCreateBrigadir: boolean;
  setShowCreateBrigadir: (v: boolean) => void;
  newBrigadirData: ChiefCreateRequest;
  setNewBrigadirData: (
    v: ChiefCreateRequest | ((prev: ChiefCreateRequest) => ChiefCreateRequest),
  ) => void;
  creatingBrigadir: boolean;
  handleCreateBrigadir: () => Promise<void>;
  startDate: string;
  setStartDate: (v: string) => void;
  endDate: string;
  setEndDate: (v: string) => void;
  comment: string;
  setComment: (v: string) => void;
  tag: string;
  onTagChange: (v: string) => void;
  onTagSearchChange: (v: string) => void;
  tagOptions: { label: string; value: string }[];
  floors: Record<number, number>;
  setFloors: (
    v:
      | Record<number, number>
      | ((prev: Record<number, number>) => Record<number, number>),
  ) => void;
  floorCount: number;
}

export const EditWorkOrderContent = memo(function EditWorkOrderContent(
  props: EditWorkOrderContentProps,
) {
  const {
    work,
    isWarehouseman,
    isForeman,
    fetching,
    detailsOpen,
    setDetailsOpen,
    resourcesOpen,
    setResourcesOpen,
    refetchResources,
    tab,
    setTab,
    canShowAddResource,
    addResourcePopoverOpen,
    handleAddResourcePopoverOpenChange,
    addResourceSearch,
    setAddResourceSearch,
    addResourceListLoading,
    addResourceListError,
    buildingId,
    filteredAddResources,
    addResourceQuantities,
    setAddResourceQuantities,
    addResourceUnitPrices,
    setAddResourceUnitPrices,
    handleAddResourcesFromPopover,
    addResourceSubmitLoading,
    newResourceForm,
    setNewResourceForm,
    handleAddNewResource,
    newResourceCreating,
    newResourceIdsForPlan,
    addResourceHasNextPage,
    addResourceFetchNextPage,
    addResourceIsFetchingNextPage,
    handleAddResourceFromTypes,
    resourcesLoading,
    resourcesError,
    items,
    total,
    selectedIds,
    toggleSelect,
    quantities,
    updateQuantity,
    ensureItemInSummary,
    removeItemFromSummary,
    unitPrices,
    updateUnitPrice,
    currentStatus,
    canRequestResource,
    summaryItems,
    handleSpendResources,
    handleRequestResourcesClick,
    loading,
    allSelected,
    toggleSelectAll,
    quantityExceededId,
    clearQuantityExceeded,
    historyItems,
    handleOpenReturnModal,
    prePaymentsOpen,
    setPrePaymentsOpen,
    prePaymentsLoading,
    prePaymentsError,
    prePayments,
    prePaymentsSum,
    prePaymentsRest,
    refetchPrePayments,
    historyOpen,
    setHistoryOpen,
    historyTab,
    setHistoryTab,
    historyItemsList,
    historyLoading,
    historyError,
    refetchHistory,
    filesOpen,
    setFilesOpen,
    files,
    images,
    imageUploading,
    handleFileSelect,
    handleRemoveFile,
    handleFileDownload,
    setImagePreviewUrl,
    setImageModalOpen,
    reportData,
    setReportOpen,
    buildingSectionId,
    buildings,
    buildingSection,
    categoryName,
    unit,
    amount,
    setAmount,
    unitPrice,
    setUnitPrice,
    workOrderDetail,
    brigadirOpen,
    setBrigadirOpen,
    brigadirSearch,
    setBrigadirSearch,
    filteredBrigadirs,
    brigadirsHasMore,
    brigadirsLoadingMore,
    loadMoreBrigadirs,
    bossId,
    setBossId,
    selectedBrigadir,
    setIsDetailsDirty,
    showCreateBrigadir,
    setShowCreateBrigadir,
    newBrigadirData,
    setNewBrigadirData,
    creatingBrigadir,
    handleCreateBrigadir,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    comment,
    setComment,
    tag,
    onTagChange,
    onTagSearchChange,
    tagOptions,
    floors,
    setFloors,
    floorCount,
  } = props;

  return (
    <div className="flex-1 overflow-y-auto flex flex-col gap-4">
      <div className="space-y-4">
        {/* Асосий маълумотлар — collapsible (MoveToProgressModal га мос) */}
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
            <div className="p-4 bg-white ">
              <DetailsSidebar
                fetching={fetching}
                buildingId={buildingId}
                buildingSectionId={buildingSectionId}
                buildings={buildings}
                buildingSection={buildingSection}
                categoryName={categoryName}
                unit={unit}
                amount={amount}
                unitPrice={unitPrice}
                workOrderDetail={workOrderDetail}
                work={work}
                brigadirOpen={brigadirOpen}
                onBrigadirOpenChange={setBrigadirOpen}
                brigadirSearch={brigadirSearch}
                onBrigadirSearchChange={setBrigadirSearch}
                filteredBrigadirs={filteredBrigadirs}
                brigadirsHasMore={brigadirsHasMore}
                brigadirsLoadingMore={brigadirsLoadingMore}
                onLoadMoreBrigadirs={loadMoreBrigadirs}
                bossId={bossId}
                onBossIdChange={setBossId}
                selectedBrigadir={selectedBrigadir ?? null}
                onDetailsDirty={() => setIsDetailsDirty(true)}
                showCreateBrigadir={showCreateBrigadir}
                onShowCreateBrigadirChange={setShowCreateBrigadir}
                newBrigadirData={newBrigadirData}
                onNewBrigadirDataChange={setNewBrigadirData}
                creatingBrigadir={creatingBrigadir}
                onCreateBrigadir={handleCreateBrigadir}
                startDate={startDate}
                endDate={endDate}
                comment={comment}
                onStartDateChange={setStartDate}
                onEndDateChange={setEndDate}
                onCommentChange={setComment}
                tag={tag}
                onTagChange={onTagChange}
                onTagSearchChange={onTagSearchChange}
                tagOptions={tagOptions}
                floors={floors}
                onFloorsChange={setFloors}
                floorCount={floorCount}
                onAmountChange={(v) => {
                  setIsDetailsDirty(true);
                  setAmount(v);
                }}
                onUnitPriceChange={(v) => {
                  setIsDetailsDirty(true);
                  setUnitPrice(v);
                }}
                hideTitle
              />
            </div>
          )}
        </div>

        <div className="space-y-4">
          <ResourcesSection
            open={resourcesOpen}
            onOpenChange={setResourcesOpen}
            onRefetch={refetchResources}
            tab={tab}
            onTabChange={setTab}
            canShowAddResource={canShowAddResource}
            addResourcePopoverOpen={addResourcePopoverOpen}
            onAddResourcePopoverOpenChange={handleAddResourcePopoverOpenChange}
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
            onNewResourceFormChange={(v) =>
              setNewResourceForm((prev: any) => ({ ...prev, ...v }))
            }
            onAddNewResource={handleAddNewResource}
            newResourceCreating={newResourceCreating}
            newResourceIdsForPlan={newResourceIdsForPlan}
            addResourceHasNextPage={addResourceHasNextPage}
            addResourceFetchNextPage={addResourceFetchNextPage}
            addResourceIsFetchingNextPage={addResourceIsFetchingNextPage}
            onAddResourceFromTypes={handleAddResourceFromTypes}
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
            currentStatus={currentStatus}
            isForeman={isForeman}
            isWarehouseman={isWarehouseman}
            canRequestResource={canRequestResource}
            summaryItems={summaryItems}
            onSpendResources={handleSpendResources}
            onRequestResourcesClick={handleRequestResourcesClick}
            submitLoading={loading}
            quantityExceededId={quantityExceededId ?? undefined}
            onClearQuantityExceeded={clearQuantityExceeded}
            allSelected={allSelected}
            toggleSelectAll={toggleSelectAll}
            historyItems={historyItems}
            onOpenReturnModal={handleOpenReturnModal}
          />

          {!isWarehouseman && (
            <PrePaymentsSection
              open={prePaymentsOpen}
              onOpenChange={setPrePaymentsOpen}
              loading={prePaymentsLoading}
              error={prePaymentsError}
              payments={prePayments}
              sum={prePaymentsSum}
              rest={prePaymentsRest}
              onRefetch={refetchPrePayments}
            />
          )}

          <HistorySection
            open={historyOpen}
            onOpenChange={setHistoryOpen}
            tab={historyTab}
            onTabChange={setHistoryTab}
            items={historyItemsList}
            loading={historyLoading}
            error={historyError}
            onRefetch={refetchHistory}
            isWarehouseman={isWarehouseman}
            isForeman={isForeman}
          />

          <FilesSection
            open={filesOpen}
            onOpenChange={setFilesOpen}
            files={files}
            images={images}
            uploading={imageUploading}
            onFileSelect={handleFileSelect}
            onRemoveFile={handleRemoveFile}
            onDownload={handleFileDownload}
            onPreview={(url) => {
              setImagePreviewUrl(url);
              setImageModalOpen(true);
            }}
            reportData={reportData}
            onReportClick={() => setReportOpen(true)}
          />
        </div>
      </div>
    </div>
  );
});
