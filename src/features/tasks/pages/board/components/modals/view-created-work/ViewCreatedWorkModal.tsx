/**
 * Яратилган ишни кўриш модали.
 * Logic: hooks/useViewCreatedWorkModal. UI: components/ViewCreatedWorkContent + Dialogs.
 */
import { memo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { BoardWorkItem } from "./types";
import { useViewCreatedWorkModal } from "./hooks/useViewCreatedWorkModal";
import { ViewCreatedWorkContent, ViewCreatedWorkDialogs } from "./components";

interface ViewCreatedWorkModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  work: BoardWorkItem | null;
}

export const ViewCreatedWorkModal = memo(function ViewCreatedWorkModal({
  open,
  onOpenChange,
  work,
}: ViewCreatedWorkModalProps) {
  const state = useViewCreatedWorkModal({ open, work });

  if (!work) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          aria-describedby={undefined}
          className="max-w-6xl max-h-[90vh] p-0 overflow-hidden flex flex-col"
        >
          <DialogHeader>
            <DialogTitle className="text-xl truncate p-2">
              <div className="flex items-center gap-4 flex-wrap">
                {state.workDetail?.workCategory && (
                  <span className="text-blue-500 border border-blue-500 rounded-md px-2 py-1 text-sm font-medium shrink-0">
                    {state.workDetail.workCategory}
                  </span>
                )}

                {state.workDetail?.unit && (
                  <span className="text-gray-500">
                    ({state.workDetail.unit})
                  </span>
                )}
                {(() => {
                  const buildingName =
                    state.workDetail?.buildingName || work.buildingName;
                  const sectionName =
                    state.workDetail?.buildingSectionName ||
                    work.buildingSectionName;
                  if (!buildingName && !sectionName) return null;
                  return (
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-gray-100 border border-gray-200 px-3 py-1.5 text-base font-semibold text-gray-800 shrink-0">
                      {buildingName && (
                        <span className="truncate max-w-[260px]" title={buildingName}>
                          {buildingName}
                        </span>
                      )}
                      {buildingName && sectionName && (
                        <span className="text-gray-400">/</span>
                      )}
                      {sectionName && (
                        <span className="truncate max-w-[220px]" title={sectionName}>
                          {sectionName}
                        </span>
                      )}
                    </span>
                  );
                })()}
                {state.workDetail?.status && (
                  <span className="px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-700 shrink-0">
                    Яратилди
                  </span>
                )}
              </div>
            </DialogTitle>
          </DialogHeader>

          {work && (
            <ViewCreatedWorkContent
              work={work}
              state={state}
              onClose={() => onOpenChange(false)}
            />
          )}
        </DialogContent>
      </Dialog>

      <ViewCreatedWorkDialogs work={work} state={state} />
    </>
  );
});
