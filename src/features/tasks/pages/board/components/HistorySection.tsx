import { memo } from "react";
import { Button } from "@/components/ui/button";
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Package,
  Wrench,
  Truck,
  X,
  Undo2,
} from "lucide-react";
import { formatNumber, formatDateDisplay } from "../utils/editWorkOrderModalUtils";
import type { WorkOrderResourceHistoryItem } from "../api/boardApi";

type HistoryTab = "all" | "material" | "instrument" | "technique";

const TAB_LABELS: Record<HistoryTab, string> = {
  all: "Ҳаммаси",
  material: "Материал",
  instrument: "Инструмент",
  technique: "Техника",
};

const TYPE_MAP: Record<Exclude<HistoryTab, "all">, string> = {
  material: "MATERIAL",
  instrument: "INSTRUMENT",
  technique: "TECHNIQUE",
};

const typeConfigs = {
  material: {
    bg: "bg-blue-100",
    text: "text-blue-700",
    border: "border-blue-200",
    icon: Package,
    label: "Material",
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
  advance: {
    bg: "bg-purple-100",
    text: "text-purple-700",
    border: "border-purple-200",
    icon: X,
    label: "Avans",
  },
};

export interface HistorySectionProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tab: HistoryTab;
  onTabChange: (tab: HistoryTab) => void;
  items: WorkOrderResourceHistoryItem[];
  loading: boolean;
  error: string | null;
  onRefetch: () => void;
  onOpenReturnModal: (item: WorkOrderResourceHistoryItem) => void;
}

export const HistorySection = memo(function HistorySection({
  open,
  onOpenChange,
  tab,
  onTabChange,
  items,
  loading,
  error,
  onRefetch,
  onOpenReturnModal,
}: HistorySectionProps) {
  const tabs: HistoryTab[] = ["all", "material", "instrument", "technique"];

  return (
    <div className="border rounded-lg overflow-hidden">
      <button
        onClick={() => onOpenChange(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Calendar size={18} className="text-gray-600" />
          <span className="font-medium text-gray-900">
            Ресурслар ишлатиш тарихи
          </span>
        </div>
        {open ? (
          <ChevronUp size={20} className="text-gray-500" />
        ) : (
          <ChevronDown size={20} className="text-gray-500" />
        )}
      </button>

      {open && (
        <div className="p-4">
          <div className="flex gap-2 mb-4 border-b pb-2">
            {tabs.map((t) => {
              const filtered =
                t === "all"
                  ? items
                  : items.filter(
                      (i) => i.type === TYPE_MAP[t as Exclude<HistoryTab, "all">],
                    );
              const sum = filtered.reduce(
                (s, i) => s + (i.price || 0) * (i.amount || 0),
                0,
              );
              return (
                <button
                  key={t}
                  onClick={() => onTabChange(t)}
                  className={`px-4 py-2 text-sm font-medium transition-colors ${
                    tab === t
                      ? "text-[#635bff] border-b-2 border-[#635bff] pb-2 -mb-[2px]"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {TAB_LABELS[t]} ({sum.toLocaleString()})
                </button>
              );
            })}
          </div>

          <div className="border rounded-lg overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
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
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-600">
                    Қайтариш
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loading && (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-4 text-center text-sm text-gray-500"
                    >
                      Маълумот юкланмоқда...
                    </td>
                  </tr>
                )}
                {error && !loading && (
                  <tr>
                    <td colSpan={7} className="px-4 py-4 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="text-sm text-red-600 font-medium">
                          {error}
                        </div>
                        <Button variant="outline" size="sm" onClick={onRefetch}>
                          Қайта уриниш
                        </Button>
                      </div>
                    </td>
                  </tr>
                )}
                {!loading &&
                  !error &&
                  items.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-4 text-center text-sm text-gray-500"
                      >
                        Ресурслар тарихи топилмади
                      </td>
                    </tr>
                  )}
                {!loading &&
                  !error &&
                  items.length > 0 &&
                  items
                    .filter((item) => {
                      if (tab === "all") return true;
                      if (tab === "material") return item.type === "MATERIAL";
                      if (tab === "instrument")
                        return item.type === "INSTRUMENT";
                      if (tab === "technique")
                        return item.type === "TECHNIQUE";
                      return true;
                    })
                    .map((item) => {
                      const typeKey =
                        item.type === "MATERIAL"
                          ? "material"
                          : item.type === "INSTRUMENT"
                            ? "instrument"
                            : item.type === "TECHNIQUE"
                              ? "technique"
                              : "material";
                      const config = typeConfigs[typeKey];
                      const Icon = config.icon;
                      const total =
                        (item.price || 0) * (item.amount || 0);

                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-gray-50 transition-colors"
                        >
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${config.bg} ${config.text} ${config.border}`}
                            >
                              <Icon size={12} />
                              {config.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-700">
                            {item.usedDate
                              ? formatDateDisplay(item.usedDate)
                              : "—"}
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
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => onOpenReturnModal(item)}
                              className="flex items-center gap-1.5 text-blue-600 hover:text-blue-700 hover:underline text-sm"
                            >
                              <Undo2 size={16} />
                              Қайтариб олиш
                            </button>
                          </td>
                        </tr>
                      );
                    })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
});
