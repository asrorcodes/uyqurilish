/**
 * WAREHOUSEMAN role uchun board modal.
 * Logic: hooks/useWarehousemanBoardModal. UI: components/WarehousemanBoardContent + Dialogs.
 * UI layout aligned with EditWorkOrderModal: header (category badge, workCode, workTypeName, unit, action), loading, content, footer.
 */
import { memo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { BoardLoadingState } from "../../ui";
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
  // Default: "Ресурслар" bo'limi ochiq, "Асосий маълумотлар" yopiq bo'lishi uchun
  const [detailsOpen, setDetailsOpen] = useState(false);

  if (!work) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          aria-describedby={undefined}
          className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col"
        >
          <DialogHeader>
            <DialogTitle className="text-xl truncate">
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex items-center gap-2">
                  {state.categoryName && (
                    <span className="text-blue-500 border border-blue-500 rounded-md px-2 py-1 text-sm font-medium shrink-0">
                      {state.categoryName}
                    </span>
                  )}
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
                <div className="flex items-center gap-2 flex-shrink-0">
                  {state.status === "PENDING" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => state.handleStatusChange("COMPLETED")}
                      disabled={state.statusChanging}
                      className="h-8 px-3 text-sm font-medium rounded-md border bg-green-100 text-green-700 hover:bg-green-200 hover:border-green-200 border-green-200"
                    >
                      {state.statusChanging ? "..." : "Якунлаш"}
                    </Button>
                  )}
                </div>
              </div>
            </DialogTitle>
          </DialogHeader>

          {state.fetching ? (
            <div className="flex-1 flex min-h-[280px] w-full items-center justify-center">
              <BoardLoadingState
                title="Маълумот юкланмоқда..."
                subtitle="Илтимос, кутинг."
              />
            </div>
          ) : (
            <>
              <WarehousemanBoardContent
                work={work}
                state={state}
                detailsOpen={detailsOpen}
                setDetailsOpen={setDetailsOpen}
              />
              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button variant="outline" onClick={() => onOpenChange(false)}>
                  Ёпиш
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
      <WarehousemanBoardDialogs work={work} state={state} />
    </>
  );
});
