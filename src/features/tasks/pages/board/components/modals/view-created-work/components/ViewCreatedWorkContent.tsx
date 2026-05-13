import { Button } from "@/components/ui/button";
import {
  Package,
  ChevronDown,
  ChevronUp,
  Calendar,
  Paperclip,
  FileText,
  FileDown,
  Wrench,
  Truck,
  X,
  Eye,
  Upload,
  Loader2,
  Trash2,
} from "lucide-react";
import type { BoardWorkItem } from "../types";
import type { UseViewCreatedWorkModalReturn } from "../hooks/useViewCreatedWorkModal";
import { BoardLoadingState, BoardErrorState } from "../../../ui";

export interface ViewCreatedWorkContentProps {
  work: BoardWorkItem;
  state: UseViewCreatedWorkModalReturn;
  onClose: () => void;
}

export const ViewCreatedWorkContent = ({
  work,
  state,
  onClose,
}: ViewCreatedWorkContentProps) => {
  const {
    // flags
    fetching,
    canManageResources,
    // core data
    workDetail,
    // dropdowns
    detailsOpen,
    setDetailsOpen,
    resourcesOpen,
    setResourcesOpen,
    historyOpen,
    setHistoryOpen,
    filesOpen,
    setFilesOpen,
    // resources
    resourcesTab,
    setResourcesTab,
    resourcesItems,
    resourcesLoading,
    resourcesError,
    resourcesTotal,
    selectedResourceIds,
    quantities,
    consumeLoading,
    toggleResourceSelect,
    updateResourceQuantity,
    summaryResourceItems,
    handleConsumeResources,
    // history
    historyTab,
    setHistoryTab,
    historyItems,
    historyLoading,
    historyError,
    // files & report
    files,
    filesLoading,
    filesError,
    fileUploading,
    handleFileSelect,
    handleRemoveFile,
    handleFileDownload,
    setImagePreviewUrl,
    setImageModalOpen,
    reportData,
    setReportOpen,
    // helpers
    formatDate,
    formatNumber,
    formatNumberWithDecimals,
    formatFileSize,
  } = state;

  const planAmount = work.totalAmount ?? work.amount ?? 0;
  const completedAmount = work.completedAmount ?? 0;
  const rawProgress =
    work.progress ??
    (planAmount > 0 ? (completedAmount / planAmount) * 100 : 0);
  const progress = Math.min(100, Math.max(0, rawProgress));

  const totalSum =
    (workDetail?.amount ?? work.amount ?? 0) * (workDetail?.unitPrice ?? 0);

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      {/* Scrollable Content */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 pr-2 flex flex-col gap-4">
        {/* Асосий маълумотлар — collapsible (EditWorkOrderModal / MoveToProgressModal га мос) */}
        <div className="border rounded-lg overflow-hidden shrink-0">
          <button
            type="button"
            onClick={() => setDetailsOpen(!detailsOpen)}
            className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
          >
            <div className="flex items-center gap-2">
              <FileText size={18} className="text-gray-600" />
              <span className="font-medium text-gray-900">
                Асосий маълумотлар
              </span>
            </div>
            {detailsOpen ? (
              <ChevronUp size={20} className="text-gray-500" />
            ) : (
              <ChevronDown size={20} className="text-gray-500" />
            )}
          </button>

          {detailsOpen && (
            <div className="p-4 bg-white space-y-4">
              {/* Row 0 — Иш коди + Иш номи (компакт битта картада) */}
              {(() => {
                const code = workDetail?.workCode || work.workCode || "";
                const name = workDetail?.workType || work.workType || "";
                if (!code && !name) return null;
                return (
                  <div className="flex items-center gap-3 px-3 py-2 rounded-md border border-gray-200 bg-gradient-to-r from-gray-50 to-white">
                    {code && (
                      <span className="font-mono text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-1 rounded shrink-0">
                        {code}
                      </span>
                    )}
                    {name && (
                      <span
                        className="text-base font-semibold text-gray-900 truncate flex-1 min-w-0"
                        title={name}
                      >
                        {name}
                      </span>
                    )}
                  </div>
                );
              })()}

              {/* Row 1 — Бирлик | Иш миқдори | Бирлик нархи | Умумий сумма */}
              <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-[72px_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
                <div>
                  <div className="text-xs text-gray-600 mb-1">Бирлик</div>
                  <div className="inline-flex h-9 min-w-12 items-center justify-center rounded-md border border-gray-300 bg-gray-50 px-3 text-base font-semibold text-gray-700">
                    {workDetail?.unit || work.unit || "—"}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 mb-1">Иш миқдори</div>
                  <div className="flex h-9 items-center text-sm font-medium text-gray-900">
                    {(workDetail?.amount ?? work.amount ?? 0).toLocaleString(
                      "en-US",
                      { maximumFractionDigits: 4 },
                    )}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 mb-1">Бирлик нархи</div>
                  <div className="flex h-9 items-center text-sm font-medium text-gray-900">
                    {workDetail?.unitPrice
                      ? `${workDetail.unitPrice.toLocaleString("en-US", { maximumFractionDigits: 4 })} UZS`
                      : fetching
                        ? "Юкланмоқда..."
                        : "—"}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 mb-1">Умумий сумма</div>
                  <div className="flex h-9 items-center text-sm font-semibold text-gray-900">
                    {workDetail
                      ? `${totalSum.toLocaleString("en-US", { maximumFractionDigits: 4 })} UZS`
                      : fetching
                        ? "Юкланмоқда..."
                        : "—"}
                  </div>
                </div>
              </div>

              {/* Row 2 — Бригадир | Бошланиш сана | Тугаш сана */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <div className="text-xs text-gray-600 mb-1">Бригадир</div>
                  <div className="text-sm font-medium text-gray-900 truncate">
                    {workDetail?.username ?? "—"}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 mb-1">
                    Бошланиш сана
                  </div>
                  <div className="text-sm font-medium text-gray-900">
                    {formatDate(workDetail?.startDate ?? undefined)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-600 mb-1">Тугаш сана</div>
                  <div className="text-sm font-medium text-gray-900">
                    {formatDate(workDetail?.endDate ?? undefined)}
                  </div>
                </div>
              </div>

              {/* Row 3 — Progress va Изоҳ бир қаторда (flex) */}
              <div className="flex flex-col md:flex-row gap-3">
                <div className="flex-1 min-w-0 space-y-3 border-2 border-gray-200 rounded-md p-3">
                  <div>
                    <div className="flex items-center justify-between">
                      <label className="block text-sm font-bold text-gray-600 mb-2">
                        Бажарилиш
                      </label>
                      <span className="flex items-center gap-2">
                        <span className="text-gray-500 text-xs">
                          Бажарилган фоиз:
                        </span>
                        <span className="font-semibold text-gray-900 text-xs">
                          {formatNumber(progress)}%
                        </span>
                      </span>
                    </div>
                    <div className="mb-3">
                      <div
                        className={`h-2 bg-gray-100 rounded-full overflow-hidden border-2 transition-all ${
                          progress >= 100
                            ? "border-green-500"
                            : progress >= 20
                              ? "border-yellow-500"
                              : "border-red-500"
                        }`}
                      >
                        <div
                          className={`h-full transition-all ${
                            progress >= 100
                              ? "bg-green-500"
                              : progress >= 20
                                ? "bg-yellow-500"
                                : "bg-red-500"
                          }`}
                          style={{
                            width: `${Math.min(100, Math.max(0, progress))}%`,
                          }}
                        />
                      </div>
                    </div>
                    <div className="mt-2 pt-2 border-t border-gray-100">
                      <div className="flex justify-between text-xs flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-gray-500">
                            Бажарилган миқдор:
                          </span>
                          <span className="font-semibold text-gray-900">
                            {formatNumber(completedAmount)}{" "}
                            {work.unit || workDetail?.unit || ""}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-gray-500">
                            Режа бўйича миқдор:
                          </span>
                          <span className="font-semibold text-gray-900">
                            {formatNumber(planAmount)}{" "}
                            {work.unit || workDetail?.unit || ""}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-gray-600 mb-1">Изоҳ</div>
                  <div className="text-sm text-gray-900 bg-gray-50 rounded-lg px-3 py-2 min-h-[100px] border">
                    {workDetail?.comment
                      ? workDetail.comment
                      : fetching
                        ? "Юкланмоқда..."
                        : "Изоҳ мавжуд эмас"}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Dropdowns (below) */}
        <div className="space-y-4">
          {/* Resources Section */}
          <div className="border rounded-lg overflow-hidden shrink-0">
            <button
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
                {/* Tabs */}
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex gap-2 bg-gray-100 rounded-full p-1">
                    <button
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
                      className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                        resourcesTab === "INSTRUMENT"
                          ? "bg-white shadow border"
                          : "text-gray-600"
                      }`}
                      onClick={() => setResourcesTab("INSTRUMENT")}
                    >
                      <Wrench size={16} /> Инструмент
                    </button>
                    {/* Техника — hozircha kerak emas, keyinroq qayta ko'rib chiqamiz
                    <button
                      className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                        resourcesTab === "TECHNIQUE"
                          ? "bg-white shadow border"
                          : "text-gray-600"
                      }`}
                      onClick={() => setResourcesTab("TECHNIQUE")}
                    >
                      <Truck size={16} /> Техника
                    </button>
                    */}
                  </div>
                </div>

                {/* Table */}
                <div className="border rounded-xl overflow-hidden">
                  <div className="flex items-center justify-end px-4 py-2 bg-gray-50 border-b">
                    <div className="text-sm text-gray-600">
                      Жами: {resourcesTotal}
                    </div>
                  </div>

                  <div className="max-h-[300px] overflow-auto">
                    <table className="w-full border-collapse text-sm">
                      <thead className="sticky top-0 bg-gray-100 border-b z-10">
                        <tr>
                          <th className="text-left py-2 px-3 font-medium text-gray-700 whitespace-nowrap">
                            Номи
                          </th>
                          <th className="text-left py-2 px-3 font-medium text-gray-700 whitespace-nowrap">
                            Код
                          </th>
                          <th className="text-left py-2 px-3 font-medium text-gray-700 whitespace-nowrap">
                            Бирлик
                          </th>
                          {resourcesTab !== "TECHNIQUE" ? (
                            <>
                              <th className="text-right py-2 px-3 font-medium text-gray-700 whitespace-nowrap">
                                Режада
                              </th>
                              <th className="text-right py-2 px-3 font-medium text-gray-700 whitespace-nowrap">
                                Омборда
                              </th>
                              <th className="text-right py-2 px-3 font-medium text-gray-700 whitespace-nowrap">
                                Ишлатилган
                              </th>
                              <th className="text-right py-2 px-3 font-medium text-gray-700 whitespace-nowrap">
                                Смета фарқи
                              </th>
                            </>
                          ) : (
                            <th className="text-right py-2 px-3 font-medium text-gray-700 whitespace-nowrap">
                              Бирлик нарх
                            </th>
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {resourcesLoading && (
                          <tr>
                            <td
                              colSpan={10}
                              className="px-4 py-8 text-center text-gray-500 text-sm"
                            >
                              Юкланмоқда...
                            </td>
                          </tr>
                        )}
                        {!resourcesLoading && resourcesError && (
                          <tr>
                            <td
                              colSpan={10}
                              className="px-4 py-8 text-center text-red-600 text-sm"
                            >
                              {resourcesError}
                            </td>
                          </tr>
                        )}
                        {!resourcesLoading &&
                          !resourcesError &&
                          resourcesItems.length === 0 && (
                            <tr>
                              <td
                                colSpan={10}
                                className="px-4 py-8 text-center text-gray-500 text-sm"
                              >
                                Маълумот топилмади
                              </td>
                            </tr>
                          )}
                        {!resourcesLoading &&
                          !resourcesError &&
                          resourcesItems.length > 0 &&
                          resourcesItems.map((item: any) => {
                            const checked = selectedResourceIds.includes(
                              item.resourceTypeId,
                            );
                            const isDisabled =
                              resourcesTab === "TECHNIQUE"
                                ? false
                                : item.amount === 0;

                            const remaining =
                              (Number(item?.availableAmount) ?? 0) -
                              (Number(item?.usedAmount) ?? 0);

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
                                {/* Номи */}
                                <td
                                  className="py-2 px-3 text-gray-900 whitespace-nowrap max-w-[160px]"
                                  title={item.name}
                                >
                                  <div className="flex items-center gap-2">
                                    {item.url ? (
                                      <img
                                        src={item.url}
                                        alt={item.name}
                                        loading="lazy"
                                        className="w-7 h-7 rounded object-cover border flex-shrink-0"
                                        onError={(e) => {
                                          e.currentTarget.style.display =
                                            "none";
                                        }}
                                      />
                                    ) : (
                                      <div className="w-7 h-7 rounded bg-gray-100 border flex items-center justify-center text-xs text-gray-400 flex-shrink-0">
                                        {item.name?.[0] || "—"}
                                      </div>
                                    )}
                                    <span className="truncate max-w-[110px]">
                                      {item.name || "—"}
                                    </span>
                                  </div>
                                </td>

                                {/* Код */}
                                <td className="py-2 px-3 text-gray-500 whitespace-nowrap">
                                  {item.code || "—"}
                                </td>

                                {/* Бирлик */}
                                <td className="py-2 px-3 text-gray-600 whitespace-nowrap">
                                  {item.unit || "—"}
                                </td>

                                {resourcesTab !== "TECHNIQUE" ? (
                                  <>
                                    {/* Омборда */}
                                    <td className="py-2 px-3 text-right whitespace-nowrap text-gray-700">
                                      {formatNumber(item?.amount)}
                                    </td>

                                    {/* Режада */}
                                    <td className="py-2 px-3 text-right whitespace-nowrap text-blue-600 font-medium">
                                      {formatNumber(item?.availableAmount)}
                                    </td>

                                    {/* Ишлатилган */}
                                    <td className="py-2 px-3 text-right whitespace-nowrap text-gray-700">
                                      {formatNumber(item?.usedAmount ?? 0)}
                                    </td>

                                    {/* Қолган */}
                                    <td
                                      className={`py-2 px-3 text-right whitespace-nowrap font-medium ${
                                        remaining < 0
                                          ? "text-red-600"
                                          : remaining === 0
                                            ? "text-gray-400"
                                            : "text-green-600"
                                      }`}
                                    >
                                      {formatNumber(remaining)}
                                    </td>
                                  </>
                                ) : (
                                  /* Техника: Бирлик нарх */
                                  <td className="py-2 px-3 text-right whitespace-nowrap text-gray-700">
                                    {formatNumber(item?.price)}
                                  </td>
                                )}
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Selected Resources Summary */}
                {canManageResources && summaryResourceItems.length > 0 && (
                  <div className="border rounded-xl bg-gray-50 p-4 mt-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-gray-700">
                          Танланган ресурслар
                        </span>
                        <span className="text-xs text-gray-500">
                          {summaryResourceItems.length} та
                        </span>
                      </div>
                    </div>
                    <div className="space-y-2 max-h-[120px] overflow-y-auto">
                      {summaryResourceItems.map((item: any) => {
                        const qty = quantities[item.resourceTypeId] ?? 0;
                        return (
                          <div
                            key={item.resourceTypeId}
                            className="flex items-center justify-between text-sm bg-white px-3 py-2 rounded border group"
                          >
                            <div className="flex items-center gap-2 flex-1">
                              <span className="font-medium truncate max-w-[200px]">
                                {item.name}
                              </span>
                              <span className="text-gray-500">
                                {formatNumberWithDecimals(qty)}
                              </span>
                              <span className="text-gray-500">
                                {item.unit || "дона"}
                              </span>
                            </div>
                            <button
                              onClick={() => {
                                toggleResourceSelect(item.resourceTypeId, item);
                                updateResourceQuantity(item.resourceTypeId, 0);
                              }}
                              className="opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-700"
                              title="Ўчириш"
                            >
                              <X size={16} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-4 flex items-center justify-end gap-2 pt-3 border-t">
                      <Button
                        variant="outline"
                        onClick={() => {
                          summaryResourceItems.forEach((item) => {
                            toggleResourceSelect(item.resourceTypeId, item);
                            updateResourceQuantity(item.resourceTypeId, 0);
                          });
                        }}
                        className="h-9 px-4"
                      >
                        Бекор қилиш
                      </Button>
                      <Button
                        onClick={handleConsumeResources}
                        disabled={consumeLoading}
                        className="bg-[#635bff] hover:bg-[#5548d9] text-white h-9 px-4"
                      >
                        {consumeLoading ? "Юкланмоқда..." : "Ресурсни сарфлаш"}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Resource Usage History Dropdown */}
          <div className="border rounded-lg overflow-hidden shrink-0">
            <button
              onClick={() => setHistoryOpen(!historyOpen)}
              className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Calendar size={18} className="text-gray-600" />
                <span className="font-medium text-gray-900">
                  Ресурслар ишлатиш тарихи
                </span>
              </div>
              {historyOpen ? (
                <ChevronUp size={20} className="text-gray-500" />
              ) : (
                <ChevronDown size={20} className="text-gray-500" />
              )}
            </button>

            {historyOpen && (
              <div className="p-4">
                {/* Filter Tabs */}
                <div className="flex gap-2 mb-4 border-b pb-2">
                  <button
                    onClick={() => setHistoryTab("all")}
                    className={`px-4 py-2 text-sm font-medium transition-colors ${
                      historyTab === "all"
                        ? "text-[#635bff] border-b-2 border-[#635bff] pb-2 -mb-[2px]"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    Ҳаммаси (
                    {formatNumber(
                      historyItems.reduce(
                        (sum: number, item: any) =>
                          sum + (item.price || 0) * (item.amount || 0),
                        0,
                      ),
                    )}
                    )
                  </button>
                  <button
                    onClick={() => setHistoryTab("material")}
                    className={`px-4 py-2 text-sm font-medium transition-colors ${
                      historyTab === "material"
                        ? "text-[#635bff] border-b-2 border-[#635bff] pb-2 -mb-[2px]"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    Материал (
                    {formatNumber(
                      historyItems
                        .filter((i: any) => i.type === "MATERIAL")
                        .reduce(
                          (sum: number, item: any) =>
                            sum + (item.price || 0) * (item.amount || 0),
                          0,
                        ),
                    )}
                    )
                  </button>
                  <button
                    onClick={() => setHistoryTab("instrument")}
                    className={`px-4 py-2 text-sm font-medium transition-colors ${
                      historyTab === "instrument"
                        ? "text-[#635bff] border-b-2 border-[#635bff] pb-2 -mb-[2px]"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    Инструмент (
                    {formatNumber(
                      historyItems
                        .filter((i: any) => i.type === "INSTRUMENT")
                        .reduce(
                          (sum: number, item: any) =>
                            sum + (item.price || 0) * (item.amount || 0),
                          0,
                        ),
                    )}
                    )
                  </button>
                  <button
                    onClick={() => setHistoryTab("technique")}
                    className={`px-4 py-2 text-sm font-medium transition-colors ${
                      historyTab === "technique"
                        ? "text-[#635bff] border-b-2 border-[#635bff] pb-2 -mb-[2px]"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    Техника (
                    {formatNumber(
                      historyItems
                        .filter((i: any) => i.type === "TECHNIQUE")
                        .reduce(
                          (sum: number, item: any) =>
                            sum + (item.price || 0) * (item.amount || 0),
                          0,
                        ),
                    )}
                    )
                  </button>
                </div>

                {/* Table */}
                <div className="border rounded-lg overflow-hidden">
                  <div className="max-h-[300px] overflow-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 sticky top-0 z-10">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-600">
                            Тур
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-600">
                            Сана
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-600">
                            Маълумот
                          </th>
                          <th className="px-4 py-2 text-right text-xs font-medium text-gray-600">
                            Миқдор
                          </th>
                          <th className="px-4 py-2 text-right text-xs font-medium text-gray-600">
                            Нарх
                          </th>
                          <th className="px-4 py-2 text-right text-xs font-medium text-gray-600">
                            Жами сумма
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {historyLoading && (
                          <tr>
                            <td
                              colSpan={6}
                              className="px-4 py-4 text-center text-sm text-gray-500"
                            >
                              Маълумот юкланмоқда...
                            </td>
                          </tr>
                        )}
                        {historyError && !historyLoading && (
                          <tr>
                            <td
                              colSpan={6}
                              className="px-4 py-4 text-center text-sm text-red-600"
                            >
                              {historyError}
                            </td>
                          </tr>
                        )}
                        {!historyLoading &&
                          !historyError &&
                          historyItems.length === 0 && (
                            <tr>
                              <td
                                colSpan={6}
                                className="px-4 py-4 text-center text-sm text-gray-500"
                              >
                                Ресурслар тарихи топилмади
                              </td>
                            </tr>
                          )}
                        {!historyLoading &&
                          !historyError &&
                          historyItems.length > 0 &&
                          historyItems
                            .filter((item: any) => {
                              if (historyTab === "all") return true;
                              if (historyTab === "material")
                                return item.type === "MATERIAL";
                              if (historyTab === "instrument")
                                return item.type === "INSTRUMENT";
                              if (historyTab === "technique")
                                return item.type === "TECHNIQUE";
                              return true;
                            })
                            .map((item: any) => {
                              const getTypeBadge = () => {
                                const configs = {
                                  material: {
                                    bg: "bg-blue-100",
                                    text: "text-blue-700",
                                    border: "border-blue-200",
                                    icon: Package,
                                    label: "Material",
                                  },
                                  advance: {
                                    bg: "bg-purple-100",
                                    text: "text-purple-700",
                                    border: "border-purple-200",
                                    icon: X,
                                    label: "Avans",
                                  },
                                  instrument: {
                                    bg: "bg-green-100",
                                    text: "text-green-700",
                                    border: "border-green-200",
                                    icon: Wrench,
                                    label: "Instrument",
                                  },
                                  technique: {
                                    bg: "bg-orange-100",
                                    text: "text-orange-700",
                                    border: "border-orange-200",
                                    icon: Truck,
                                    label: "Texnika",
                                  },
                                };

                                const typeKey =
                                  item.type === "MATERIAL"
                                    ? "material"
                                    : item.type === "INSTRUMENT"
                                      ? "instrument"
                                      : item.type === "TECHNIQUE"
                                        ? "technique"
                                        : "material";

                                const config = configs[typeKey];
                                const Icon = config.icon;
                                return (
                                  <span
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${config.bg} ${config.text} ${config.border}`}
                                  >
                                    <Icon size={12} />
                                    {config.label}
                                  </span>
                                );
                              };

                              const total =
                                (item.price || 0) * (item.amount || 0);

                              return (
                                <tr
                                  key={item.id}
                                  className="hover:bg-gray-50 transition-colors"
                                >
                                  <td className="px-4 py-3">
                                    {getTypeBadge()}
                                  </td>
                                  <td className="px-4 py-3 text-sm text-gray-700">
                                    {formatDate(item.usedDate)}
                                  </td>
                                  <td className="px-4 py-3 text-sm text-gray-700">
                                    {item.resourceTypeName}
                                  </td>
                                  <td className="px-4 py-3 text-sm text-gray-700 text-right">
                                    {formatNumber(item.amount)} {item.unit}
                                  </td>
                                  <td className="px-4 py-3 text-sm text-gray-700 text-right">
                                    {formatNumber(item.price || 0)}
                                  </td>
                                  <td className="px-4 py-3 text-sm font-medium text-gray-900 text-right">
                                    {formatNumber(total)}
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

          {/* Files Dropdown */}
          <div className="border rounded-lg overflow-hidden shrink-0">
            <button
              onClick={() => setFilesOpen(!filesOpen)}
              className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Paperclip size={18} className="text-gray-600" />
                <span className="font-medium text-gray-900">Файллар</span>
              </div>
              {filesOpen ? (
                <ChevronUp size={20} className="text-gray-500" />
              ) : (
                <ChevronDown size={20} className="text-gray-500" />
              )}
            </button>

            {filesOpen && (
              <div className="p-4 space-y-4">
                <div className="flex items-center gap-3">
                  <input
                    type="file"
                    id="view-created-work-file-upload"
                    className="hidden"
                    accept="*/*"
                    onChange={handleFileSelect}
                    disabled={fileUploading}
                  />
                  <label
                    htmlFor="view-created-work-file-upload"
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-all select-none ${
                      fileUploading
                        ? "bg-blue-50 border-[#635bff] text-[#635bff] cursor-not-allowed pointer-events-none"
                        : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-[#635bff] hover:text-[#635bff] cursor-pointer"
                    }`}
                  >
                    {fileUploading ? (
                      <>
                        <Loader2
                          size={16}
                          className="animate-spin text-[#635bff]"
                        />
                        <span>Юкланмоқда...</span>
                      </>
                    ) : (
                      <>
                        <Upload size={16} />
                        <span>Файл юклаш</span>
                      </>
                    )}
                  </label>
                  <span className="text-xs text-gray-400">
                    Excel, PDF, JPG ва бошқа — максимум 10MB
                  </span>
                </div>

                {filesLoading && (
                  <div className="min-h-[120px] w-full flex justify-center">
                    <BoardLoadingState
                      title="Маълумот юкланмоқда..."
                      subtitle=""
                    />
                  </div>
                )}
                {filesError && !filesLoading && (
                  <div className="min-h-[120px] flex">
                    <BoardErrorState message={filesError} />
                  </div>
                )}
                {!filesLoading && !filesError && files.length === 0 && (
                  <div className="text-center text-gray-500 py-10">
                    Файллар мавжуд эмас
                  </div>
                )}

                {!filesLoading && !filesError && files.length > 0 && (
                  <div className="space-y-6">
                    {/* Document Files (Minimal View) */}
                    {files.filter((f: any) => !f.mimeType?.startsWith("image/"))
                      .length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {files
                          .filter(
                            (item: any) => !item.mimeType?.startsWith("image/"),
                          )
                          .map(
                            (item: {
                              filePath?: string;
                              name?: string;
                              url?: string;
                              size?: number;
                              mimeType?: string;
                            }) => (
                              <div
                                key={item.filePath || item.name}
                                className="group relative flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-200 shadow-sm hover:border-[#635bff] transition-all"
                              >
                                <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                                  <FileDown size={24} />
                                </div>
                                <div
                                  className="flex-1 min-w-0 cursor-pointer"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleFileDownload?.(
                                      item.url ?? "",
                                      item.name ?? "file",
                                    );
                                  }}
                                >
                                  <p className="text-sm font-medium text-gray-900 truncate">
                                    {item.name}
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    {formatFileSize(item.size ?? 0)}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRemoveFile(item.filePath!);
                                  }}
                                  className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                  title="Ўчириш"
                                >
                                  <Trash2 size={18} />
                                </button>
                              </div>
                            ),
                          )}
                      </div>
                    )}

                    {/* Image Files (Full Preview) */}
                    {files.filter((f: any) => f.mimeType?.startsWith("image/"))
                      .length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {files
                          .filter((item: any) =>
                            item.mimeType?.startsWith("image/"),
                          )
                          .map(
                            (item: {
                              filePath?: string;
                              name?: string;
                              url?: string;
                              size?: number;
                              mimeType?: string;
                            }) => (
                              <div
                                key={item.filePath || item.name}
                                className="relative bg-white rounded-xl overflow-hidden border shadow-sm group"
                              >
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRemoveFile(item.filePath!);
                                  }}
                                  className="absolute top-2 right-2 z-20 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg hover:bg-red-600"
                                  title="Ўчириш"
                                >
                                  <Trash2 size={16} />
                                </button>
                                <div
                                  className="w-full h-48 cursor-pointer relative bg-gray-50 flex items-center justify-center overflow-hidden"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setImagePreviewUrl(item.url ?? "");
                                    setImageModalOpen(true);
                                  }}
                                >
                                  <img
                                    src={item.url}
                                    alt={item.name ?? ""}
                                    loading="lazy"
                                    className="w-full h-full object-cover transition-transform group-hover:scale-105"
                                  />
                                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                                    <Eye className="text-white" size={24} />
                                  </div>
                                </div>
                                <div className="p-2.5">
                                  <p className="text-xs font-medium text-gray-900 truncate">
                                    {item.name}
                                  </p>
                                  <p className="text-[10px] text-gray-500">
                                    {formatFileSize(item.size ?? 0)}
                                  </p>
                                </div>
                              </div>
                            ),
                          )}
                      </div>
                    )}
                  </div>
                )}

                {reportData && (
                  <div
                    className="flex items-center gap-2 border rounded-lg p-2 cursor-pointer text-sm hover:bg-gray-50 transition-colors"
                    onClick={(e) => {
                      e.stopPropagation();
                      setReportOpen(true);
                    }}
                  >
                    <Eye className="text-gray-500" size={20} /> Иш бўйича
                    ҳисобот.pdf
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer — EditWorkOrderModal га мос */}
      <div className="flex justify-end gap-2 pt-4 border-t">
        <Button variant="outline" onClick={onClose}>
          Ёпиш
        </Button>
      </div>
    </div>
  );
};
