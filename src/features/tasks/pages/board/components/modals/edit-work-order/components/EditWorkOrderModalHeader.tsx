import { memo, useMemo } from "react";
import { Button } from "@/components/ui/button";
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
  unit: string;
  work: BoardWorkItem;
  workOrderDetail: WorkOrderDetail | null;
  currentStatus: "IN_PROGRESS" | "FINISHED" | "ARCHIVED" | null;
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
  onMoneyRequestOpen: () => void;
}

export const EditWorkOrderModalHeader = memo(function EditWorkOrderModalHeader({
  categoryName,
  workCode,
  workTypeName,
  unit,
  work,
  // workOrderDetail,
  currentStatus,
  statusChanging,
  isForeman,
  permissions,
  onStatusChange,
  // onMoneyRequestOpen,
}: EditWorkOrderModalHeaderProps) {
  const status = currentStatus || work.status;
  const { user } = useAuthStore();
  const isPTO = useMemo(
    () => (user?.roles ?? []).some((r) => String(r).toUpperCase() === "PTO"),
    [user?.roles],
  );
  return (
    <div className="flex items-center gap-4 flex-wrap">
      <div className="flex items-center gap-2">
        {categoryName && (
          <span className="text-blue-500 border border-blue-500 rounded-md px-2 py-1 text-sm font-medium shrink-0">
            {categoryName}
          </span>
        )}
        {workCode && (
          <span className="text-gray-500 font-medium">{workCode}</span>
        )}
        {workTypeName && (
          <span
            className="text-gray-900 font-semibold truncate"
            title={workTypeName}
          >
            {workTypeName.length > 50
              ? `${workTypeName.slice(0, 50)}...`
              : workTypeName}
          </span>
        )}
        {unit && <span className="text-gray-500">({unit})</span>}
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {isForeman
          ? status === "IN_PROGRESS" && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onStatusChange("COMPLETED")}
                disabled={statusChanging}
                className="h-8 px-3 text-sm font-medium rounded-md border bg-blue-100 text-blue-700 hover:bg-yellow-100 hover:text-yellow-700 hover:border-yellow-200 border-blue-200"
              >
                {statusChanging ? "..." : "Кутилмоқда га ўтказиш"}
              </Button>
            )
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
        {/* {permissions?.isRequestMoney &&
          workOrderDetail &&
          workOrderDetail.remainAmount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={onMoneyRequestOpen}
              className="bg-[#635bff] text-white hover:bg-[#5548e6] hover:text-white border-[#635bff] h-8 px-3 text-sm font-medium rounded-md flex items-center gap-2"
            >
              <Wallet className="w-4 h-4" />
              Пул бериш
            </Button>
          )} */}
      </div>
    </div>
  );
});
