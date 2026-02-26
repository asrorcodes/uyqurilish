import { ReturnResourceDialog } from "../../ReturnResourceDialog";
import { ResourceRequestDialog } from "@/features/resources/components/ResourceRequestDialog";
import { ImagePreviewDialog } from "@/features/resources/components/ImagePreviewDialog";
import type { BoardWorkItem } from "../types";
import type { UseWarehousemanBoardModalReturn } from "../hooks/useWarehousemanBoardModal";

export interface WarehousemanBoardDialogsProps {
  work: BoardWorkItem | null;
  state: UseWarehousemanBoardModalReturn;
}

export const WarehousemanBoardDialogs = ({
  work,
  state,
}: WarehousemanBoardDialogsProps) => {
  const {
    canRequestResource,
    buildingId,
    buildings,
    // return
    returnModalOpen,
    setReturnModalOpen,
    selectedReturnItem,
    returnAmount,
    setReturnAmount,
    handleReturnResource,
    returning,
    // request
    requestOpen,
    handleRequestDialogClose,
    buildingOptionsForRequest,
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
    // image
    imageModalOpen,
    setImageModalOpen,
    imagePreviewUrl,
  } = state;

  return (
    <>
      <ReturnResourceDialog
        open={returnModalOpen}
        onOpenChange={setReturnModalOpen}
        selectedItem={selectedReturnItem}
        returnAmount={returnAmount}
        onReturnAmountChange={setReturnAmount}
        onConfirm={handleReturnResource}
        returning={returning}
      />

      {canRequestResource && (
        <ResourceRequestDialog
          open={requestOpen}
          onOpenChange={handleRequestDialogClose}
          title="Ресурс сўраш"
          description="Ҳар бир ресурс учун сўралган миқдорни киритинг."
          itemLabel="Ресурс"
          requestSource={state.requestSource}
          onSourceChange={state.setRequestSource}
          buildingOptions={buildingOptionsForRequest}
          hideSourceSelect
          sourceLabel={
            buildings.find(
              (b: { id: number; name: string }) => b.id === buildingId,
            )?.name ??
            work?.buildingName ??
            ""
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

      <ImagePreviewDialog
        open={imageModalOpen}
        onOpenChange={setImageModalOpen}
        imageUrl={imagePreviewUrl}
        alt="Material"
      />
    </>
  );
};

