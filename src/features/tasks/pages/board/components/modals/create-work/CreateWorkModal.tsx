/**
 * CreateWorkModal — янги иш яратиш.
 * Мантик useCreateWorkForm да; UI — BoardLoadingState/BoardErrorState (ui), CreateWorkDetailsSidebar, CreateWorkModalFooter.
 * Ресурслар бўлими ҳали инлайн (кейин CreateWorkResourcesSection га ажратилиши мумкин).
 */
import { memo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Package, Wrench, Search, ChevronDown, ChevronUp, X } from "lucide-react";
import { FormattedNumberInput } from "@/components/common/inputs/FormattedNumberInput";
import { BoardLoadingState, BoardErrorState } from "../../ui";
import { useCreateWorkForm } from "./hooks";
import { CreateWorkDetailsSidebar } from "./components/CreateWorkDetailsSidebar";
import { CreateWorkModalFooter } from "./components/CreateWorkModalFooter";
import type { WorkOrderResourceItemForRequest } from "./hooks/useWorkOrderResourcePoolingForRequest";
import { formatNumberWithDecimals, getDisplayName } from "../../../utils/editWorkOrderModalUtils";

interface CreateWorkModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export const CreateWorkModal = memo(function CreateWorkModal({
  open,
  onOpenChange,
  onSuccess,
}: CreateWorkModalProps) {
  const form = useCreateWorkForm({ open, onOpenChange, onSuccess });
  const {
    loading,
    resourcesOpen,
    setResourcesOpen,
    buildingId,
    selectedResources,
    resourcePool,
  } = form;

  const {
    resourcesTab,
    setResourcesTab,
    resourcesSearch,
    setResourcesSearch,
    resourcesPage,
    setResourcesPage,
    resourcesSize,
    setResourcesSize,
    resourcesLoading,
    resourcesError,
    resourcesItems,
    resourcesTotal,
    resourcesSelectedIds,
    resourcesQuantities,
    resourcesUnitPrices,
    toggleResourceSelect,
    updateResourceQuantity,
    updateResourceUnitPrice,
  } = resourcePool;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col"
      >
        <DialogHeader>
          <DialogTitle className="text-xl">Янги иш яратиш</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex-1 flex min-h-[200px]">
            <BoardLoadingState title="Юкланмоқда..." subtitle="" />
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto flex gap-4">
            <div className="flex-1 space-y-4">
              {/* Resources Section (inline; can be extracted to CreateWorkResourcesSection later) */}
              <div className="border rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => setResourcesOpen(!resourcesOpen)}
                  disabled={!buildingId}
                  className={`w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors ${
                    !buildingId ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Package size={18} className="text-gray-600" />
                    <span className="font-medium text-gray-900">Ресурслар</span>
                    {selectedResources.length > 0 && (
                      <span className="text-sm text-gray-600 bg-gray-200 px-2 py-0.5 rounded-full">
                        {selectedResources.length} та
                      </span>
                    )}
                  </div>
                  {resourcesOpen ? (
                    <ChevronUp size={20} className="text-gray-500" />
                  ) : (
                    <ChevronDown size={20} className="text-gray-500" />
                  )}
                </button>

                {resourcesOpen && buildingId && (
                  <div className="p-4 border-t">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="flex gap-2 bg-gray-100 rounded-full p-1">
                        <button
                          type="button"
                          className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                            resourcesTab === "MATERIAL"
                              ? "bg-white shadow border"
                              : "text-gray-600"
                          }`}
                          onClick={() => setResourcesTab("MATERIAL")}
                        >
                          <Package size={16} /> Материал
                        </button>
                        <button
                          type="button"
                          className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                            resourcesTab === "INSTRUMENT"
                              ? "bg-white shadow border"
                              : "text-gray-600"
                          }`}
                          onClick={() => setResourcesTab("INSTRUMENT")}
                        >
                          <Wrench size={16} /> Инструмент
                        </button>
                      </div>
                      <div className="relative flex-1">
                        <Search
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                          size={16}
                        />
                        <Input
                          value={resourcesSearch}
                          onChange={(e) => setResourcesSearch(e.target.value)}
                          type="search"
                          placeholder="Ресурсларни қидиринг..."
                          className="pl-9 h-10"
                        />
                      </div>
                    </div>

                    <div className="border rounded-xl overflow-hidden">
                      <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-b">
                        <div className="text-sm text-gray-600">
                          Жами: {resourcesTotal}
                        </div>
                      </div>
                      <div className="max-h-[380px] overflow-auto divide-y">
                        {resourcesLoading && (
                          <div className="min-h-[120px] flex">
                            <BoardLoadingState
                              title="Юкланмоқда..."
                              subtitle=""
                            />
                          </div>
                        )}
                        {resourcesError && !resourcesLoading && (
                          <div className="min-h-[120px] flex">
                            <BoardErrorState message={resourcesError} />
                          </div>
                        )}
                        {!resourcesLoading &&
                          !resourcesError &&
                          resourcesItems.length === 0 && (
                            <div className="p-10 text-center text-gray-500">
                              Маълумот топилмади
                            </div>
                          )}
                        {!resourcesLoading &&
                          !resourcesError &&
                          resourcesItems.map(
                            (
                              item: WorkOrderResourceItemForRequest,
                              index: number,
                            ) => {
                              const checked = resourcesSelectedIds.includes(
                                item.resourceTypeId,
                              );
                              const qty =
                                resourcesQuantities[item.resourceTypeId] ?? 0;
                              return (
                                <div
                                  key={`${item.resourceTypeId}-${item.code}-${index}`}
                                  className={`px-4 py-3 rounded-md transition ${
                                    checked
                                      ? "bg-blue-50/40"
                                      : "hover:bg-gray-50"
                                  }`}
                                >
                                  <div className="flex items-center gap-3">
                                    {item.url ? (
                                      <img
                                        src={item.url}
                                        alt={item.name || item.materialType}
                                        className="w-12 h-12 rounded-md object-cover border"
                                        onError={(e) => {
                                          (e.target as HTMLImageElement).style.display = "none";
                                        }}
                                      />
                                    ) : (
                                      <div className="w-12 h-12 rounded-md bg-gray-100 border flex items-center justify-center text-xs text-gray-400">
                                        {(item.name || item.materialType || "—")
                                          .toString()
                                          .charAt(0) || "—"}
                                      </div>
                                    )}
                                    <div className="flex-1">
                                      <div className="flex items-center gap-2">
                                        <div className="font-semibold truncate">
                                          {item.name || item.materialType || "-"}
                                        </div>
                                        <span className="text-xs bg-gray-100 border rounded px-2 py-0.5">
                                          {item.unit || "-"}
                                        </span>
                                        <span className="text-xs text-gray-500">
                                          {item.code}
                                        </span>
                                      </div>
                                      <div className="flex flex-wrap items-center gap-3 text-sm mt-1">
                                        {resourcesTab !== "TECHNIQUE" && (
                                          <span className="text-blue-600 font-medium">
                                            Омборда:{" "}
                                            {Number(item?.amount).toLocaleString(
                                              "en-US",
                                              {
                                                minimumFractionDigits: 0,
                                                maximumFractionDigits: 3,
                                              },
                                            ) || 0}
                                          </span>
                                        )}
                                        {resourcesTab === "TECHNIQUE" && (
                                          <span className="text-blue-600 font-medium">
                                            Бирлик нарх:{" "}
                                            {Number(item?.price).toLocaleString(
                                              "en-US",
                                              {
                                                minimumFractionDigits: 0,
                                                maximumFractionDigits: 3,
                                              },
                                            ) || 0}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    <div className="flex items-end gap-3">
                                      <div className="w-[80px]">
                                        <div className="text-xs text-gray-500 mb-1">
                                          Миқдор
                                        </div>
                                        <FormattedNumberInput
                                          value={qty}
                                          onChange={(value) => {
                                            updateResourceQuantity(
                                              item.resourceTypeId,
                                              value,
                                            );
                                            if (value > 0 && !checked) {
                                              toggleResourceSelect(
                                                item.resourceTypeId,
                                                item,
                                              );
                                            } else if (value === 0 && checked) {
                                              toggleResourceSelect(
                                                item.resourceTypeId,
                                                item,
                                              );
                                            }
                                          }}
                                          className="h-9 text-right border border-gray-400"
                                          allowDecimals={true}
                                          emptyWhenZero={true}
                                        />
                                      </div>
                                      <div className="w-[100px]">
                                        <div className="text-xs text-gray-500 mb-1">
                                          Бирлик нарх
                                        </div>
                                        <FormattedNumberInput
                                          value={
                                            resourcesUnitPrices[
                                              item.resourceTypeId
                                            ] ??
                                            (resourcesTab === "TECHNIQUE"
                                              ? item.price ?? 0
                                              : 0)
                                          }
                                          onChange={(value) =>
                                            updateResourceUnitPrice(
                                              item.resourceTypeId,
                                              value,
                                            )
                                          }
                                          className="h-9 text-right border border-gray-400"
                                          allowDecimals={true}
                                          emptyWhenZero={true}
                                          placeholder="0"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            },
                          )}
                      </div>
                      <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-t">
                        <div className="flex items-center gap-3">
                          <span className="text-sm text-gray-600">
                            {resourcesPage * resourcesSize + 1}-
                            {Math.min(
                              (resourcesPage + 1) * resourcesSize,
                              resourcesTotal,
                            )}{" "}
                            / {resourcesTotal}
                          </span>
                          <select
                            value={resourcesSize}
                            onChange={(e) => {
                              setResourcesSize(Number(e.target.value));
                              setResourcesPage(0);
                            }}
                            className="h-8 px-2 border rounded text-sm"
                          >
                            <option value={10}>10</option>
                            <option value={20}>20</option>
                            <option value={50}>50</option>
                            <option value={100}>100</option>
                          </select>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setResourcesPage((p) => Math.max(0, p - 1))
                            }
                            disabled={resourcesPage === 0}
                          >
                            «
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setResourcesPage((p) =>
                                (p + 1) * resourcesSize < resourcesTotal
                                  ? p + 1
                                  : p,
                              )
                            }
                            disabled={
                              (resourcesPage + 1) * resourcesSize >=
                              resourcesTotal
                            }
                          >
                            »
                          </Button>
                        </div>
                      </div>
                    </div>

                    {selectedResources.length > 0 && (
                      <div className="border rounded-xl bg-gray-50 p-4 mt-4">
                        <div className="text-sm font-semibold mb-3 text-gray-700">
                          Танланган ресурслар:
                        </div>
                        <div className="space-y-2 max-h-[120px] overflow-y-auto">
                          {selectedResources.map((r) => {
                            const totalPrice = r.amount * (r.unitPrice || 0);
                            return (
                              <div
                                key={r.resourceTypeId}
                                className="flex items-center justify-between text-sm bg-white px-3 py-2 rounded border group"
                              >
                                <div className="flex items-center gap-2 flex-1">
                                  <span className="font-medium">
                                    {getDisplayName(r.name || "-", 30)}
                                  </span>
                                  <span className="text-gray-500">
                                    {r.amount.toLocaleString("en-US", {
                                      minimumFractionDigits: 0,
                                      maximumFractionDigits: 3,
                                    })}{" "}
                                    {r.unit || "дона"}
                                  </span>
                                  {(r.unitPrice ?? 0) > 0 && (
                                    <>
                                      <span className="text-gray-400">×</span>
                                      <span className="text-gray-500">
                                        {formatNumberWithDecimals(
                                          r.unitPrice ?? 0,
                                        )}
                                      </span>
                                    </>
                                  )}
                                </div>
                                <div className="flex items-center gap-3">
                                  {(r.unitPrice ?? 0) > 0 && (
                                    <span className="font-semibold text-blue-600">
                                      ={" "}
                                      {formatNumberWithDecimals(totalPrice)}{" "}
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const it = resourcesItems.find(
                                        (i) =>
                                          i.resourceTypeId === r.resourceTypeId,
                                      );
                                      if (it) {
                                        toggleResourceSelect(
                                          it.resourceTypeId,
                                          it,
                                        );
                                      }
                                    }}
                                    className="opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-700"
                                    title="Ўчириш"
                                  >
                                    <X size={16} />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {resourcesOpen && !buildingId && (
                  <div className="p-10 text-center text-gray-500 border-t">
                    Объектни танланг
                  </div>
                )}
              </div>
            </div>

            <CreateWorkDetailsSidebar form={form} />
          </div>
        )}

        {!loading && (
          <CreateWorkModalFooter
            onClose={() => onOpenChange(false)}
            onSubmit={form.handleSubmit}
            isFormValid={form.isFormValid}
            submitting={form.submitting}
          />
        )}
      </DialogContent>
    </Dialog>
  );
});
