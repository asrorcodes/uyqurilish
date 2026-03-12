import type { MetadataOther } from "../types/index";

interface TotalsFooterProps {
  totals: MetadataOther[];
  className?: string;
  totalCount?: number;
  displayedCount?: number;
  hasMore?: boolean;
}

export const TotalsFooter = ({
  totals,
  className,
  totalCount,
  displayedCount,
}: TotalsFooterProps) => {
  if ((!totals || totals.length === 0) && (!totalCount || totalCount === 0))
    return null;

  return (
    <div className={`w-full bg-white space-y-2 ${className || ""}`}>
      {totals && totals.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <span className="font-semibold text-gray-700">Баланс:</span>
          {totals.map((m) => {
            const balance = (m.totalIncome || 0) - (m.totalExpense || 0);
            const isPositive = balance >= 0;

            return (
              <div key={m.moneyType} className="flex items-center gap-2">
                <span className="font-medium text-gray-700">
                  {m.moneyType}:
                </span>
                <span className="text-green-600">
                  +
                  {(m.totalIncome || 0).toLocaleString("en-US", {
                    maximumFractionDigits: 2,
                  })}
                </span>
                <span className="text-red-600">
                  -
                  {(m.totalExpense || 0).toLocaleString("en-US", {
                    maximumFractionDigits: 2,
                  })}
                </span>
                <span
                  className={isPositive ? "text-green-600" : "text-red-600"}
                >
                  = {isPositive ? "+" : ""}
                  {balance.toLocaleString("en-US", {
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
            );
          })}
          {totalCount !== undefined && totalCount > 0 && (
            <div className="flex items-center justify-between text-sm text-gray-600">
              <span>
                Кўрсатилмоқда{" "}
                <span className="font-semibold text-gray-900">
                  {displayedCount || 0}
                </span>{" "}
                /{" "}
                <span className="font-semibold text-gray-900">
                  {totalCount}
                </span>{" "}
                транзакция
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
