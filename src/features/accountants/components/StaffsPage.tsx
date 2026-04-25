import { useState, useMemo, useEffect, useRef } from "react";
import { useDynamicHeight } from "@/hooks/useDynamicHeight";
import { History, Loader2, AlertCircle, Settings2 } from "lucide-react";
import { DataTable } from "@/components/common/data-table";
import { useStaffs } from "../hooks/useStaffs";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import type { DataTableConfig } from "@/components/common/data-table/types";
import type { StaffItem } from "../types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MultiSelectEditableCombobox } from "@/components/common/multi-select-editable-combobox";
import { StaffHistoryModal } from "./StaffHistoryModal";
import { PayStaffsModal } from "./PayStaffsModal";
import { CreateWorkerDialog } from "./CreateWorkerDialog";
import { useStaffColumns } from "../hooks/useStaffColumns";
import { ColumnVisibilityDialog } from "@/components/common/column-visibility-dialog";
import { formatPhoneDisplay } from "@/features/admins/utils/employeeUtils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const formatCurrency = (value: number | undefined | null) => {
  if (value == null) return "0";
  return new Intl.NumberFormat("uz-UZ", { maximumFractionDigits: 0 }).format(
    value,
  );
};

export const StaffsPage = () => {
  const [search, setSearch] = useState("");
  const [buildingIds, setBuildingIds] = useState<string[]>([]);
  const [year, setYear] = useState<string>(new Date().getFullYear().toString());

  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<StaffItem | null>(null);

  const [selectedRowIds, setSelectedRowIds] = useState<number[]>([]);
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [createWorkerModalOpen, setCreateWorkerModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"workers" | "paymentHistory">(
    "workers",
  );
  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] =
    useState(false);
  const { buildings } = useUserBuildings();

  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    { minHeight: 400, topOffset: 30 },
  );

  const {
    staffs,
    isLoading,
    loadingMore,
    hasMore,
    error,
    refetch,
    observerRef,
  } = useStaffs({
    size: 20,
    search: search || undefined,
    buildingId: buildingIds.length > 0 ? buildingIds.join(",") : undefined,
    year,
  });

  useEffect(() => {
    refetch();
  }, [search, buildingIds, year, refetch]);

  const config = useMemo<DataTableConfig<StaffItem>>(
    () => ({
      columns: [
        {
          id: "fullName",
          accessor: "fullName",
          label: "Ф.И.О",
          render: (value: any) => <div className="font-medium">{value}</div>,
        },
        {
          id: "phoneNumber",
          accessor: "phoneNumber",
          label: "Телефон",
          render: (value: any) => <div>{formatPhoneDisplay(value)}</div>,
        },
        {
          id: "salary",
          accessor: "salary",
          label: "Маош",
          render: (value: any) => (
            <div className="font-medium">{formatCurrency(value)}</div>
          ),
        },
        {
          id: "totalMade",
          accessor: "totalMade",
          label: "Берилган сумма",
          render: (value: any) => (
            <div className="font-medium text-blue-600">
              {formatCurrency(value)}
            </div>
          ),
        },
        {
          id: "buildings",
          accessor: "buildings",
          label: "Объектлар",
          render: (value: any) => {
            const buildings = value || [];
            if (buildings.length === 0) return "-";

            const firstBuilding = buildings[0];
            const remainingCount = buildings.length - 1;
            const titleText = buildings.map((b: any) => b.name).join(", ");

            return (
              <div className="flex flex-wrap gap-1" title={titleText}>
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 break-words">
                  {firstBuilding.name}
                </span>
                {remainingCount > 0 && (
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 cursor-help">
                    +{remainingCount}
                  </span>
                )}
              </div>
            );
          },
        },
        {
          id: "job",
          accessor: "job",
          label: "Лавозим",
          render: (value: any) => {
            if (!value) return "-";
            return (
              <div className="text-xs font-medium text-gray-800">{value}</div>
            );
          },
        },
      ],
      actions: [
        {
          label: "Тарих",
          icon: <History className="h-4 w-4" />,
          variant: "ghost",
          onClick: (row: StaffItem) => {
            setSelectedStaff(row);
            setHistoryModalOpen(true);
          },
        },
      ],
      enableSelection: true,
      enablePagination: false,
      onRowClick: (row: StaffItem) => {
        setSelectedStaff(row);
        setCreateWorkerModalOpen(true);
      },
    }),
    [],
  );

  const roleMap: Record<string, string> = {
    ADMIN: "Админ",
    PTO: "ПТО инжинер",
    ACCOUNTANT: "Бухгалтер",
    FOREMAN: "Прораб",
    CHIEF: "Бригадир",
    SUPPLIER: "Таъминотчи",
    WAREHOUSEMAN: "Омборчи",
  };

  const paymentHistoryConfig = useMemo<DataTableConfig<StaffItem>>(
    () => ({
      columns: [
        {
          id: "fullName",
          accessor: "fullName",
          label: "Ф.И.О",
          render: (value: any) => <div className="font-medium">{value}</div>,
          footer: () => <div className="font-bold text-[#1a237e]">Жами:</div>,
        },
        {
          id: "job",
          accessor: "job",
          label: "Лавозим",
          render: (value: any, row: StaffItem) => (
            <div>
              {value || row.roles.map((role: any) => roleMap[role]).join(", ")}
            </div>
          ),
        },
        {
          id: "salary",
          accessor: "salary",
          label: "Маош",
          render: (value: any) => (
            <div className="font-medium">{formatCurrency(value)}</div>
          ),
          footer: (data: StaffItem[]) => (
            <div className="font-bold">
              {formatCurrency(
                data.reduce((sum, item) => sum + (item.salary || 0), 0),
              )}
            </div>
          ),
        },
        {
          id: "totalGiven",
          accessor: "totalMade",
          label: "Берилган сумма",
          render: (_: any, row: StaffItem) => {
            const yearlySum =
              (row.january || 0) +
              (row.february || 0) +
              (row.march || 0) +
              (row.april || 0) +
              (row.may || 0) +
              (row.june || 0) +
              (row.july || 0) +
              (row.august || 0) +
              (row.september || 0) +
              (row.october || 0) +
              (row.november || 0) +
              (row.december || 0);

            return (
              <div className="font-medium text-blue-600">
                {formatCurrency(yearlySum)}
              </div>
            );
          },
          footer: (data: StaffItem[]) => {
            const totalSum = data.reduce((sum, item) => {
              return (
                sum +
                (item.january || 0) +
                (item.february || 0) +
                (item.march || 0) +
                (item.april || 0) +
                (item.may || 0) +
                (item.june || 0) +
                (item.july || 0) +
                (item.august || 0) +
                (item.september || 0) +
                (item.october || 0) +
                (item.november || 0) +
                (item.december || 0)
              );
            }, 0);

            return (
              <div className="font-bold text-blue-600">
                {formatCurrency(totalSum)}
              </div>
            );
          },
        },
        {
          id: "january",
          accessor: "january",
          label: "Январь",
          width: 8,
          render: (value: any) => <div>{formatCurrency(value)}</div>,
          footer: (data: StaffItem[]) => (
            <div className="font-bold">
              {formatCurrency(
                data.reduce((sum, item) => sum + (item.january || 0), 0),
              )}
            </div>
          ),
        },
        {
          id: "february",
          accessor: "february",
          label: "Февраль",
          width: 8,
          render: (value: any) => <div>{formatCurrency(value)}</div>,
          footer: (data: StaffItem[]) => (
            <div className="font-bold">
              {formatCurrency(
                data.reduce((sum, item) => sum + (item.february || 0), 0),
              )}
            </div>
          ),
        },
        {
          id: "march",
          accessor: "march",
          label: "Март",
          width: 8,
          render: (value: any) => <div>{formatCurrency(value)}</div>,
          footer: (data: StaffItem[]) => (
            <div className="font-bold">
              {formatCurrency(
                data.reduce((sum, item) => sum + (item.march || 0), 0),
              )}
            </div>
          ),
        },
        {
          id: "april",
          accessor: "april",
          label: "Апрель",
          width: 8,
          render: (value: any) => <div>{formatCurrency(value)}</div>,
          footer: (data: StaffItem[]) => (
            <div className="font-bold">
              {formatCurrency(
                data.reduce((sum, item) => sum + (item.april || 0), 0),
              )}
            </div>
          ),
        },
        {
          id: "may",
          accessor: "may",
          label: "Май",
          width: 8,
          render: (value: any) => <div>{formatCurrency(value)}</div>,
          footer: (data: StaffItem[]) => (
            <div className="font-bold">
              {formatCurrency(
                data.reduce((sum, item) => sum + (item.may || 0), 0),
              )}
            </div>
          ),
        },
        {
          id: "june",
          accessor: "june",
          label: "Июнь",
          width: 8,
          render: (value: any) => <div>{formatCurrency(value)}</div>,
          footer: (data: StaffItem[]) => (
            <div className="font-bold">
              {formatCurrency(
                data.reduce((sum, item) => sum + (item.june || 0), 0),
              )}
            </div>
          ),
        },
        {
          id: "july",
          accessor: "july",
          label: "Июль",
          width: 8,
          render: (value: any) => <div>{formatCurrency(value)}</div>,
          footer: (data: StaffItem[]) => (
            <div className="font-bold">
              {formatCurrency(
                data.reduce((sum, item) => sum + (item.july || 0), 0),
              )}
            </div>
          ),
        },
        {
          id: "august",
          accessor: "august",
          label: "Август",
          width: 8,
          render: (value: any) => <div>{formatCurrency(value)}</div>,
          footer: (data: StaffItem[]) => (
            <div className="font-bold">
              {formatCurrency(
                data.reduce((sum, item) => sum + (item.august || 0), 0),
              )}
            </div>
          ),
        },
        {
          id: "september",
          accessor: "september",
          label: "Сентябрь",
          width: 8,
          render: (value: any) => <div>{formatCurrency(value)}</div>,
          footer: (data: StaffItem[]) => (
            <div className="font-bold">
              {formatCurrency(
                data.reduce((sum, item) => sum + (item.september || 0), 0),
              )}
            </div>
          ),
        },
        {
          id: "october",
          accessor: "october",
          label: "Октябрь",
          width: 8,
          render: (value: any) => <div>{formatCurrency(value)}</div>,
          footer: (data: StaffItem[]) => (
            <div className="font-bold">
              {formatCurrency(
                data.reduce((sum, item) => sum + (item.october || 0), 0),
              )}
            </div>
          ),
        },
        {
          id: "november",
          accessor: "november",
          label: "Ноябрь",
          width: 8,
          render: (value: any) => <div>{formatCurrency(value)}</div>,
          footer: (data: StaffItem[]) => (
            <div className="font-bold">
              {formatCurrency(
                data.reduce((sum, item) => sum + (item.november || 0), 0),
              )}
            </div>
          ),
        },
        {
          id: "december",
          accessor: "december",
          label: "Декабрь",
          width: 8,
          render: (value: any) => <div>{formatCurrency(value)}</div>,
          footer: (data: StaffItem[]) => (
            <div className="font-bold">
              {formatCurrency(
                data.reduce((sum, item) => sum + (item.december || 0), 0),
              )}
            </div>
          ),
        },
      ],
      enableSelection: false,
      enablePagination: false,
    }),
    [],
  );

  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
    storageKey,
  } = useStaffColumns(
    activeTab === "workers" ? config.columns : paymentHistoryConfig.columns,
    activeTab,
  );

  if (error) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gray-50 flex-col gap-4 p-8">
        <div className="rounded-full bg-red-100 p-4">
          <AlertCircle className="w-8 h-8 text-red-600" />
        </div>
        <div className="text-center">
          <h3 className="text-xl font-bold text-gray-900 mb-2">Хатолик!</h3>
          <p className="text-sm text-gray-600 mb-4 max-w-md">
            Маълумотларни юклашда хатолик. Илтимос, қайта уриниб кўринг.
          </p>
          <Button
            onClick={() => refetch()}
            variant="outline"
            className="border-red-200 hover:bg-red-50 text-red-600"
          >
            Қайта юклаш
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col h-full bg-gray-50 overflow-hidden">
      <div ref={filtersRef} className="flex flex-col flex-shrink-0">
        <div className="flex items-center justify-between w-full gap-2 py-4 px-6 bg-white border-b border-gray-200">
          <div className="flex items-center gap-2">
            {activeTab === "workers" && (
              <Button
                className="bg-[#1a237e] hover:bg-[#1a237e]/90 text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:pointer-events-auto"
                onClick={() => setPayModalOpen(true)}
                disabled={selectedRowIds.length === 0 || isLoading}
              >
                Пул бериш ({selectedRowIds.length})
              </Button>
            )}

            <div className="w-[250px]">
              <MultiSelectEditableCombobox
                values={buildingIds}
                options={buildings.map((b) => ({
                  label: b.name,
                  value: String(b.id),
                }))}
                onChange={(vals) => {
                  setBuildingIds(vals);
                }}
                placeholder="Объектлар"
                searchPlaceholder="Излаш..."
                emptyMessage="Объект топилмади"
                allowCustomValue={false}
              />
            </div>
            <Input
              placeholder="Қидириш..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
              }}
              className="w-48 max-w-sm"
            />
            <div className="w-24">
              <Select value={year} onValueChange={setYear}>
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Йил" />
                </SelectTrigger>
                <SelectContent>
                  {Array.from(
                    { length: new Date().getFullYear() - 2024 + 2 },
                    (_, i) => 2024 + i,
                  ).map((y) => (
                    <SelectItem key={y} value={String(y)}>
                      {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setColumnVisibilityDialogOpen(true)}
              className="h-10 flex items-center gap-2"
            >
              <Settings2 size={16} />
              Устунлар
            </Button>
          </div>
          <Button
            onClick={() => {
              setSelectedStaff(null);
              setCreateWorkerModalOpen(true);
            }}
            className="bg-[#635bff] hover:bg-[#7200e0] text-white"
          >
            Ишчи қўшиш
          </Button>
        </div>
        <div className="flex border-b bg-white px-4">
          <button
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "workers"
                ? "border-[#635bff] text-[#635bff]"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
            onClick={() => setActiveTab("workers")}
          >
            Ишчилар
          </button>
          <button
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "paymentHistory"
                ? "border-[#ff9100] text-[#ff9100]"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
            onClick={() => setActiveTab("paymentHistory")}
          >
            Пул тарихи
          </button>
        </div>
      </div>

      <div className="flex-1 bg-white rounded-lg shadow-sm border border-gray-200 relative">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="flex items-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
              <span className="text-sm font-medium text-gray-600">
                Юкланмоқда...
              </span>
            </div>
          </div>
        ) : (
          <div className="overflow-auto" style={{ height: tableHeight }}>
            <DataTable
              data={staffs}
              config={activeTab === "workers" ? config : paymentHistoryConfig}
              selectedRows={selectedRowIds}
              onSelectRow={(id) =>
                setSelectedRowIds((prev) =>
                  prev.includes(id as number)
                    ? prev.filter((i) => i !== id)
                    : [...prev, id as number],
                )
              }
              onSelectAll={(checked) =>
                setSelectedRowIds(
                  checked ? staffs.map((d: StaffItem) => d.id) || [] : [],
                )
              }
              selectAll={
                (staffs.length || 0) > 0 &&
                selectedRowIds.length === (staffs.length || 0)
              }
              visibleColumns={
                visibleColumns.length > 0 ? visibleColumns : undefined
              }
              columnOrder={columnOrder.length > 0 ? columnOrder : undefined}
              onVisibleColumnsChange={onVisibleColumnsChange}
              onColumnOrderChange={onColumnOrderChange}
            />

            {hasMore && !isLoading && staffs.length > 0 && (
              <div
                ref={observerRef}
                className="flex items-center justify-center py-4 min-h-[60px]"
              >
                {loadingMore && (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-[#635bff]" />
                    <span className="text-sm text-gray-600">Юкланмоқда...</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <StaffHistoryModal
        open={historyModalOpen}
        onOpenChange={setHistoryModalOpen}
        staffId={selectedStaff?.id || null}
        staffName={selectedStaff?.fullName}
        staffType={selectedStaff?.type}
      />

      <PayStaffsModal
        open={payModalOpen}
        onOpenChange={setPayModalOpen}
        staffs={
          staffs.filter((s: StaffItem) => selectedRowIds.includes(s.id)) || []
        }
        onSuccess={() => {
          setSelectedRowIds([]);
          refetch();
        }}
      />

      <CreateWorkerDialog
        open={createWorkerModalOpen}
        onOpenChange={setCreateWorkerModalOpen}
        onSuccess={() => refetch()}
        buildings={buildings}
        staff={selectedStaff}
        isEdit={!!selectedStaff}
      />

      {visibleColumns.length > 0 && columnOrder.length > 0 && (
        <ColumnVisibilityDialog
          open={columnVisibilityDialogOpen}
          onOpenChange={setColumnVisibilityDialogOpen}
          columns={
            activeTab === "workers"
              ? config.columns
              : paymentHistoryConfig.columns
          }
          visibleColumns={visibleColumns}
          columnOrder={columnOrder}
          onVisibleColumnsChange={onVisibleColumnsChange}
          onColumnOrderChange={onColumnOrderChange}
          storageKey={storageKey}
        />
      )}
    </div>
  );
};

export default StaffsPage;
