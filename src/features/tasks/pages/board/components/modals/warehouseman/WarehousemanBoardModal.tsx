/**
 * WAREHOUSEMAN role uchun board modal.
 * Logic: hooks/useWarehousemanBoardModal. UI: components/WarehousemanBoardContent + Dialogs.
 */
import { memo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { BoardWorkItem } from "./types";
import { useWarehousemanBoardModal } from "./hooks";
import {
  WarehousemanBoardContent,
  WarehousemanBoardDialogs,
} from "./components";

export interface WarehousemanBoardModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  work: BoardWorkItem | null;
  onSuccess?: () => void;
}

export const WarehousemanBoardModal = memo(function WarehousemanBoardModal({
  open,
  onOpenChange,
  work,
  onSuccess,
}: WarehousemanBoardModalProps) {
  const state = useWarehousemanBoardModal({ open, work, onSuccess });

  if (!work) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent aria-describedby={undefined} className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-xl flex items-center justify-start gap-4">
              <div className="flex items-center gap-2">
                {state.workCode && (
                  <span className="text-gray-500 font-medium">
                    {state.workCode}
                  </span>
                )}
                {state.workTypeName && (
                  <span
                    className="text-gray-900 font-semibold truncate"
                    title={state.workTypeName}
                  >
                    {state.workTypeName.length > 50
                      ? `${state.workTypeName.slice(0, 50)}...`
                      : state.workTypeName}
                  </span>
                )}
                {state.unit && (
                  <span className="text-gray-500">({state.unit})</span>
                )}
              </div>
              {state.status === "PENDING" && (
                <button
                  type="button"
                  onClick={() => state.handleStatusChange("COMPLETED")}
                  disabled={state.statusChanging}
                  className="h-8 px-3 text-sm font-medium rounded-md border bg-green-100 text-green-700 hover:bg-green-200 border-green-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {state.statusChanging ? "..." : "Якунлаш"}
                </button>
              )}
            </DialogTitle>
          </DialogHeader>

          <WarehousemanBoardContent work={work} state={state} />
        </DialogContent>
      </Dialog>
      <WarehousemanBoardDialogs work={work} state={state} />
    </>
  );
});
