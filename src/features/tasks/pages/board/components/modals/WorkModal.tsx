/**
 * Иш доскаси учун якка модал "shell".
 * mode ва work га қараб битта иш модали (MoveToProgress / Warehouseman / Edit / ViewCreated) кўрсатади.
 * TasksBoardPage фақат activeWork ва activeWorkMode ни ўзгартиради; бошқарув шу жойда.
 */
import { memo, useCallback } from "react";
import { MoveToProgressModal } from "./created-in-progress";
import { WarehousemanBoardModal } from "./warehouseman";
import { EditWorkOrderModal } from "./edit-work-order";
import { ViewCreatedWorkModal } from "./view-created-work";
import type { BoardWorkItem } from "../../types";
import type { MoveToProgressRequest } from "../../types";

export type WorkModalMode =
  | "moveToProgress"
  | "warehouseman"
  | "edit"
  | "editComplete"
  | "viewCreated"
  | null;

export interface WorkModalPermissions {
  isRequestMoney: boolean;
  isCreate: boolean;
  isUpdateStatus: boolean;
  isUpdateChildStatus: boolean;
  isUpdate: boolean;
  isDelete: boolean;
}

export interface WorkModalProps {
  work: BoardWorkItem | null;
  mode: WorkModalMode;
  onClose: () => void;
  permissions: WorkModalPermissions | null;
  isForeman: boolean;
  isWarehouseman: boolean;
  onMoveToProgressConfirm: (data: MoveToProgressRequest) => Promise<void>;
  onEditSuccess: () => void;
}

export const WorkModal = memo(function WorkModal({
  work,
  mode,
  onClose,
  permissions,
  isForeman,
  isWarehouseman,
  onMoveToProgressConfirm,
  onEditSuccess,
}: WorkModalProps) {
  if (!work || !mode) return null;

  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!open) onClose();
    },
    [onClose],
  );

  if (mode === "moveToProgress") {
    return (
      <MoveToProgressModal
        open={true}
        onOpenChange={handleOpenChange}
        work={work}
        onConfirm={onMoveToProgressConfirm}
        permissions={permissions}
      />
    );
  }

  if (mode === "warehouseman") {
    return (
      <WarehousemanBoardModal
        open={true}
        onOpenChange={handleOpenChange}
        work={work}
        onSuccess={onEditSuccess}
      />
    );
  }

  if (mode === "edit" && !isWarehouseman) {
    return (
      <EditWorkOrderModal
        open={true}
        onOpenChange={handleOpenChange}
        work={work}
        onSuccess={onEditSuccess}
        permissions={permissions}
        isForeman={isForeman}
        isWarehouseman={false}
        skipAutoReport={false}
      />
    );
  }

  if (mode === "editComplete" && !isWarehouseman) {
    return (
      <EditWorkOrderModal
        open={true}
        onOpenChange={handleOpenChange}
        work={work}
        onSuccess={onEditSuccess}
        permissions={permissions}
        isForeman={isForeman}
        isWarehouseman={false}
        skipAutoReport={true}
      />
    );
  }

  if (mode === "viewCreated") {
    return (
      <ViewCreatedWorkModal
        open={true}
        onOpenChange={handleOpenChange}
        work={work}
      />
    );
  }

  return null;
});
