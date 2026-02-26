/**
 * MoveToProgressModal — CREATED → IN_PROGRESS (ишни жараёнга олиш).
 * Мантик useMoveToProgress* hookларда; UI — MoveToProgressResourcesSection, Details Sidebar, MoveToProgressModalFooter.
 */
import { useState, memo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  Search,
  X,
  Check,
  ChevronsUpDown,
  Plus,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { FormattedNumberInput } from "@/components/common/inputs/FormattedNumberInput";
import { PhoneNumberInput } from "@/components/common/inputs/PhoneNumberInput";
import type { BoardWorkItem, MoveToProgressRequest } from "./types";
import {
  useMoveToProgressPermissions,
  useMoveToProgressForm,
  useMoveToProgressResources,
  useMoveToProgressBrigadir,
  useMoveToProgressSubmit,
} from "./hooks";
import {
  MoveToProgressResourcesSection,
  MoveToProgressModalFooter,
} from "./components";
import {
  formatNumber,
  formatNumberWithDecimals,
  getDisplayName,
  formatDate,
} from "../../../utils/editWorkOrderModalUtils";

interface MoveToProgressModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  work: BoardWorkItem | null;
  onConfirm: (data: MoveToProgressRequest) => Promise<void>;
  permissions?: {
    isRequestMoney: boolean;
    isCreate: boolean;
    isUpdateStatus: boolean;
    isUpdateChildStatus: boolean;
    isUpdate: boolean;
    isDelete: boolean;
  } | null;
}

export const MoveToProgressModal = memo(function MoveToProgressModal({
  open,
  onOpenChange,
  work,
  onConfirm,
  permissions,
}: MoveToProgressModalProps) {
  const [resourcesOpen, setResourcesOpen] = useState(true);

  const form = useMoveToProgressForm({ work, open });
  const { effectivePermissions } = useMoveToProgressPermissions({
    permissions: permissions ?? null,
    open,
  });
  const resources = useMoveToProgressResources({
    open,
    work,
    amount: form.amount,
  });
  const brigadir = useMoveToProgressBrigadir({
    work,
    open,
    buildingId: form.buildingId,
    bossId: form.bossId,
    setBossId: form.setBossId,
  });
  const submit = useMoveToProgressSubmit({
    work,
    onConfirm,
    onOpenChange,
    effectivePermissions,
    form: form.formForSubmit,
    summaryConsumeItems: resources.summaryConsumeItems,
    quantities: resources.quantities,
    unitPrices: resources.unitPrices,
    refetchResources: resources.refetchResources,
  });

  const {
    buildings,
    buildingSection,
    buildingId,
    setBuildingId,
    buildingSectionId,
    setBuildingSectionId,
    categoryName,
    setCategoryName,
    workTypeName,
    setWorkTypeName,
    workCode,
    setWorkCode,
    unit,
    setUnit,
    amount,
    setAmount,
    unitPrice,
    setUnitPrice,
    moneyTypeId,
    bossId,
    setBossId,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    comment,
    setComment,
    createdWorkOrderId,
  } = form;

  const {
    tab,
    setTab,
    resourcesLoading,
    resourcesError,
    items,
    total,
    selectedIds,
    unitPrices,
    updateUnitPrice,
    summaryConsumeItems,
  } = resources;

  const {
    filteredBrigadirs,
    selectedBrigadir,
    brigadirOpen,
    setBrigadirOpen,
    brigadirSearch,
    setBrigadirSearch,
    showCreateBrigadir,
    setShowCreateBrigadir,
    creatingBrigadir,
    newBrigadirData,
    setNewBrigadirData,
    handleCreateBrigadir,
  } = brigadir;

  const { handleSubmit, handleConsumeResources, loading, consumeLoading } =
    submit;

  if (!work) return null;

  const plannedAmount = work.amount || 0;
  const completedAmount = work.completedAmount || 0;

  const currentProgressPercent = (() => {
    if (!plannedAmount || !completedAmount) return 0;
    const raw = (completedAmount / plannedAmount) * 100;
    return Math.max(0, Math.min(100, raw));
  })();

  const estimationPercent = (() => {
    if (!plannedAmount || !amount) return 0;
    const totalAmount = completedAmount + amount;
    const raw = (totalAmount / plannedAmount) * 100;
    return Math.max(0, raw);
  })();

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent aria-describedby={undefined} className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-xl truncate">
              {work.workType} ({work.unit})
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto flex gap-4 pr-5">
            <div className="flex-1 space-y-4">
              <MoveToProgressResourcesSection
                resourcesOpen={resourcesOpen}
                setResourcesOpen={setResourcesOpen}
                tab={tab}
                setTab={setTab}
                resourcesLoading={resourcesLoading}
                resourcesError={resourcesError}
                items={items}
                total={total}
                selectedIds={selectedIds}
                unitPrices={unitPrices}
                updateUnitPrice={updateUnitPrice}
                formatNumber={formatNumber}
                getDisplayName={getDisplayName}
              />
            </div>

            {/* Details Sidebar */}
            <div className="w-80 border-l pl-4">
              <h3 className="font-semibold text-gray-900 mb-4">Детали</h3>

              <div className="space-y-4">
                {/* Row 1: Объект номи, Объект бўлими */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Объект номи <span className="text-red-500">*</span>
                    </label>
                    <Select
                      value={buildingId?.toString() || ""}
                      onValueChange={(value) => {
                        setBuildingId(Number(value));
                        setBuildingSectionId(null);
                      }}
                      disabled
                    >
                      <SelectTrigger className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed">
                        <SelectValue placeholder="Танланг" />
                      </SelectTrigger>
                      <SelectContent>
                        {buildings.map((building) => (
                          <SelectItem
                            key={building.id}
                            value={String(building.id)}
                          >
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
                      onValueChange={(value) =>
                        setBuildingSectionId(Number(value))
                      }
                      disabled
                    >
                      <SelectTrigger className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed">
                        <SelectValue placeholder="Танланг" />
                      </SelectTrigger>
                      <SelectContent>
                        {buildingSection.map((section) => (
                          <SelectItem
                            key={section.id}
                            value={String(section.id)}
                          >
                            {section.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Row 2: Иш категорияси, Иш бирлиги */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Иш категорияси <span className="text-red-500">*</span>
                    </label>
                    <Input
                      value={categoryName}
                      onChange={(e) => setCategoryName(e.target.value)}
                      placeholder="Иш категорияси"
                      className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                      readOnly
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Иш номи <span className="text-red-500">*</span>
                    </label>
                    <Input
                      value={workTypeName}
                      onChange={(e) => setWorkTypeName(e.target.value)}
                      placeholder="Иш номи"
                      className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                      readOnly
                    />
                  </div>
                </div>

                {/* Row 3: Иш бирлиги, Иш коди */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Иш бирлиги <span className="text-red-500">*</span>
                    </label>
                    <Input
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      placeholder="Иш бирлиги"
                      className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                      readOnly
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Иш коди <span className="text-red-500">*</span>
                    </label>
                    <Input
                      value={workCode}
                      onChange={(e) => setWorkCode(e.target.value)}
                      placeholder="Иш коди"
                      className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                      readOnly
                    />
                  </div>
                </div>

                {/* Row 4: Иш миқдори, Бирлик нархи */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Иш миқдори <span className="text-red-500">*</span>
                    </label>
                    <FormattedNumberInput
                      value={amount}
                      onChange={(value) => {
                        setAmount(value);
                      }}
                      placeholder="0"
                      className="h-9 text-sm"
                      allowDecimals={true}
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Бирлик нархи <span className="text-red-500">*</span>
                    </label>
                    <FormattedNumberInput
                      value={unitPrice}
                      onChange={(value) => setUnitPrice(value)}
                      placeholder="0"
                      className="h-9 text-sm"
                      allowDecimals={true}
                    />
                  </div>
                </div>

                {/* Row 5: Умумий сумма */}
                <div>
                  <label className="block text-xs text-gray-600 mb-1">
                    Умумий сумма
                  </label>
                  <Input
                    value={`${formatNumberWithDecimals(
                      (amount || 0) * (unitPrice || 0),
                    )} UZS`}
                    readOnly
                    className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed font-semibold"
                  />
                </div>

                {/* Row 6: Progress bar va ma'lumotлар */}
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-2">
                      Бажарилиш
                    </label>
                    <div className="mb-3">
                      <div
                        className={`relative h-2 bg-gray-100 rounded-full overflow-hidden border-2 transition-all ${
                          estimationPercent > 100
                            ? "border-red-500"
                            : currentProgressPercent >= 100
                              ? "border-green-500"
                              : estimationPercent > 20 ||
                                  currentProgressPercent >= 20
                                ? "border-yellow-500"
                                : "border-red-500"
                        }`}
                      >
                        {estimationPercent > 0 && (
                          <div
                            className={`absolute inset-y-0 left-0 transition-all ${
                              estimationPercent > 100
                                ? "bg-red-500"
                                : "bg-cyan-400/50"
                            }`}
                            style={{
                              width: `${Math.min(100, estimationPercent)}%`,
                            }}
                          />
                        )}
                        <div
                          className={`relative h-full transition-all ${
                            currentProgressPercent >= 100
                              ? "bg-green-500"
                              : currentProgressPercent >= 20
                                ? "bg-yellow-500"
                                : "bg-red-500"
                          }`}
                          style={{ width: `${currentProgressPercent}%` }}
                        />
                      </div>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">Бажарилган фоиз:</span>
                        <span className="font-semibold text-gray-900">
                          {formatNumber(currentProgressPercent)}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">Эҳтимолий фоиз:</span>
                        <span className="font-semibold text-indigo-600">
                          {estimationPercent.toLocaleString("uz-UZ", {
                            minimumFractionDigits: 1,
                            maximumFractionDigits: 1,
                          })}
                          %
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">
                          Бажарилган миқдор:
                        </span>
                        <span className="font-semibold text-gray-900">
                          {formatNumber(work.completedAmount || 0)}{" "}
                          {work.unit || ""}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">
                          Режа бўйича миқдор:
                        </span>
                        <span className="font-semibold text-gray-900">
                          {formatNumber(work.amount || 0)} {work.unit || ""}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Row 7: Биргадир */}
                <div>
                  <label className="block text-xs text-gray-600 mb-1">
                    Биргадир <span className="text-red-500">*</span>
                  </label>
                  <Popover open={brigadirOpen} onOpenChange={setBrigadirOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={brigadirOpen}
                        className="w-full justify-between h-9 text-sm"
                      >
                        {selectedBrigadir ? (
                          <span className="truncate">
                            {(selectedBrigadir as any).fullName ||
                              (selectedBrigadir as any).name}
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
                      <div
                        className="flex flex-col"
                        style={{ height: "400px" }}
                      >
                        <div className="px-3 py-2 border-b flex-shrink-0">
                          <h3 className="font-semibold text-gray-900 mb-2">
                            Биргадирни танланг
                          </h3>
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input
                              placeholder="Қидириш..."
                              value={brigadirSearch}
                              onChange={(e) =>
                                setBrigadirSearch(e.target.value)
                              }
                              className="pl-9 h-9"
                            />
                          </div>
                        </div>
                        <div className="overflow-y-auto flex-1 min-h-0">
                          {!showCreateBrigadir ? (
                            <>
                              {filteredBrigadirs.length > 0 ? (
                                filteredBrigadirs.map((chief: any) => {
                                  const name =
                                    chief.fullName || chief.name || "";
                                  const jobTitle = chief.jobTitle || "";
                                  const phone = chief.phoneNumber || "";
                                  const firstLetter = name
                                    .charAt(0)
                                    .toUpperCase();
                                  const isSelected = bossId === chief.id;

                                  return (
                                    <button
                                      key={chief.id}
                                      type="button"
                                      onClick={() => {
                                        setBossId(chief.id);
                                        setBrigadirOpen(false);
                                        setBrigadirSearch("");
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
                                    onClick={() => setShowCreateBrigadir(true)}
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
                                    setShowCreateBrigadir(false);
                                    setNewBrigadirData({
                                      fullName: "",
                                      phoneNumber: "",
                                      password: "default123@",
                                      buildingIds: buildingId
                                        ? [buildingId]
                                        : [],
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
                                    Ф.И.Ш{" "}
                                    <span className="text-red-500">*</span>
                                  </label>
                                  <Input
                                    value={newBrigadirData.fullName}
                                    onChange={(e) =>
                                      setNewBrigadirData({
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
                                    Телефон рақами{" "}
                                    <span className="text-red-500">*</span>
                                  </label>
                                  <PhoneNumberInput
                                    value={newBrigadirData.phoneNumber}
                                    onChange={(val) =>
                                      setNewBrigadirData({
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
                                    Касби{" "}
                                    <span className="text-red-500">*</span>
                                  </label>
                                  <Input
                                    value={newBrigadirData.jobTitle}
                                    onChange={(e) =>
                                      setNewBrigadirData({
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
                                onClick={handleCreateBrigadir}
                                disabled={creatingBrigadir}
                                className="w-full bg-[#635bff] hover:bg-[#5548e6] text-white"
                              >
                                {creatingBrigadir
                                  ? "Сакланилмоқда..."
                                  : "Қўшиш"}
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Row 8: Саналар */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Бошланиш сана <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="date"
                      value={startDate ? formatDate(startDate) : ""}
                      onChange={(e) => setStartDate(e.target.value)}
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
                      onChange={(e) => setEndDate(e.target.value)}
                      min={new Date().toISOString().split("T")[0]}
                      className="h-9 text-sm"
                    />
                  </div>
                </div>

                {/* Row 9: Изоҳ */}
                <div>
                  <label className="block text-xs text-gray-600 mb-1">
                    Изоҳ
                  </label>
                  <Textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="1-2 қаторли маълумот..."
                    className="min-h-[80px] text-sm"
                  />
                </div>
              </div>
            </div>
          </div>

          <MoveToProgressModalFooter
            onClose={() => onOpenChange(false)}
            onSubmit={handleSubmit}
            onConsumeResources={
              createdWorkOrderId != null && summaryConsumeItems.length > 0
                ? handleConsumeResources
                : undefined
            }
            loading={loading}
            consumeLoading={consumeLoading}
            showConsumeButton={
              createdWorkOrderId != null && summaryConsumeItems.length > 0
            }
            submitDisabled={
              loading ||
              consumeLoading ||
              !effectivePermissions?.isCreate ||
              !effectivePermissions?.isUpdateStatus ||
              !buildingId ||
              !buildingSectionId ||
              !categoryName ||
              !workTypeName ||
              !workCode ||
              !unit ||
              !amount ||
              !unitPrice ||
              !moneyTypeId ||
              !bossId ||
              !startDate ||
              !endDate
            }
          />
        </DialogContent>
      </Dialog>
    </>
  );
});
