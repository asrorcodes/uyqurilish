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
  return (
    <div
      className={`w-full bg-white py-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm min-h-[40px] ${
        className || ""
      }`}
    >
      <span className="font-semibold text-gray-700">Баланс:</span>

      {totals && totals.length > 0 ? (
        totals.map((m) => {
          const balance = (m.totalIncome || 0) - (m.totalExpense || 0);
          const isPositive = balance >= 0;

          return (
            <div key={m.moneyType} className="flex items-center gap-2">
              <span className="font-medium text-gray-700">{m.moneyType}:</span>
              <span className="text-green-600">
                +
                {(m.totalIncome || 0).toLocaleString("uz-UZ", {
                  maximumFractionDigits: 2,
                })}
              </span>
              <span className="text-red-600">
                -
                {(m.totalExpense || 0).toLocaleString("uz-UZ", {
                  maximumFractionDigits: 2,
                })}
              </span>
              <span className={isPositive ? "text-green-600" : "text-red-600"}>
                = {isPositive ? "+" : ""}
                {balance.toLocaleString("uz-UZ", {
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>
          );
        })
      ) : (
        <span className="text-gray-400 italic">Маъluмот йўқ</span>
      )}

      {totalCount !== undefined && (
        <div className="flex items-center text-sm text-gray-500 ml-auto mr-2 border-l pl-4 h-5">
          <span>
            Кўрсатилмоқда:{" "}
            <span className="font-semibold text-gray-900">
              {displayedCount || 0}
            </span>{" "}
            / <span className="font-semibold text-gray-900">{totalCount}</span>
          </span>
        </div>
      )}
    </div>
  );
};
