import { useMemo } from "react";
import type { BuildingItem } from "../types/building";
import { cn } from "@/lib/utils";

interface BuildingStatsHeaderProps {
  building: BuildingItem;
  className?: string;
}

export const BuildingStatsHeader = ({
  building,
  className,
}: BuildingStatsHeaderProps) => {
  const formatCurrency = (amount: number, moneyType: string) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: moneyType === "USD" ? "USD" : "UZS",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const safeCompletionPercent = useMemo(() => {
    if (!building) return 0;
    const completionPercent = building.completionPercent || 0;
    return Math.max(0, Math.min(100, completionPercent));
  }, [building]);

  return (
    <div
      className={cn("flex flex-col lg:flex-row items-center gap-6", className)}
    >
      <div className="grid grid-cols-2 md:grid-cols-7 gap-6 lg:flex-shrink-0 w-full">
        <div>
          <p className="text-sm text-gray-600 mb-1">Бошланиш санаси</p>
          <p className="font-medium text-gray-900">
            {formatDate(building.startDate)}
          </p>
        </div>
        <div>
          <p className="text-sm text-gray-600 mb-1">Тугаш санаси</p>
          <p className="font-medium text-gray-900">
            {formatDate(building.endDate)}
          </p>
        </div>
        <div>
          <p className="text-sm text-gray-600 mb-1">Жами</p>
          <p className="font-medium text-gray-900">
            {formatCurrency(
              building.totalValue || 0,
              building.totalAmountMoney || "UZS",
            )}
          </p>
        </div>
        <div>
          <p className="text-sm text-gray-600 mb-1">Ишлатилган</p>
          <p className="font-medium text-blue-600">
            {(building.usedMoneyAmount || 0).toLocaleString("en-Us", {
              minimumFractionDigits: 0,
              maximumFractionDigits: 0,
            })}
          </p>
        </div>
        <div>
          <p className="text-sm text-gray-600 mb-1">Кутилмоқда</p>
          <p className="font-medium text-blue-600">
            {building.pendingMoneyAmount?.toLocaleString("en-Us", {
              minimumFractionDigits: 0,
              maximumFractionDigits: 0,
            }) || "0"}
          </p>
        </div>
        <div>
          <p className="text-sm text-gray-600 mb-1">Қолган</p>
          <p className="font-medium text-green-600">
            {(
              Number(building.totalValue || 0) -
              Number(building.usedMoneyAmount || 0)
            ).toLocaleString("en-US", {
              minimumFractionDigits: 0,
              maximumFractionDigits: 0,
            })}
          </p>
        </div>
        <div className="md:col-span-1 flex flex-col gap-3">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <span className="font-medium">Битганлиги</span>
            <span className="font-semibold text-orange-600">
              {safeCompletionPercent.toLocaleString("en-Us", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
              })}
              %
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-orange-500 h-2 rounded-full transition-all"
              style={{ width: `${safeCompletionPercent}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
