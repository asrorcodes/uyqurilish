import type { DataTableConfig } from "@/components/common/data-table/types";
import type { TableWorkItem } from "../utils/workPlanUtils";
import { getStatusDisplayConfig } from "../utils/statusUtils";
import { parseNumericValue } from "../utils/workPlanUtils";

interface CreateWorkPlanTableConfigParams {
  isReadOnly: boolean;
  isPtoUser: boolean;
  isProrab: boolean;
  isAdmin: boolean;
  categoryOptions: Array<{ label: string; value: string }>;
  unitOptions: Array<{ label: string; value: string }>;
  buildingSection: any[];
  onCellEdit: (
    id: string | number,
    field: keyof TableWorkItem,
    value: any,
  ) => void;
}

export const createWorkPlanTableConfig = ({
  isPtoUser: _isPtoUser,
  isProrab: _isProrab,
}: CreateWorkPlanTableConfigParams): DataTableConfig<TableWorkItem> => {
  return {
    columns: [
      {
        id: "categoryName",
        label: "Категория",
        accessor: "categoryName" as keyof TableWorkItem,
        width: 80,
        editable: false,
        maxLength: 50,
        render: (value: string, row: TableWorkItem) => {
          if (row.isResource && value) {
            const val = value.toUpperCase();
            if (val === "MATERIAL") return "Материал";
            if (val === "INSTRUMENT") return "Инструмент";
            if (val === "TECHNIQUE" || val === "TEXNIKA") return "Техника";
            if (val === "SALARY") return "Маош";
            if (val === "OTHER") return "Бошқа";
          }
          return value || "";
        },
      },
      {
        id: "workCode",
        label: "Ресурс коди",
        accessor: "workCode" as keyof TableWorkItem,
        width: 120,
        editable: false,
        maxLength: 20,
      },
      {
        id: "workTypeName",
        label: "Иш тури номи",
        accessor: "workTypeName" as keyof TableWorkItem,
        width: 200,
        editable: false,
        render: (value: string) => {
          return (
            <div className="w-full block truncate" title={value || ""}>
              <span className="text-sm text-gray-700">
                {value || <span className="text-gray-400 italic">-</span>}
              </span>
            </div>
          );
        },
      },
      {
        id: "workTypeUnit",
        label: "Бирлик",
        accessor: "workTypeUnit" as keyof TableWorkItem,
        width: 100,
        editable: false,
        maxLength: 5,
      },
      {
        id: "amount",
        label: "Миқдори",
        accessor: "amount" as keyof TableWorkItem,
        width: 100,
        editable: false,
        maxLength: 10,
        render: (value: string | number, row: TableWorkItem) => {
          const numValue =
            typeof value === "string" ? parseFloat(value) || 0 : value || 0;

          return (
            <div
              className={`text-right ${row.isResource ? "font-semibold" : "font-medium"}`}
            >
              {numValue.toLocaleString("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 3,
              })}
            </div>
          );
        },
      },
      {
        id: "unitPrice",
        label: "Бирлик нарх",
        accessor: "unitPrice" as keyof TableWorkItem,
        width: 100,
        editable: false,
        maxLength: 15,
        render: (value: string | number, row: TableWorkItem) => {
          if (row.isResource) {
            const numValue =
              typeof value === "string" ? parseFloat(value) || 0 : value || 0;

            return (
              <div className="text-right font-semibold">
                {numValue.toLocaleString("en-US", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 3,
                })}
              </div>
            );
          } else {
            return (
              <div className="text-right font-medium">
                {row.unitPrice?.toLocaleString("en-US", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 3,
                })}
              </div>
            );
          }
        },
      },
      {
        id: "total",
        label: "Умумий сумма",
        accessor: "total" as keyof TableWorkItem,
        width: 140,
        editable: false,
        render: (value: number | null, row: TableWorkItem) => {
          const amount = parseNumericValue(row.amount);
          const unitPrice = parseNumericValue(row.unitPrice);
          const totalValue =
            typeof value === "number" && !Number.isNaN(value)
              ? value
              : amount * unitPrice;
          return (
            <div className="text-right font-semibold">
              {parseNumericValue(totalValue).toLocaleString("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 3,
              })}
            </div>
          );
        },
        footer: (data: TableWorkItem[]) => {
          const totalSum = data.reduce((sum, row) => {
            const amount = parseNumericValue(row.amount);
            const unitPrice = parseNumericValue(row.unitPrice);
            const totalValue =
              typeof row.total === "number" && !Number.isNaN(row.total)
                ? row.total
                : amount * unitPrice;
            return sum + totalValue;
          }, 0);
          return (
            <div className="text-right font-semibold">
              {totalSum.toLocaleString("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 3,
              })}
            </div>
          );
        },
      },
      {
        id: "totalUsedAmount",
        label: "Бажарилган миқдор",
        accessor: "totalUsedAmount" as keyof TableWorkItem,
        width: 100,
        editable: false,
        render: (value: number | null, row: TableWorkItem) => {
          const usedAmount = row.isResource
            ? parseNumericValue(row.usedAmount)
            : parseNumericValue(value);
          return (
            <div className="text-right font-medium text-blue-600">
              {usedAmount.toLocaleString("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 3,
              })}
            </div>
          );
        },
      },
      {
        id: "totalUsedPrice",
        label: "Ишлатилган сумма",
        accessor: "totalUsedPrice" as keyof TableWorkItem,
        width: 100,
        editable: false,
        render: (value: number | null) => {
          const usedPrice = parseNumericValue(value);
          return (
            <div className="text-right font-medium text-green-600">
              {usedPrice.toLocaleString("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 3,
              })}
            </div>
          );
        },
      },
      {
        id: "diffTotalPrice",
        label: "Пул фарқи",
        accessor: "diffTotalPrice" as keyof TableWorkItem,
        width: 100,
        editable: false,
        render: (value: number | null) => {
          const diff = parseNumericValue(value);
          const isNegative = diff < 0;
          const isPositive = diff > 0;

          return (
            <div
              className={`text-right font-semibold ${
                isNegative
                  ? "text-red-600"
                  : isPositive
                    ? "text-green-600"
                    : "text-gray-600"
              }`}
            >
              {diff.toLocaleString("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 3,
              })}
            </div>
          );
        },
        footer: (data: TableWorkItem[]) => {
          const diffTotalSum = data.reduce(
            (sum, row) => sum + parseNumericValue(row.diffTotalPrice),
            0,
          );
          const isNegative = diffTotalSum < 0;
          const isPositive = diffTotalSum > 0;

          return (
            <div
              className={`text-right font-semibold ${
                isNegative
                  ? "text-red-600"
                  : isPositive
                    ? "text-green-600"
                    : "text-gray-600"
              }`}
            >
              {diffTotalSum.toLocaleString("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 3,
              })}
            </div>
          );
        },
      },
      {
        id: "status",
        label: "Статус",
        accessor: "status" as keyof TableWorkItem,
        width: 120,
        editable: false,
        maxLength: 20,
        render: (value: string) => {
          const config = getStatusDisplayConfig(value);
          return (
            <span
              className="inline-flex items-center justify-center rounded-full px-3 py-1 text-xs font-semibold"
              style={{
                backgroundColor: config.background,
                color: config.color,
                border: config.border,
              }}
            >
              {config.label}
            </span>
          );
        },
      },
      {
        id: "buildingSectionName",
        label: "Объект бўлими",
        accessor: "buildingSectionName" as keyof TableWorkItem,
        width: 150,
        editable: false,
        maxLength: 50,
      },
    ],
    actions: [],
    enablePagination: false,
    emptyMessage: "Ишлар топилмади",
  };
};
