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
              {(() => {
                const buildingName =
                  state.workOrderDetail?.buildingName ||
                  work.buildingName ||
                  "";
                const sectionName =
                  state.workOrderDetail?.buildingSection ||
                  work.buildingSectionName ||
                  "";
                return (
                  <div className="flex items-center gap-3 flex-wrap">
                    {state.categoryName && (
                      <span className="text-blue-500 border border-blue-500 rounded-md px-2 py-1 text-sm font-medium shrink-0">
                        {state.categoryName}
                      </span>
                    )}
                    {state.unit && (
                      <span className="text-gray-500 text-sm">
                        ({state.unit})
                      </span>
                    )}
                    {(buildingName || sectionName) && (
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-gray-100 border border-gray-200 px-3 py-1.5 text-base font-semibold text-gray-800 shrink-0">
                        {buildingName && (
                          <span
                            className="truncate max-w-[260px]"
                            title={buildingName}
                          >
                            {buildingName}
                          </span>
                        )}
                        {buildingName && sectionName && (
                          <span className="text-gray-400">/</span>
                        )}
                        {sectionName && (
                          <span
                            className="truncate max-w-[220px]"
                            title={sectionName}
                          >
                            {sectionName}
                          </span>
                        )}
                      </span>
                    )}
                  </div>
                );
              })()}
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
                {state.status === "PENDING" && (
                  <Button
                    variant="outline"
                    onClick={() => state.handleStatusChange("COMPLETED")}
                    disabled={state.statusChanging}
                    className="bg-[#635bff] hover:bg-[#5548d9] text-white hover:text-white"
                  >
                    {state.statusChanging ? "..." : "Якунлаш"}
                  </Button>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
      <WarehousemanBoardDialogs work={work} state={state} />
    </>
  );
});
