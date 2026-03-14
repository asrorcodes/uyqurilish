/**
 * Obyekt kartochkasi: nomi, bo'limlar soni, qolgan summa, completion progress.
 * Klik – detail sahifaga, Edit/Delete – stopPropagation bilan.
 */
import { memo } from "react";
import { Folder, Edit, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BuildingItem } from "../types/building";
import { formatCurrencyMln } from "@/features/requestMoney/utils/format";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

interface ObjectCardProps {
  building: BuildingItem;
  sectionsCount: number;
  onCardClick: (buildingId: number) => void;
  onEdit: (building: BuildingItem, e: React.MouseEvent) => void;
  onDelete: (building: BuildingItem, e: React.MouseEvent) => void;
}

export const ObjectCard = memo(
  ({
    building,
    sectionsCount,
    onCardClick,
    onEdit,
    onDelete,
  }: ObjectCardProps) => {
    const { user } = useAuthStore();
    const isAccountant = user?.roles?.includes("ACCOUNTANT");
    const completionPercent = building.completionPercent ?? 0;
    const moneyType = building.totalAmountMoney ?? "UZS";
    const rest = building.totalValue - Number(building.usedMoneyAmount);

    return (
      <div
        onClick={() => onCardClick(building.id)}
        className="bg-white border border-gray-200 rounded-lg p-5 cursor-pointer hover:shadow-md transition-shadow relative group"
      >
        {!isAccountant && (
          <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => onEdit(building, e)}
              className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
              title="Tahrirlash"
            >
              <Edit size={16} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => onDelete(building, e)}
              className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
              title="O'chirish"
            >
              <Trash2 size={16} />
            </Button>
          </div>
        )}

        <div className="flex items-start gap-4 mb-4">
          <div className="flex-shrink-0 w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
            <Folder className="text-blue-600" size={24} strokeWidth={2} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-gray-900 text-base mb-1 leading-tight">
              {building.name ?? "-"}{" "}
              <span className="text-sm">
                {"("}
                {sectionsCount}
                {")"}
              </span>
            </h3>
            <p className="text-sm text-gray-500">
              Жами: {formatCurrencyMln(building.totalValue, moneyType)} • Қолган{" "}
              <span className={`${rest < 0 && "text-red-500"}`}>
                {formatCurrencyMln(rest, moneyType)}
              </span>
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-600 font-medium">
              Битганлиги
            </span>
            <span className="text-xs font-semibold text-orange-600">
              {completionPercent.toLocaleString("en-Us", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
              })}
              %
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
            <div
              className="bg-orange-500 h-2 rounded-full transition-all"
              style={{ width: `${completionPercent}%` }}
            />
          </div>
        </div>
      </div>
    );
  },
);
