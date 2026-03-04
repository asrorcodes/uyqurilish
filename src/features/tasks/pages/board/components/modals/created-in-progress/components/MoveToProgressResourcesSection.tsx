/**
 * MoveToProgressModal — Ресурслар бўлими (жадвал, таблар, loader/error ui дан).
 */
import { memo } from "react";
import { Package, Wrench, ChevronDown, ChevronUp } from "lucide-react";
import { FormattedNumberInput } from "@/components/common/inputs/FormattedNumberInput";
import { BoardLoadingState, BoardErrorState } from "../../../ui";

export interface MoveToProgressResourceItem {
  resourceTypeId: number;
  code: string;
  materialType: string;
  unit: string;
  amount: number;
  planAmount?: number | null;
  usedAmount?: number | null;
  estimateAmount?: number | null;
  url?: string | null;
  price?: number | null;
}

export interface MoveToProgressResourcesSectionProps {
  resourcesOpen: boolean;
  setResourcesOpen: (v: boolean) => void;
  tab: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE";
  setTab: (t: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE") => void;
  resourcesLoading: boolean;
  resourcesError: string | null;
  items: MoveToProgressResourceItem[];
  total: number;
  selectedIds: number[];
  unitPrices: Record<number, number>;
  updateUnitPrice: (id: number, value: number) => void;
  formatNumber: (value: number | null | undefined) => string;
  getDisplayName: (name: string, max?: number) => string;
}

export const MoveToProgressResourcesSection = memo(
  function MoveToProgressResourcesSection({
    resourcesOpen,
    setResourcesOpen,
    tab,
    setTab,
    resourcesLoading,
    resourcesError,
    items,
    total,
    selectedIds,
    unitPrices,
    updateUnitPrice,
    formatNumber,
    getDisplayName,
  }: MoveToProgressResourcesSectionProps) {
    return (
      <div className="border rounded-lg overflow-hidden">
        <button
          type="button"
          onClick={() => setResourcesOpen(!resourcesOpen)}
          className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
        >
          <div className="flex items-center gap-2">
            <Package size={18} className="text-gray-600" />
            <span className="font-medium text-gray-900">Ресурслар</span>
          </div>
          {resourcesOpen ? (
            <ChevronUp size={20} className="text-gray-500" />
          ) : (
            <ChevronDown size={20} className="text-gray-500" />
          )}
        </button>

        {resourcesOpen && (
          <div className="p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex gap-2 bg-gray-100 rounded-full p-1">
                <button
                  type="button"
                  className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                    tab === "MATERIAL" ? "bg-white shadow border" : "text-gray-600"
                  }`}
                  onClick={() => setTab("MATERIAL")}
                >
                  <Package size={16} /> Материал
                </button>
                <button
                  type="button"
                  className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                    tab === "INSTRUMENT" ? "bg-white shadow border" : "text-gray-600"
                  }`}
                  onClick={() => setTab("INSTRUMENT")}
                >
                  <Wrench size={16} /> Инструмент
                </button>
              </div>
            </div>

            <div className="border rounded-xl overflow-hidden">
              <div className="flex items-center justify-end px-4 py-2 bg-gray-50 border-b">
                <div className="text-sm text-gray-600">Жами: {total}</div>
              </div>

              <div className="max-h-[380px] overflow-auto">
                <table className="w-full border-collapse text-sm">
                  <thead className="sticky top-0 bg-gray-100 border-b z-10">
                    <tr>
                      <th className="text-left py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                        Номи
                      </th>
                      <th className="text-left py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                        Код
                      </th>
                      <th className="text-left py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                        Бирлик
                      </th>
                      {tab !== "TECHNIQUE" && (
                        <>
                          <th className="text-right py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                            Омборда
                          </th>
                          <th className="text-right py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                            Режада
                          </th>
                          <th className="text-right py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                            Ишлатилган
                          </th>
                          <th className="text-right py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                            Қолган
                          </th>
                        </>
                      )}
                      {tab === "TECHNIQUE" && (
                        <th className="text-right py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap min-w-[90px]">
                          Бирлик нарх
                        </th>
                      )}
                      <th className="text-right py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap min-w-[90px]">
                        Миқдор
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {resourcesLoading && (
                      <tr>
                        <td colSpan={12} className="p-0">
                          <div className="min-h-[140px] flex w-full justify-center">
                            <BoardLoadingState title="Юкланмоқда..." subtitle="" />
                          </div>
                        </td>
                      </tr>
                    )}
                    {!resourcesLoading && resourcesError && (
                      <tr>
                        <td colSpan={12} className="p-0">
                          <div className="min-h-[140px] flex">
                            <BoardErrorState message={resourcesError} />
                          </div>
                        </td>
                      </tr>
                    )}
                    {!resourcesLoading &&
                      !resourcesError &&
                      items.length === 0 && (
                        <tr>
                          <td
                            colSpan={12}
                            className="px-4 py-8 text-center text-gray-500 text-sm"
                          >
                            Маълумот топилмади
                          </td>
                        </tr>
                      )}
                    {!resourcesLoading &&
                      !resourcesError &&
                      items.length > 0 &&
                      items.map((item) => {
                        const checked = selectedIds.includes(item.resourceTypeId);
                        const isDisabled =
                          tab === "TECHNIQUE" ? false : item.amount === 0;
                        const remaining =
                          (Number(item?.planAmount) ?? 0) -
                          (Number(item?.usedAmount) ?? 0);
                        const name =
                          getDisplayName(item.materialType) || "—";
                        const displayName =
                          name.length > 20 ? `${name.slice(0, 20)}…` : name;

                        return (
                          <tr
                            key={`${item.resourceTypeId}-${item.code}`}
                            className={`border-b border-gray-100 ${
                              checked
                                ? "bg-blue-50/40"
                                : isDisabled
                                  ? "bg-gray-50 opacity-60"
                                  : "hover:bg-gray-50/50"
                            }`}
                          >
                            <td
                              className="py-1.5 px-2 text-gray-900 whitespace-nowrap max-w-[180px]"
                              title={getDisplayName(item.materialType) || ""}
                            >
                              <div className="flex items-center gap-2">
                                {item.url ? (
                                  <img
                                    src={item.url}
                                    alt=""
                                    className="w-6 h-6 rounded object-cover border"
                                  />
                                ) : null}
                                {displayName}
                              </div>
                            </td>
                            <td className="py-1.5 px-2 text-gray-600 whitespace-nowrap">
                              {item.code || "—"}
                            </td>
                            <td className="py-1.5 px-2 text-gray-600 whitespace-nowrap">
                              {item.unit || "—"}
                            </td>
                            {tab !== "TECHNIQUE" && (
                              <>
                                <td className="py-1.5 px-2 text-right whitespace-nowrap">
                                  {formatNumber(item?.amount)}
                                </td>
                                <td className="py-1.5 px-2 text-right whitespace-nowrap">
                                  {formatNumber(item?.planAmount)}
                                </td>
                                <td className="py-1.5 px-2 text-right whitespace-nowrap">
                                  {formatNumber(item?.usedAmount)}
                                </td>
                                <td className="py-1.5 px-2 text-right whitespace-nowrap">
                                  {formatNumber(remaining)}
                                </td>
                              </>
                            )}
                            {tab === "TECHNIQUE" && (
                              <td className="py-1 px-2">
                                <FormattedNumberInput
                                  value={
                                    unitPrices?.[item.resourceTypeId] ??
                                    item.price ??
                                    0
                                  }
                                  onChange={(value) =>
                                    updateUnitPrice(item.resourceTypeId, value)
                                  }
                                  className="h-8 text-right w-full min-w-[70px]"
                                  allowDecimals={true}
                                  emptyWhenZero={true}
                                  placeholder="0"
                                />
                              </td>
                            )}
                            <td className="py-1.5 px-2 text-right whitespace-nowrap font-medium text-gray-900">
                              {formatNumber(item.estimateAmount)}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  },
);
