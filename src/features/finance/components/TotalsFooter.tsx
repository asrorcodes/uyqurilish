import type { MetadataOther } from "../types/index";

interface TotalsFooterProps {
  totals: MetadataOther[];
  className?: string;
}

export const TotalsFooter = ({ totals, className }: TotalsFooterProps) => {
  if (!totals || totals.length === 0) return null;

  return (
    <div className={`w-full bg-white border-t px-4 sm:px-6 lg:px-8 py-2 ${className}`}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <span className="font-semibold text-gray-700">Totals:</span>
        {totals.map((m) => {
          const balance = (m.totalIncome || 0) - (m.totalExpense || 0);
          const isPositive = balance >= 0;

          return (
            <div key={m.moneyType} className="flex items-center gap-2">
              <span className="font-medium text-gray-700">{m.moneyType}:</span>
              <span className="text-green-600">
                +{(m.totalIncome || 0).toLocaleString("en-US", {
                  maximumFractionDigits: 2,
                })}
              </span>
              <span className="text-red-600">
                -{(m.totalExpense || 0).toLocaleString("en-US", {
                  maximumFractionDigits: 2,
                })}
              </span>
              <span className={isPositive ? "text-green-600" : "text-red-600"}>
                = {isPositive ? "+" : ""}
                {balance.toLocaleString("en-US", {
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

