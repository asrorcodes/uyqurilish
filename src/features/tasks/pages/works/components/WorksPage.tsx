import { useState, useMemo } from "react";
import {
  DollarSign,
  Plus,
  Eye,
  ImageIcon,
  Trash2,
  Search,
  Filter,
  Save,
  X,
  ClipboardList,
  CalendarCheck,
  ListChecks,
  Building2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useWorks } from "../hooks/useWorks";
import { useBuildings } from "@/hooks/common/useBuildings";
import { useUnits } from "@/hooks/common/useUnits";
import { useAppToast } from "@/components/common/Toast";
import { EditableCombobox } from "@/components/common/EditableCombobox";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTable } from "@/components/common/DataTable";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { createMoneyRequest } from "../api/moneyRequestApi";
import { uploadWorkImage } from "../api/worksApi";
import type { DataTableColumn, DataTableAction } from "@/components/common/DataTable/types";
import type { WorkItem } from "../types/works";
import ResourcePooling from "@/components/common/ResourcePooling/components/ResourcePooling";

const WorksPage = () => {
  // ======================================
  // STATE
  // ======================================
  const toast = useAppToast();

  const [search, setSearch] = useState("");
  const [selectedBoss, setSelectedBoss] = useState<string>("");
  const [selectedBuilding, setSelectedBuilding] = useState<string>("");
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  
  // Inline editing state
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<Record<number, Partial<WorkItem>>>({});
  const [moneyDialogOpen, setMoneyDialogOpen] = useState(false);
  const [moneyRequestWork, setMoneyRequestWork] = useState<WorkItem | null>(null);
  const [moneyAmount, setMoneyAmount] = useState<string>("");
  const [openWorkTypeModal, setOpenWorkTypeModal] = useState(false);
  const [selectedWorkId, setSelectedWorkId] = useState<number | null>(null);

  // ======================================
  // HOOKS
  // ======================================
  const { works, loading, error, updateWorkItem, deleteWorkItem, refetch } = useWorks({
    page: 0,
    size: 1000,
    search: search || undefined,
    bossId: selectedBoss && selectedBoss !== "all" ? parseInt(selectedBoss) : undefined,
    buildingId: selectedBuilding && selectedBuilding !== "all" ? parseInt(selectedBuilding) : undefined,
    status: selectedStatus && selectedStatus !== "all" ? selectedStatus : undefined,
  });

  const { buildings } = useBuildings();
  const { unit: units } = useUnits();

  // ======================================
  // HELPER FUNCTIONS
  // ======================================

  // Unique bosses ro'yxati
  const uniqueBosses = Array.from(
    new Map(works.map((work) => [work.boosId, { id: work.boosId, name: work.bossName }])).values()
  );

  // Status tanlovi - filter учун
  const statusOptions = [
    { value: "CREATED", label: "Яратилди" },
    { value: "CHECKING", label: "Текширилмоқда" },
    { value: "IN_PROGRESS", label: "Жараёнда" },
    { value: "COMPLETED", label: "Якунланди" },
    { value: "REJECTED", label: "Рад этилди" },
  ];

  // Status tanlovi - edit учун
  const editStatusOptions = [
    { value: "CREATED", label: "Яратилди" },
    { value: "CHECKING", label: "Текширилмоқда" },
    { value: "IN_PROGRESS", label: "Жараёнда" },
    { value: "COMPLETED", label: "Якунланди" },
    { value: "REJECTED", label: "Рад этилди" },
  ];

  // Status label olish
  const getStatusLabel = (status: string) => {
    const statusItem = statusOptions.find((s) => s.value === status);
    return statusItem ? statusItem.label : status;
  };

  // Status rangini olish
  const getStatusColor = (status: string) => {
    switch (status) {
      case "CREATED":
        return "#FFFFFF"; // --status-created
      case "CHECKING":
        return "#4CAF50"; // --status-checking
      case "COMPLETED":
        return "#2196F3"; // --status-completed
      case "REJECTED":
        return "#F44336"; // --status-rejected
      case "IN_PROGRESS":
        return "#9E9E9E"; // --status-in-progress
      default:
        return "#FFFFFF";
    }
  };

  const getStatusTextColor = (status: string) => {
    switch (status) {
      case "CREATED":
        return "#1F2937"; // gray-800 on white
      case "CHECKING":
      case "COMPLETED":
      case "REJECTED":
      case "IN_PROGRESS":
        return "#FFFFFF"; // white text on colored bg
      default:
        return "#1F2937";
    }
  };

  // Qator fon rangi statusga qarab
  const getRowBgByStatus = (status: string) => {
    switch (status) {
      case "CREATED":
        return "bg-gray-50";
      case "CHECKING":
        return "bg-yellow-50";
      case "IN_PROGRESS":
        return "bg-blue-50";
      case "COMPLETED":
        return "bg-green-50";
      case "REJECTED":
        return "bg-red-50";
      default:
        return "";
    }
  };

  // Umumiy narxni hisoblash
  const calculateTotalPrice = (amount: number, unitPrice: number) => {
    return amount * unitPrice;
  };

  // ======================================
  // ACTION HANDLERS
  // ======================================

  const handleCellEdit = (
    id: number | string,
    field: keyof WorkItem,
    value: any
  ) => {
    const numId = typeof id === "string" ? parseInt(id) : id;
    console.log("handleCellEdit", id, field, value);

    setEditingData((prev) => {
      const next = {
        ...prev,
        [numId]: {
          ...(prev[numId] || {}),
          [field]: value,
        },
      } as typeof prev;
      console.log('next', next);
      return next;
    });

    if (!modifiedRows.includes(numId)) {
      setModifiedRows((prev) => [...prev, numId]);
    }
  };

  const handleRowClick = (row: WorkItem) => {
    if (modifiedRows.includes(row.id)) return;
    
    // Qatorni edit mode'ga o'tkazish
    setEditingData((prev) => ({
      ...prev,
      [row.id]: { ...row },
    }));
    setModifiedRows((prev) => [...prev, row.id]);
  };

  const handleSaveRow = async (id: number) => {
    const originalWork = works.find((w) => w.id === id);
    
    if (!originalWork) {
      toast.error("Хатолик", "Маълумот топилмади");
      return;
    }

    // displayData ni handleSaveRow ichida hisoblaymiz (closure'da editingData va works mavjud)
    const edited = editingData[id];
    const mergedData = edited ? { ...originalWork, ...edited } : originalWork;
    
    console.log('edited?.status', edited?.status, 'mergedData.status', mergedData.status, 'originalWork.status', originalWork.status);

    // Status uchun edited dan olamiz, yo'q bo'lsa mergedData dan
    const effectiveStatus = (edited?.status ?? mergedData.status ?? originalWork.status) as any;

    // Validation
    if (!mergedData.bossName?.trim()) {
      toast.error("Xatolik", "Mas'ul shaxs nomi majburiy");
      return;
    }

    if (!mergedData.unitId) {
      toast.error("Хатолик", "Иш бирлигини танланг");
      return;
    }

    if (!mergedData.start) {
      toast.error("Хатолик", "Бошланиш санасини киритинг");
      return;
    }

    if (!mergedData.end) {
      toast.error("Хатолик", "Тугаш санасини киритинг");
      return;
    }

    // Update
    const updateData = {
      workTypeId: mergedData.workTypeId,
      bossName: mergedData.bossName,
      boosId: mergedData.boosId,
      unitId: mergedData.unitId,
      amount: mergedData.amount,
      unitPrice: mergedData.unitPrice,
      status: effectiveStatus,
      requisitionStatus: originalWork.requisitionStatus as any,
      moneyTypeId: mergedData.moneyTypeId,
      requiredWorkId: originalWork.requiredWorkId,
      requisitionId: originalWork.requisitionId,
      start: mergedData.start,
      end: mergedData.end,
      comment: mergedData.comment,
    };
    console.log('updateData', updateData);
    const result = await updateWorkItem(id, updateData);
    if (result.success) {
      toast.success("Муффақиятли", "Иш янгиланди");
      setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
      setEditingData((prev) => {
        const newData = { ...prev };
        delete newData[id];
        return newData;
      });
    } else {
      toast.error("Xatolik", result.error || "Yangilashda xatolik");
    }
  };

  const handleCancelEdit = (id: number) => {
    setEditingData((prev) => {
      const newData = { ...prev };
      delete newData[id];
      return newData;
    });
    setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
  };

  const handleRequestMoney = (work: WorkItem) => {
    setMoneyRequestWork(work);
    setMoneyAmount("");
    setMoneyDialogOpen(true);
  };

  const remainingAmount = useMemo(() => {
    if (!moneyRequestWork) return 0;
    if (moneyRequestWork.finance) return moneyRequestWork.finance.rest || 0;
    const total = moneyRequestWork.amount * moneyRequestWork.unitPrice;
    return Math.max(total, 0);
  }, [moneyRequestWork]);

  const submitMoneyRequest = async () => {
    if (!moneyRequestWork) return;
    const amountNum = Number(moneyAmount);
    if (!amountNum || amountNum <= 0) {
      toast.error("Хатолик", "Сумма киритинг");
      return;
    }
    try {
      await createMoneyRequest(
        moneyRequestWork.requisitionId,
        moneyRequestWork.id,
        { amount: amountNum, moneyTypeId: moneyRequestWork.moneyTypeId || 1 }
      );
      toast.success("Муваффақиятли", "Пул сўрови юборилди");
      await refetch();
      setMoneyDialogOpen(false);
    } catch (e: any) {
      const msg = e?.response?.data?.message || e.message || "Сўров юборишда хатолик";
      toast.error("Хатолик", msg);
    }
  };

  const handleAttachResource = (work: WorkItem) => {
    setSelectedWorkId(work.id);
    setOpenWorkTypeModal(true);
  };

  const handleViewReport = (work: WorkItem) => {
    console.log("Hisobotni ko'rish:", work.id);
    // TODO: Hisobot ko'rish funksiyasini qo'shish kerak
  };

  const handleUploadImage = (work: WorkItem) => {
    // Yashirin file input yaratish
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.style.display = "none";
    
    input.onchange = async (e: Event) => {
      const target = e.target as HTMLInputElement;
      const file = target.files?.[0];
      
      if (file) {
        try {
          await uploadWorkImage(work.id, file);
          toast.success("Муваффақиятли", "Расм юкланди!");
          await refetch(); // Ma'lumotlarni yangilash
        } catch (error: any) {
          console.error("Rasm yuklash xatosi:", error);
          const errorMessage = error?.response?.data?.message || error.message || "Расм юклашда хатолик юз берди";
          toast.error("Хатолик", errorMessage);
        }
      }
      
      // Cleanup
      document.body.removeChild(input);
    };
    
    // Inputni DOM ga qo'shish va click qilish
    document.body.appendChild(input);
    input.click();
  };

  const handleDelete = async (work: WorkItem) => {
    if (window.confirm("Ишни ўчиришни хоҳлайсизми?")) {
      const result = await deleteWorkItem(work.id);
      if (result.success) {
        alert("Иш муваффақиятли ўчирилди");
      } else {
        alert("Xatolik: " + result.error);
      }
    }
  };

  // ======================================
  // UNIT & STATUS OPTIONS
  // ======================================

  const unitOptions = units.map((u: any) => ({
    label: `${u.code}${u.name ? ` - ${u.name}` : ""}`,
    value: String(u.id),
  }));

  const statusOptionsForEdit = editStatusOptions.map((s) => ({
    label: s.label,
    value: s.value,
  }));

  // Get display data with edits
  const displayData = works.map((work) => {
    const edited = editingData[work.id];
    return edited ? { ...work, ...edited } : work;
  });

  // ======================================
  // TABLE CONFIGURATION
  // ======================================

  const columns: DataTableColumn<WorkItem>[] = useMemo(
    () => [
      {
        id: "workType",
        label: "Иш тури",
        accessor: "workType",
        width: 25,
        // Read-only
      },
      {
        id: "bossName",
        label: "Масъул шахс",
        accessor: "bossName",
        width: 10,
        editable: true,
      },
      {
        id: "building",
        label: "Объект",
        accessor: "buildingName",
        width: 10,
        // Read-only
        render: (_, row) => (
          <div className="px-2 py-1">
            <div className="font-medium">{row.buildingName}</div>
          </div>
        ),
      },
      {
        id: "unit",
        label: "Иш бирлиги",
        accessor: "unit",
        width: 10,
        editable: true,
        render: (_, row) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <EditableCombobox
                value={String(editingData[row.id]?.unitId || row.unitId || "")}
                options={unitOptions}
                onChange={(newValue) => {
                  const unit: any = units.find((u: any) => String(u.id) === newValue);
                  if (unit) {
                    handleCellEdit(row.id, "unitId", unit.id);
                    handleCellEdit(row.id, "unit", unit.name);
                  }
                }}
                placeholder="Иш бирлигини танланг"
                searchPlaceholder="Қидириш..."
              />
            );
          }

          return <span className="px-2 py-1">{row.unit || "-"}</span>;
        },
      },
      {
        id: "amount",
        label: "Иш миқдори",
        accessor: "amount",
        width: 10,
        // Read-only
        render: (value) => (
          <div className="px-2 py-1 text-right" title={value.toLocaleString()}>{value}</div>
        ),
      },
      {
        id: "unitPrice",
        label: "Бирлик нарх",
        accessor: "unitPrice",
        width: 10,
        // Read-only
        render: (value, row) => (
          <div className="px-2 py-1 text-right" title={value.toLocaleString()}>
            {value.toLocaleString()} {row.moneyType}
          </div>
        ),
      },
      {
        id: "totalPrice",
        label: "Умумий нарх",
        accessor: "amount",
        width: 10,
        // Read-only
        render: (_, row) => (
          <div className="px-2 py-1 text-right font-medium" title={calculateTotalPrice(row.amount, row.unitPrice).toLocaleString()}>
            {calculateTotalPrice(row.amount, row.unitPrice).toLocaleString()}{" "}
            {row.moneyType}
          </div>
        ),
      },
      {
        id: "givenAmount",
        label: "Берилган сумма",
        accessor: "amount",
        width: 10,
        // Read-only
        render: (_, row) => (
          <div className="px-2 py-1 text-right" title={(row.finance?.made || 0).toLocaleString()}>
            {(row.finance?.made || 0).toLocaleString()} {row.moneyType}
          </div>
        ),
      },
      {
        id: "toGiveAmount",
        label: "Bериладиган сумма",
        accessor: "amount",
        width: 10,
        // Read-only
        render: (_, row) => (
          <div className="px-2 py-1 text-right" title={calculateTotalPrice(row.amount, row.unitPrice).toLocaleString()}>
            {calculateTotalPrice(row.amount, row.unitPrice).toLocaleString()}{" "}
            {row.moneyType}
          </div>
        ),
      },
      {
        id: "status",
        label: "Ҳолати",
        accessor: "status",
        width: 10,
        editable: true,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <EditableCombobox
                value={String(editingData[row.id]?.status || row.status || "")}
                options={statusOptionsForEdit}
                onChange={(newValue) => {
                  handleCellEdit(row.id, "status", newValue);
                }}
                placeholder="Ҳолат танланг"
                searchPlaceholder="Қидириш..."
              />
            );
          }

          return (
            <div className="px-2 py-1">
              <span
                className={"inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"}
                style={{
                  backgroundColor: getStatusColor(value as string),
                  color: getStatusTextColor(value as string),
                  border: "1px solid rgba(0,0,0,0.06)",
                }}
              >
                {getStatusLabel(value as string)}
              </span>
            </div>
          );
        },
      },
      {
        id: "start",
        label: "Бошланиш санаси",
        accessor: "start",
        width: 8,
        editable: true,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <input
                type="date"
                value={editingData[row.id]?.start || row.start || ""}
                onChange={(e) => handleCellEdit(row.id, "start", e.target.value)}
                className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
              />
            );
          }

          return <span className="px-2 py-1">{value}</span>;
        },
      },
      {
        id: "end",
        label: "Тугаш санаси",
        accessor: "end",
        width: 8,
        editable: true,
        render: (value, row) => {
          const isEditing = modifiedRows.includes(row.id);

          if (isEditing) {
            return (
              <input
                type="date"
                value={editingData[row.id]?.end || row.end || ""}
                onChange={(e) => handleCellEdit(row.id, "end", e.target.value)}
                className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
              />
            );
          }

          return <span className="px-2 py-1">{value}</span>;
        },
      },
    ],
    [modifiedRows, editingData, units, editStatusOptions]
  );

  const actions: DataTableAction<WorkItem>[] = useMemo(
    () => [
      {
        label: "Сақлаш",
        icon: <Save size={18} />,
        onClick: (row) => handleSaveRow(row.id),
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: "Бекор қилиш",
        icon: <X size={18} />,
        onClick: (row) => handleCancelEdit(row.id),
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: "Пул сўраш",
        icon: <DollarSign size={18} />,
        onClick: handleRequestMoney,
        show: (row) => !modifiedRows.includes(row.id),
      },
      {
        label: "Ресурс бириктириш",
        icon: <Plus size={18} />,
        onClick: handleAttachResource,
        show: (row) => !modifiedRows.includes(row.id),
      },
      {
        label: "Иш ҳисоботини кўриш",
        icon: <Eye size={18} />,
        onClick: handleViewReport,
        show: (row) => !modifiedRows.includes(row.id),
      },
      {
        label: "Расм юклаш",
        icon: <ImageIcon size={18} />,
        onClick: handleUploadImage,
        show: (row) => !modifiedRows.includes(row.id),
      },
      {
        label: "Ўчириш",
        icon: <Trash2 size={18} className="text-red-500" />,
        onClick: handleDelete,
        show: (row) => !modifiedRows.includes(row.id),
      },
    ],
    [modifiedRows]
  );

  // ======================================
  // RENDER
  // ======================================

  return (
    <div className="">
      <div className="bg-white rounded-lg shadow-sm">
      <div className="w-fit ms-4 mt-4 bg-white rounded-lg shadow-sm border p-2">
          <div className="flex space-x-4 rounded-md w-fit">
            <button className="flex items-center gap-2 py-1 px-5 text-white font-bold bg-blue-600 rounded-md">
              <ClipboardList size={18} />
              Ишлар
            </button>

            <button className="gap-2 py-1 px-5 text-gray-700 hover:bg-gray-100 rounded-md">
              <Link to={"/tasks/work-plan"} className="flex items-center font-bold">
                <CalendarCheck size={18} />
                Ишлар режаси
              </Link>
            </button>

            <button className="gap-2 py-1 px-5 text-gray-700 hover:bg-gray-100 rounded-md">
              <Link to={"/tasks/work-types"} className="flex items-center font-bold">
                <ListChecks size={18} />
                Иш турлари рўйхати
              </Link>
            </button>

            <button className="gap-2 py-1 px-5 text-gray-700 hover:bg-gray-100 rounded-md">
              <Link to={"/tasks/work-categories"} className="flex items-center font-bold">
                <Building2 size={18} />
                Иш бўлимлари
              </Link>
            </button>
          </div>
        </div>
        {/* Header va Filterlar birgalikda */}
        <div className="px-6 py-4 border-b ">
          <div className="flex items-center gap-4">
            {/* Sarlavha */}
            <div className="flex-shrink-0">
              <h1 className="text-xl font-semibold">Ишлар</h1>
            </div>


            {/* Қидирув - каттароқ */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
              <Input
                placeholder="Қидириш..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Filterlar - kichikroq */}
            <div className="flex items-center gap-2 flex-shrink-0">
              {/* Масъул шахс */}
              <Select value={selectedBoss} onValueChange={setSelectedBoss}>
                <SelectTrigger className="w-[160px] h-9">
                  <div className="flex items-center gap-1.5">
                    <Filter size={14} />
                    <SelectValue placeholder="Масъул шахс" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Барчаси</SelectItem>
                  {uniqueBosses.map((boss) => (
                    <SelectItem key={boss.id} value={String(boss.id)}>
                      {boss.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Объект */}
              <Select value={selectedBuilding} onValueChange={setSelectedBuilding}>
                <SelectTrigger className="w-[160px] h-9">
                  <div className="flex items-center gap-1.5">
                    <Filter size={14} />
                    <SelectValue placeholder="Объект" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Барчаси</SelectItem>
                  {buildings.map((building) => (
                    <SelectItem key={building.id} value={String(building.id)}>
                      {building.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Ҳолат */}
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger className="w-[160px] h-9">
                  <div className="flex items-center gap-1.5">
                    <Filter size={14} />
                    <SelectValue placeholder="Ҳолати" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Барчаси</SelectItem>
                  {statusOptions.map((status) => (
                    <SelectItem key={status.value} value={status.value}>
                      {status.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="p-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-6">
              {/* Loading Spinner */}
              <div className="relative">
                <div className="w-16 h-16 border-4 border-gray-200 border-t-blue-600 rounded-full animate-spin"></div>
              </div>
              
              {/* Loading Text */}
              <div className="text-center space-y-2">
                <p className="text-lg font-semibold text-gray-700">Юкланмоқда...</p>
              </div>

              {/* Skeleton placeholders */}
              <div className="w-full max-w-4xl space-y-3 mt-8">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto">
                  <X size={32} className="text-red-600" />
                </div>
                <div>
                  <p className="text-lg font-semibold text-gray-900">Хатолик юз берди</p>
                  <p className="text-sm text-red-600 mt-2">{error}</p>
                </div>
              </div>
            </div>
          ) : (
            <>
              <DataTable
                data={displayData}
                config={{
                  columns,
                  actions,
                  enablePagination: false,
                  emptyMessage: "Маълумот топилмади",
                  onRowClick: handleRowClick,
                  rowClassName: (row) =>
                    modifiedRows.includes(row.id)
                      ? ""
                      : getRowBgByStatus(row.status as string),
                }}
                onCellEdit={handleCellEdit}
                modifiedRows={modifiedRows}
                storageKey="works-table-widths"
              />
              {works.length > 0 && (
                <div className="mt-4 px-2">
                  <p className="text-sm text-gray-600">
                    Жами: <span className="font-semibold">{works.length}</span> та иш
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      {/* Money Request Dialog */}
      <Dialog open={moneyDialogOpen} onOpenChange={setMoneyDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Пул сўраш</DialogTitle>
          </DialogHeader>
          {moneyRequestWork && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="text-gray-600">Объект:</div>
                <div className="text-right font-medium">{moneyRequestWork.buildingName}</div>
                <div className="text-gray-600">Умумий нарх:</div>
                <div className="text-right">{(moneyRequestWork.amount * moneyRequestWork.unitPrice).toLocaleString()} {moneyRequestWork.moneyType}</div>
                <div className="text-gray-600">Берилган сумма:</div>
                <div className="text-right text-green-600">{(moneyRequestWork.finance?.made || 0).toLocaleString()} {moneyRequestWork.moneyType}</div>
                <div className="text-gray-600">Бериладиган сумма:</div>
                <div className="text-right text-blue-600 font-semibold">{remainingAmount.toLocaleString()} {moneyRequestWork.moneyType}</div>
              </div>
              <div className="space-y-1">
                <label className="text-sm text-gray-700">Пул миқдори ({moneyRequestWork.moneyType})</label>
                <input value={moneyAmount} onChange={(e) => setMoneyAmount(e.target.value)} placeholder="Сумма киритинг" className="w-full h-10 border rounded px-3" />
              </div>
              <div className="flex items-center gap-2">
                {[25,50,100].map((p)=> (
                  <button key={p} onClick={()=> setMoneyAmount(String(Math.floor(remainingAmount * p / 100)))} className="flex-1 h-9 border rounded text-sm hover:bg-gray-50">{p}%</button>
                ))}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={()=> setMoneyDialogOpen(false)}>Бекор қилиш</Button>
            <Button onClick={submitMoneyRequest}>Сақлаш</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ResourcePooling
        open={openWorkTypeModal}
        onOpenChange={(open) => {
          setOpenWorkTypeModal(open);
          if (!open) {
            setSelectedWorkId(null);
          }
        }}
        requiredWorkId={selectedWorkId || undefined}
        onSave={() => {
          // Hozircha faqat yopib qo'yamiz; kerak bo'lsa shu yerda refresh qilish mumkin
          setOpenWorkTypeModal(false);
        }}
      />
    </div>
  );
};

export default WorksPage;

