import { memo } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FormattedNumberInput } from "@/components/common/inputs/FormattedNumberInput";
import { cn } from "@/lib/utils";
import { BrigadirSelectField } from "@/components/common/BrigadirSelectField";
import { formatNumber, formatNumberWithDecimals, formatDate } from "../utils/editWorkOrderModalUtils";
import type { WorkOrderDetail } from "../api/boardApi";
import type { BoardWorkItem } from "../types";
import type { ChiefCreateRequest } from "@/features/chiefs/types";

export interface BuildingOption {
  id: number;
  name: string;
}

export interface SectionOption {
  id: number;
  name: string;
}

export interface BrigadirOption {
  id: number;
  fullName?: string;
  name?: string;
  jobTitle?: string;
  phoneNumber?: string;
}

export interface DetailsSidebarProps {
  fetching: boolean;
  buildingId: number | null;
  buildingSectionId: number | null;
  onBuildingIdChange: (id: number) => void;
  onBuildingSectionIdChange: (id: number) => void;
  buildings: BuildingOption[];
  buildingSection: SectionOption[];
  categoryName: string;
  unit: string;
  amount: number;
  unitPrice: number;
  workOrderDetail: WorkOrderDetail | null;
  work: BoardWorkItem;
  brigadirOpen: boolean;
  onBrigadirOpenChange: (open: boolean) => void;
  brigadirSearch: string;
  onBrigadirSearchChange: (v: string) => void;
  filteredBrigadirs: BrigadirOption[];
  bossId: number | null;
  onBossIdChange: (id: number) => void;
  selectedBrigadir: BrigadirOption | null;
  onDetailsDirty: () => void;
  showCreateBrigadir: boolean;
  onShowCreateBrigadirChange: (show: boolean) => void;
  newBrigadirData: ChiefCreateRequest;
  onNewBrigadirDataChange: (data: ChiefCreateRequest) => void;
  creatingBrigadir: boolean;
  onCreateBrigadir: () => void;
  startDate: string;
  endDate: string;
  comment: string;
  onStartDateChange: (v: string) => void;
  onEndDateChange: (v: string) => void;
  onCommentChange: (v: string) => void;
  className?: string;
}

export const DetailsSidebar = memo(function DetailsSidebar({
  fetching,
  buildingId,
  buildingSectionId,
  onBuildingIdChange,
  onBuildingSectionIdChange,
  buildings,
  buildingSection,
  categoryName,
  unit,
  amount,
  unitPrice,
  workOrderDetail,
  work,
  brigadirOpen,
  onBrigadirOpenChange,
  brigadirSearch,
  onBrigadirSearchChange,
  filteredBrigadirs,
  bossId,
  onBossIdChange,
  selectedBrigadir,
  onDetailsDirty,
  showCreateBrigadir,
  onShowCreateBrigadirChange,
  newBrigadirData,
  onNewBrigadirDataChange,
  creatingBrigadir,
  onCreateBrigadir,
  startDate,
  endDate,
  comment,
  onStartDateChange,
  onEndDateChange,
  onCommentChange,
  className,
}: DetailsSidebarProps) {
  const progress =
    workOrderDetail?.completedPercent ?? work.progress ?? 0;
  const completedAmount =
    workOrderDetail?.completedAmount ?? work.completedAmount ?? 0;
  const planAmount =
    workOrderDetail?.planAmount ??
    work.totalAmount ??
    amount ??
    work.amount ??
    0;

  return (
    <div className={cn("w-80 border-l pl-4", className)}>
      <h3 className="font-semibold text-gray-900 mb-4">
        Детали
        {fetching && (
          <span className="ml-2 text-xs text-gray-500">(юкланмоқда...)</span>
        )}
      </h3>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-600 mb-1">
              Объект номи <span className="text-red-500">*</span>
            </label>
            <Select
              value={buildingId?.toString() || ""}
              onValueChange={(value) => onBuildingIdChange(Number(value))}
              disabled
            >
              <SelectTrigger className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed border-gray-200 opacity-100">
                <SelectValue placeholder="Танланг" />
              </SelectTrigger>
              <SelectContent>
                {buildings.map((building) => (
                  <SelectItem key={building.id} value={String(building.id)}>
                    {building.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">
              Объект бўлими <span className="text-red-500">*</span>
            </label>
            <Select
              value={buildingSectionId?.toString() || ""}
              onValueChange={(value) => onBuildingSectionIdChange(Number(value))}
              disabled
            >
              <SelectTrigger className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed border-gray-200 opacity-100">
                <SelectValue placeholder="Танланг" />
              </SelectTrigger>
              <SelectContent>
                {buildingSection.map((section) => (
                  <SelectItem key={section.id} value={String(section.id)}>
                    {section.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-600 mb-1">
              Иш категорияси <span className="text-red-500">*</span>
            </label>
            <Input
              value={categoryName}
              readOnly
              disabled
              placeholder="Иш категорияси"
              className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed border-gray-200 opacity-100"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">
              Иш бирлиги <span className="text-red-500">*</span>
            </label>
            <Input
              value={unit}
              readOnly
              disabled
              placeholder="Иш бирлиги"
              className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed border-gray-200 opacity-100"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-600 mb-1">
              Иш миқдори <span className="text-red-500">*</span>
            </label>
            <FormattedNumberInput
              value={amount}
              onChange={() => {}}
              placeholder="0"
              className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
              allowDecimals={true}
              disabled={true}
            />
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">
              Бирлик нархи <span className="text-red-500">*</span>
            </label>
            <FormattedNumberInput
              value={unitPrice}
              onChange={() => {}}
              placeholder="0"
              className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
              allowDecimals={true}
              disabled={true}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-gray-600 mb-1">
            Умумий сумма
          </label>
          <Input
            value={`${formatNumberWithDecimals((amount || 0) * (unitPrice || 0))} UZS`}
            readOnly
            className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed font-semibold"
          />
        </div>

        <div className="space-y-3 border-2 border-gray-200 rounded-md p-2">
          <div>
            <label className="block text-sm font-bold text-gray-600 mb-2">
              Бажарилиш
            </label>
            <div className="mb-3">
              <div
                className={cn(
                  "h-2 bg-gray-100 rounded-full overflow-hidden border-2 transition-all",
                  progress >= 100 && "border-green-500",
                  progress >= 20 && progress < 100 && "border-yellow-500",
                  progress < 20 && "border-red-500",
                )}
              >
                <div
                  className={cn(
                    "h-full transition-all",
                    progress >= 100 && "bg-green-500",
                    progress >= 20 && progress < 100 && "bg-yellow-500",
                    progress < 20 && "bg-red-500",
                  )}
                  style={{
                    width: `${Math.min(100, Math.max(0, progress))}%`,
                  }}
                />
              </div>
            </div>
            <div className="mt-2 pt-2 border-t border-gray-100">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Бажарилган фоиз:</span>
                  <span className="font-semibold text-gray-900">
                    {formatNumber(progress)}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Бажарилган миқдор:</span>
                  <span className="font-semibold text-gray-900">
                    {formatNumber(completedAmount)} {unit || work.unit || ""}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Режа бўйича миқдор:</span>
                  <span className="font-semibold text-gray-900">
                    {formatNumber(planAmount)} {unit || work.unit || ""}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <BrigadirSelectField
          open={brigadirOpen}
          onOpenChange={onBrigadirOpenChange}
          search={brigadirSearch}
          onSearchChange={onBrigadirSearchChange}
          filteredBrigadirs={filteredBrigadirs}
          bossId={bossId}
          onBossIdChange={onBossIdChange}
          selectedBrigadir={selectedBrigadir}
          showCreateBrigadir={showCreateBrigadir}
          onShowCreateBrigadirChange={onShowCreateBrigadirChange}
          newBrigadirData={newBrigadirData}
          onNewBrigadirDataChange={onNewBrigadirDataChange}
          creatingBrigadir={creatingBrigadir}
          onCreateBrigadir={onCreateBrigadir}
          buildingId={buildingId}
          onAfterSelect={onDetailsDirty}
        />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-600 mb-1">
              Бошланиш сана <span className="text-red-500">*</span>
            </label>
            <Input
              type="date"
              value={startDate ? formatDate(startDate) : ""}
              onChange={(e) => {
                onStartDateChange(e.target.value);
                onDetailsDirty();
              }}
              className="h-9 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">
              Тугаш сана <span className="text-red-500">*</span>
            </label>
            <Input
              type="date"
              value={endDate ? formatDate(endDate) : ""}
              onChange={(e) => {
                onEndDateChange(e.target.value);
                onDetailsDirty();
              }}
              className="h-9 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-gray-600 mb-1">Изоҳ</label>
          <Textarea
            value={comment}
            onChange={(e) => {
              onCommentChange(e.target.value);
              onDetailsDirty();
            }}
            placeholder="1-2 қаторли маълумот..."
            className="min-h-[80px] text-sm"
          />
        </div>
      </div>
    </div>
  );
});
