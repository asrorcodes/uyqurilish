import { useState, useMemo } from "react";
import { History, Loader2, AlertCircle } from "lucide-react";
import { DataTable } from "@/components/common/DataTable";
import { useStaffs } from "../hooks/useStaffs";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import type { DataTableConfig } from "@/components/common/DataTable/types";
import type { StaffItem } from "../types";
import { Button } from "@/components/ui/button";
import { useAppToast } from "@/components/common/Toast";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StaffHistoryModal } from "./StaffHistoryModal";

const getRoleNameUz = (role: string): string => {
  const roleMap: Record<string, string> = {
    ADMIN: "Админ",
    PTO: "ПТО",
    ACCOUNTANT: "Бухгалтер",
    FOREMAN: "Прораб",
    SUPPLIER: "Таъминотчи",
    CHIEF: "Бригадир",
    WAREHOUSEMAN: "Омборчи",
  };
  return roleMap[role.toUpperCase()] || role;
};

const getStatusNameUz = (status: string): string => {
  const statusMap: Record<string, string> = {
    ACTIVE: "Фаол",
    INACTIVE: "Нофаол",
  };
  return statusMap[status.toUpperCase()] || status;
};

const formatCurrency = (value: number | undefined | null) => {
  if (value == null) return "0 UZS";
  return (
    new Intl.NumberFormat("uz-UZ", { maximumFractionDigits: 0 }).format(value) +
    " UZS"
  );
};

export const StaffsPage = () => {
  const [page, setPage] = useState(0);
  const [size, _setSize] = useState(15);
  const [search, setSearch] = useState("");
  const [buildingId, setBuildingId] = useState<string>("all");

  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<StaffItem | null>(null);

  const toast = useAppToast();

  const { buildings } = useUserBuildings();

  const { data, isLoading, error, refetch } = useStaffs({
    page,
    size,
    search: search || undefined,
    buildingId: buildingId !== "all" ? buildingId : undefined,
  });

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
          render: (value: any) => <div>{value}</div>,
        },
        {
          id: "password",
          accessor: "password",
          label: "Парол",
          render: (value: any) => <div>{value || "-"}</div>,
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
          id: "roles",
          accessor: "roles",
          label: "Роллар",
          render: (value: any) => {
            const roles = value || [];
            if (roles.length === 0) return "-";
            return (
              <div className="flex flex-wrap gap-1">
                {roles.map((r: string) => (
                  <span
                    key={r}
                    className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
                  >
                    {getRoleNameUz(r)}
                  </span>
                ))}
              </div>
            );
          },
        },
        {
          id: "status",
          accessor: "status",
          label: "Статус",
          render: (value: any) => {
            const status = value || "";
            const isError = status === "INACTIVE";
            return (
              <span
                className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${isError ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"}`}
              >
                {getStatusNameUz(status)}
              </span>
            );
          },
        },
        {
          id: "comment",
          accessor: "comment",
          label: "Изоҳ",
          render: (value: any) => (
            <div className="truncate max-w-[200px]" title={value}>
              {value || "-"}
            </div>
          ),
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
    }),
    [toast],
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
    <div className="w-full flex flex-col h-full bg-gray-50 pb-20 overflow-hidden">
      <div className="flex-shrink-0 flex items-center justify-between w-full gap-2 py-4 px-6 bg-white border-b border-gray-200">
        <div className="flex items-center gap-2">
          <Select
            value={buildingId}
            onValueChange={(val) => {
              setBuildingId(val);
              setPage(0);
            }}
          >
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Объектни танланг" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Барча объектлар</SelectItem>
              {buildings.map((b) => (
                <SelectItem key={b.id} value={String(b.id)}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            placeholder="Қидириш..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            className="w-64 max-w-sm"
          />
        </div>
      </div>

      <div className="flex-1 overflow-auto bg-white m-6 rounded-lg shadow-sm border border-gray-200">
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
          <DataTable data={data?.data || []} config={config} />
        )}
      </div>

      {/* Pagination wrapper if needed (common pattern in this project is handled via custom Pagination component, but we will skip it for now unless needed or add simplistic one) */}
      <div className="flex justify-between items-center px-6 mt-[-10px]">
        <div className="text-sm text-gray-500"></div>
      </div>

      <StaffHistoryModal
        open={historyModalOpen}
        onOpenChange={setHistoryModalOpen}
        staffId={selectedStaff?.id || null}
        staffName={selectedStaff?.fullName}
      />
    </div>
  );
};
