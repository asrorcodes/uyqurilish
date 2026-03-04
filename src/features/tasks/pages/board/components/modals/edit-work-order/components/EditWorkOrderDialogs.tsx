/**
 * EditWorkOrderModal — barcha tashqi dialoglar: MoneyRequest, ImagePreview, Report, Return, ResourceRequest.
 */
import { memo } from "react";
import { MoneyRequestDialog } from "../../../../../works/components/MoneyRequestDialog";
import { ImagePreviewDialog } from "@/features/resources/components/ImagePreviewDialog";
import { WorkReportDialog } from "../../../../../works/components/WorkReportDialog";
import { ReturnResourceDialog } from "../../ReturnResourceDialog";
import { ResourceRequestDialog } from "@/features/resources/components/ResourceRequestDialog";
import type { WorkOrderResourceHistoryItem } from "../api";

export interface EditWorkOrderDialogsProps {
  moneyRequestOpen: boolean;
  setMoneyRequestOpen: (v: boolean) => void;
  workItemForMoneyRequest: any;
  handleMoneyRequestSubmit: (amount: number, comment: string) => Promise<void>;
  imageModalOpen: boolean;
  setImageModalOpen: (v: boolean) => void;
  imagePreviewUrl: string;
  reportOpen: boolean;
  setReportOpen: (v: boolean) => void;
  reportWorkOrderId: number | null;
  reportData: any;
  reportLoading: boolean;
  bossName: string;
  returnModalOpen: boolean;
  setReturnModalOpen: (v: boolean) => void;
  selectedReturnItem: WorkOrderResourceHistoryItem | null;
  setSelectedReturnItem: (v: WorkOrderResourceHistoryItem | null) => void;
  returnAmount: number;
  setReturnAmount: (v: number) => void;
  handleReturnResource: () => Promise<void>;
  returning: boolean;
  showResourceRequest: boolean;
  requestOpen: boolean;
  handleRequestDialogClose: (open: boolean) => void;
  requestSource: string;
  setRequestSource: (v: string) => void;
  buildingOptionsForRequest: { id: number; name: string; value: string }[];
  buildingId: number | null;
  buildings: { id: number; name: string }[];
  workBuildingName?: string;
  requestItems: any[];
  requestQty: Record<number, number>;
  setRequestQty: (v: Record<number, number> | ((prev: Record<number, number>) => Record<number, number>)) => void;
  requestItemsLoading: boolean;
  requestError: string | null;
  requestNote: string;
  setRequestNote: (v: string) => void;
  requestDate: string;
  setRequestDate: (v: string) => void;
  handleRequestSubmit: () => Promise<void>;
  requestSubmitLoading: boolean;
}

export const EditWorkOrderDialogs = memo(function EditWorkOrderDialogs({
  moneyRequestOpen,
  setMoneyRequestOpen,
  workItemForMoneyRequest,
  handleMoneyRequestSubmit,
  imageModalOpen,
  setImageModalOpen,
  imagePreviewUrl,
  reportOpen,
  setReportOpen,
  reportWorkOrderId,
  reportData,
  reportLoading,
  bossName,
  returnModalOpen,
  setReturnModalOpen,
  selectedReturnItem,
  setSelectedReturnItem,
  returnAmount,
  setReturnAmount,
  handleReturnResource,
  returning,
  showResourceRequest,
  requestOpen,
  handleRequestDialogClose,
  requestSource,
  setRequestSource,
  buildingOptionsForRequest,
  buildingId,
  buildings,
  workBuildingName,
  requestItems,
  requestQty,
  setRequestQty,
  requestItemsLoading,
  requestError,
  requestNote,
  setRequestNote,
  requestDate,
  setRequestDate,
  handleRequestSubmit,
  requestSubmitLoading,
}: EditWorkOrderDialogsProps) {
  return (
    <>
      <MoneyRequestDialog
        open={moneyRequestOpen}
        onOpenChange={setMoneyRequestOpen}
        work={workItemForMoneyRequest}
        onSubmit={handleMoneyRequestSubmit}
      />
      <ImagePreviewDialog
        open={imageModalOpen}
        onOpenChange={setImageModalOpen}
        imageUrl={imagePreviewUrl}
        alt="Material"
      />
      <WorkReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        workOrderId={reportWorkOrderId}
        reportData={reportData}
        reportLoading={reportLoading}
        bossName={bossName}
      />

      <ReturnResourceDialog
        open={returnModalOpen}
        onOpenChange={(open) => {
          setReturnModalOpen(open);
          if (!open) {
            setSelectedReturnItem(null);
            setReturnAmount(0);
          }
        }}
        selectedItem={selectedReturnItem}
        returnAmount={returnAmount}
        onReturnAmountChange={setReturnAmount}
        onConfirm={handleReturnResource}
        returning={returning}
      />

      {showResourceRequest && (
        <ResourceRequestDialog
          open={requestOpen}
          onOpenChange={handleRequestDialogClose}
          title="Ресурс сўраш"
          description="Ҳар бир ресурс учун сўралган миқдорни киритинг."
          itemLabel="Ресурс"
          requestSource={requestSource}
          onSourceChange={setRequestSource}
          buildingOptions={buildingOptionsForRequest}
          hideSourceSelect={true}
          sourceLabel={
            buildings.find((b) => b.id === buildingId)?.name ?? workBuildingName ?? ""
          }
          requestItems={requestItems}
          requestQty={requestQty}
          onQtyChange={(key, value) => {
            setRequestQty((prev) => ({ ...prev, [key]: value }));
          }}
          requestLoading={requestItemsLoading}
          requestError={requestError}
          requestNote={requestNote}
          onNoteChange={setRequestNote}
          requestDate={requestDate}
          onDateChange={setRequestDate}
          onSubmit={handleRequestSubmit}
          submitLoading={requestSubmitLoading}
          selectedCount={requestItems.length}
        />
      )}
    </>
  );
});
