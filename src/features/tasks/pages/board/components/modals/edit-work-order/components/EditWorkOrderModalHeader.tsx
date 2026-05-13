import { memo, useMemo } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
// import { Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import type { WorkOrderDetail } from "../api";
import type { BoardWorkItem } from "../types";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

export interface EditWorkOrderModalHeaderProps {
  categoryName?: string;
  workCode: string;
  workTypeName: string;
  /** Unit header'da ko'rsatilmaydi; eski chaqiruvlar bilan moslik uchun optional. */
  unit?: string;
  work: BoardWorkItem;
  workOrderDetail: WorkOrderDetail | null;
  currentStatus: "IN_PROGRESS" | "FINISHED" | "ARCHIVED" | "COMPLETED" | null;
  statusChanging: boolean;
  isForeman: boolean;
  permissions:
    | {
        isRequestMoney: boolean;
        isUpdateChildStatus: boolean;
      }
    | null
    | undefined;
  onStatusChange: (value: "IN_PROGRESS" | "COMPLETED" | "ARCHIVED") => void;
}

export const EditWorkOrderModalHeader = memo(function EditWorkOrderModalHeader({
  categoryName,
  workCode: _workCode,
  workTypeName: _workTypeName,
  work,
  workOrderDetail,
  currentStatus,
  statusChanging,
  isForeman,
  permissions,
  onStatusChange,
}: EditWorkOrderModalHeaderProps) {
  const status = currentStatus || work.status;
  const buildingName =
    workOrderDetail?.buildingName || work.buildingName || "";
  const sectionName =
    workOrderDetail?.buildingSection || work.buildingSectionName || "";
  const { user } = useAuthStore();
  const isPTO = useMemo(
    () => (user?.roles ?? []).some((r) => String(r).toUpperCase() === "PTO"),
    [user?.roles],
  );
  return (
    <div className="flex items-center gap-4 flex-wrap">
      <div className="flex items-center gap-2 flex-wrap">
        {categoryName && (
          <span className="text-blue-500 border border-blue-500 rounded-md px-2 py-1 text-sm font-medium shrink-0">
            {categoryName}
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
      <div className="flex items-center gap-2 flex-shrink-0">
        {isForeman
          ? null
          : permissions?.isUpdateChildStatus &&
            status &&
            status !== "ARCHIVED" &&
            !isPTO && (
              <Select
                value={
                  status === "FINISHED" ? "COMPLETED" : (status as string) || ""
                }
                onValueChange={(value) => {
                  if (
                    value === "IN_PROGRESS" ||
                    value === "COMPLETED" ||
                    value === "ARCHIVED"
                  ) {
                    onStatusChange(value);
                  }
                }}
                disabled={statusChanging}
              >
                <SelectTrigger
                  className={cn(
                    "h-8 px-3 text-sm font-medium rounded-md border",
                    status === "IN_PROGRESS" &&
                      "bg-blue-100 text-blue-700 hover:bg-blue-200 border-blue-200",
                    status === "FINISHED" &&
                      "bg-green-100 text-green-700 hover:bg-green-200 border-green-200",
                  )}
                >
                  <SelectValue>
                    {status === "IN_PROGRESS" && "Жараёнда"}
                    {status === "FINISHED" && "Якунланди"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="IN_PROGRESS">Жараёнда</SelectItem>
                  <SelectItem value="COMPLETED">Якунланди</SelectItem>
                  <SelectItem value="ARCHIVED">Архив</SelectItem>
                </SelectContent>
              </Select>
            )}
      </div>
    </div>
  );
});
