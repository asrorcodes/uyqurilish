import { memo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Search, ChevronsUpDown, Check, Plus, X } from "lucide-react";
import { FormattedNumberInput } from "@/components/common/inputs/FormattedNumberInput";
import { PhoneNumberInput } from "@/components/common/inputs/PhoneNumberInput";
import { cn } from "@/lib/utils";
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
    <div className="w-80 border-l pl-4">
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

        <div className="space-y-3">
          <div>
            <label className="block text-xs text-gray-600 mb-2">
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
                  style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                />
              </div>
            </div>
            <div className="space-y-2 text-xs">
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

        <div>
          <label className="block text-xs text-gray-600 mb-1">
            Биргадир <span className="text-red-500">*</span>
          </label>
          <Popover open={brigadirOpen} onOpenChange={onBrigadirOpenChange}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={brigadirOpen}
                className="w-full justify-between h-9 text-sm"
              >
                {selectedBrigadir ? (
                  <span className="truncate">
                    {selectedBrigadir.fullName || selectedBrigadir.name}
                  </span>
                ) : (
                  <span className="text-gray-500">Танланг</span>
                )}
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              className="w-[400px] p-0 flex flex-col"
              style={{ maxHeight: "400px" }}
              align="start"
            >
              <div className="flex flex-col" style={{ height: "400px" }}>
                <div className="px-3 py-2 border-b flex-shrink-0">
                  <h3 className="font-semibold text-gray-900 mb-2">
                    Биргадирни танланг
                  </h3>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Қидириш..."
                      value={brigadirSearch}
                      onChange={(e) => onBrigadirSearchChange(e.target.value)}
                      className="pl-9 h-9"
                    />
                  </div>
                </div>
                <div className="overflow-y-auto flex-1 min-h-0">
                  {!showCreateBrigadir ? (
                    <>
                      {filteredBrigadirs.length > 0 ? (
                        filteredBrigadirs.map((chief) => {
                          const name = chief.fullName || chief.name || "";
                          const jobTitle = chief.jobTitle || "";
                          const phone = chief.phoneNumber || "";
                          const firstLetter = name.charAt(0).toUpperCase();
                          const isSelected = bossId === chief.id;
                          return (
                            <button
                              key={chief.id}
                              type="button"
                              onClick={() => {
                                onBossIdChange(chief.id);
                                onBrigadirOpenChange(false);
                                onBrigadirSearchChange("");
                                onDetailsDirty();
                              }}
                              className={cn(
                                "w-full flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-gray-100 transition-colors text-left",
                                isSelected && "bg-blue-50",
                              )}
                            >
                              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold">
                                {firstLetter}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-gray-900 truncate">
                                    {name}
                                  </span>
                                  {jobTitle && (
                                    <span className="text-gray-500 text-sm whitespace-nowrap">
                                      ({jobTitle})
                                    </span>
                                  )}
                                </div>
                                {phone && (
                                  <div className="text-gray-500 text-sm mt-0.5">
                                    {phone}
                                  </div>
                                )}
                              </div>
                              {isSelected && (
                                <Check className="h-4 w-4 text-blue-600 flex-shrink-0" />
                              )}
                            </button>
                          );
                        })
                      ) : (
                        <div className="p-4 text-center space-y-3">
                          <div className="text-sm text-gray-500">
                            Натижа топилмади
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onShowCreateBrigadirChange(true)}
                            className="w-full"
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Янги биргадир қўшиш
                          </Button>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="p-4 space-y-3">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold text-sm text-gray-900">
                          Янги биргадир қўшиш
                        </h4>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            onShowCreateBrigadirChange(false);
                            onNewBrigadirDataChange({
                              fullName: "",
                              phoneNumber: "",
                              password: "default123@",
                              buildingIds: buildingId ? [buildingId] : [],
                              salary: null,
                              moneyTypeId: 1,
                              jobTitle: "",
                              roles: [],
                              comment: null,
                            });
                          }}
                          className="h-6 w-6 p-0"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="space-y-2">
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">
                            Ф.И.Ш <span className="text-red-500">*</span>
                          </label>
                          <Input
                            value={newBrigadirData.fullName}
                            onChange={(e) =>
                              onNewBrigadirDataChange({
                                ...newBrigadirData,
                                fullName: e.target.value,
                              })
                            }
                            placeholder="Тўлиқ исм"
                            className="h-8 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">
                            Телефон рақами <span className="text-red-500">*</span>
                          </label>
                          <PhoneNumberInput
                            value={newBrigadirData.phoneNumber}
                            onChange={(val) =>
                              onNewBrigadirDataChange({
                                ...newBrigadirData,
                                phoneNumber: val,
                              })
                            }
                            placeholder="+998 (XX) XXX-XX-XX"
                            className="h-8 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">
                            Касби <span className="text-red-500">*</span>
                          </label>
                          <Input
                            value={newBrigadirData.jobTitle}
                            onChange={(e) =>
                              onNewBrigadirDataChange({
                                ...newBrigadirData,
                                jobTitle: e.target.value,
                              })
                            }
                            placeholder="Касби"
                            className="h-8 text-sm"
                          />
                        </div>
                      </div>
                      <Button
                        size="sm"
                        onClick={onCreateBrigadir}
                        disabled={creatingBrigadir}
                        className="w-full bg-[#635bff] hover:bg-[#5548e6] text-white"
                      >
                        {creatingBrigadir ? "Сакланилмоқда..." : "Қўшиш"}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </PopoverContent>
          </Popover>
        </div>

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
