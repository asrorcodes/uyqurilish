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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTable } from "@/components/common/DataTable";
import type {
  DataTableColumn,
  DataTableAction,
} from "@/components/common/DataTable/types";
import type { WorkItem } from "../types/works";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogHeader,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { createMoneyRequest } from "../api/moneyRequestApi";
import { uploadWorkImage, attachResourcesToWork } from "../api/worksApi";
import WorkOrderResourcePooling from "./WorkOrderResourcePooling";
import type { WorkOrderResourceItem } from "../types/works";
import { Download, Printer } from "lucide-react";
import { api } from "@/shared/lib/axios";

const WorksPage = () => {
  const toast = useAppToast();
  const [search, setSearch] = useState("");
  const [selectedBoss, setSelectedBoss] = useState<string>("");
  const [selectedBuilding, setSelectedBuilding] = useState<string>("");
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const [moneyDialogOpen, setMoneyDialogOpen] = useState(false);
  const [moneyRequestWork, setMoneyRequestWork] = useState<WorkItem | null>(
    null
  );
  const [moneyAmount, setMoneyAmount] = useState<string>("");
  const [resourceDialogOpen, setResourceDialogOpen] = useState(false);
  const [resourceDialogKey, setResourceDialogKey] = useState(0);
  const [selectedWorkForResource, setSelectedWorkForResource] =
    useState<WorkItem | null>(null);

  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<
    Record<number, Partial<WorkItem>>
  >({});

  const { works, loading, error, updateWorkItem, deleteWorkItem, refetch } =
    useWorks({
      page: 0,
      size: 1000,
      search: search || undefined,
      bossId:
        selectedBoss && selectedBoss !== "all"
          ? parseInt(selectedBoss)
          : undefined,
      buildingId:
        selectedBuilding && selectedBuilding !== "all"
          ? parseInt(selectedBuilding)
          : undefined,
      status:
        selectedStatus && selectedStatus !== "all" ? selectedStatus : undefined,
    });

  const { buildings } = useBuildings();
  const { unit: units } = useUnits();

  const uniqueBosses = Array.from(
    new Map(
      works.map((work) => [
        work.boosId,
        { id: work.boosId, name: work.bossName },
      ])
    ).values()
  );

  const statusOptions = [
    { value: "CREATED", label: "Яратилди" },
    { value: "IN_PROGRESS", label: "Жараёнда" },
    { value: "CHECKING", label: "Текширилмоқда" },
    { value: "COMPLETED", label: "Якунланди" },
    { value: "APPROVED", label: "Тасдиқланди" },
    { value: "REJECTED", label: "Рад этилди" },
  ];

  const editStatusOptions = statusOptions;

  const getStatusLabel = (status: string) => {
    const statusItem = statusOptions.find((s) => s.value === status);
    return statusItem ? statusItem.label : status;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "CREATED":
        return "bg-white text-black";
      case "IN_PROGRESS":
        return "bg-[#9E9E9E] text-black";
      case "CHECKING":
        return "bg-[#FF9800] text-white";
      case "COMPLETED":
        return "bg-[#2196F3] text-white";
      case "APPROVED":
        return "bg-[#4CAF50] text-white";
      case "REJECTED":
        return "bg-[#F44336] text-white";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const calculateTotalPrice = (amount: number, unitPrice: number) => {
    return amount * unitPrice;
  };

  const handleCellEdit = (
    id: number | string,
    field: keyof WorkItem,
    value: any
  ) => {
    const numId = typeof id === "string" ? parseInt(id) : id;
 
    setEditingData((prev) => ({
      ...prev,
      [numId]: {
        ...(prev[numId] || {}),
        [field]: value,
      },
    }));

    if (!modifiedRows.includes(numId)) {
      setModifiedRows((prev) => [...prev, numId]);
    }
  };

  const handleRowClick = (row: WorkItem) => {
    if (modifiedRows.includes(row.id)) {
      return;
    }

    setEditingData((prev) => ({
      ...prev,
      [row.id]: { ...row },
    }));
    setModifiedRows((prev) => [...prev, row.id]);
  };

  const handleSaveRow = async (id: number) => {
    const editedData = editingData[id];
    const originalWork = works.find((w) => w.id === id);

    if (!editedData || !originalWork) {
      toast.error("Хатолик", "Ўзгаришлар топилмади");
      return;
    }
 
    const mergedData = { ...originalWork, ...editedData };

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

    const updateData = {
      workTypeId: mergedData.workTypeId,
      bossName: mergedData.bossName,
      boosId: mergedData.boosId,
      unitId: mergedData.unitId,
      amount: mergedData.amount,
      unitPrice: mergedData.unitPrice,
      status: mergedData.status,
      requisitionStatus: originalWork.requisitionStatus,
      moneyTypeId: mergedData.moneyTypeId,
      requiredWorkId: originalWork.requiredWorkId,
      requisitionId: originalWork.requisitionId,
      start: mergedData.start,
      end: mergedData.end,
      comment: mergedData.comment,
    };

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
      const msg =
        e?.response?.data?.message || e.message || "Сўров юборишда хатолик";
      toast.error("Хатолик", msg);
    }
  };

  const handleAttachResource = (work: WorkItem) => {
    setSelectedWorkForResource(work);
    setResourceDialogKey((k) => k + 1);
    setResourceDialogOpen(true);
  };

  const handleSaveResources = async (payload: {
    materials: WorkOrderResourceItem[];
    instruments: WorkOrderResourceItem[];
    techniques: WorkOrderResourceItem[];
  }) => {
    if (!selectedWorkForResource) return;

    try {
      const allResources = [
        ...payload.materials,
        ...payload.instruments,
        ...payload.techniques,
      ];

      const resourcesToSend = allResources
        .filter((item) => (item.amount || 0) > 0)
        .map((item) => ({
          resourceTypeId: item.resourceTypeId,
          unitPrice: item.price || 0,
          amount: item.amount || 0,
          moneyTypeId: item.moneyTypeId,
          workOrderId: selectedWorkForResource.id,
        }));

      if (resourcesToSend.length === 0) {
        toast.error(
          "Хатолик",
          "Камида битта ресурс танлаш ва миқдорни киритиш керак"
        );
        return;
      }

      await attachResourcesToWork(resourcesToSend);
      toast.success("Муваффақиятли", "Ресурслар бириктирилди");
      await refetch();
      setResourceDialogOpen(false);
      setSelectedWorkForResource(null);
    } catch (error: any) {
      console.error("Resurs biriktirish xatosi:", error);
      const errorMessage =
        error?.response?.data?.message ||
        error.message ||
        "Ресурсларни бириктиришда хатолик юз берди";
      toast.error("Хатолик", errorMessage);
    }
  };

  const handleUploadImage = (work: WorkItem) => {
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
          await refetch();
        } catch (error: any) {
          console.error("Rasm yuklash xatosi:", error);
          const errorMessage =
            error?.response?.data?.message ||
            error.message ||
            "Расм юклашда хатолик юз берди";
          toast.error("Хатолик", errorMessage);
        }
      }

      document.body.removeChild(input);
    };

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

  const unitOptions = units.map((u: any) => ({
    label: `${u.code}${u.name ? ` - ${u.name}` : ""}`,
    value: String(u.id),
  }));

  const statusOptionsForEdit = editStatusOptions.map((s) => ({
    label: s.label,
    value: s.value,
  }));

  const displayData = works.map((work) => {
    const edited = editingData[work.id];
    return edited ? { ...work, ...edited } : work;
  });

  const columns: DataTableColumn<WorkItem>[] = useMemo(
    () => [
      {
        id: "workType",
        label: "Иш тури",
        accessor: "workType",
        width: 25,
      },
      {
        id: "bossName",
        label: "Масъул шахс",
        accessor: "bossName",
        width: 10,
      },
      {
        id: "building",
        label: "Объект",
        accessor: "buildingName",
        width: 10,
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
                  const unit: any = units.find(
                    (u: any) => String(u.id) === newValue
                  );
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
        render: (value) => (
          <div className="px-2 py-1 text-right" title={value.toLocaleString()}>
            {value}
          </div>
        ),
      },
      {
        id: "unitPrice",
        label: "Бирлик нарх",
        accessor: "unitPrice",
        width: 10,
        render: (value) => (
          <div className="px-2 py-1 text-right" title={value.toLocaleString()}>
            {value.toLocaleString()}
          </div>
        ),
      },
      {
        id: "totalPrice",
        label: "Умумий нарх",
        accessor: "amount",
        width: 10,
        render: (_, row) => (
          <div
            className="px-2 py-1 text-right font-medium"
            title={calculateTotalPrice(
              row.amount,
              row.unitPrice
            ).toLocaleString()}
          >
            {calculateTotalPrice(row.amount, row.unitPrice).toLocaleString()}
          </div>
        ),
      },
      {
        id: "givenAmount",
        label: "Берилган сумма",
        accessor: "amount",
        width: 10,
        render: (_, row) => (
          <div className="px-2 py-1 text-right" title="0">
            {row.finance?.made?.toLocaleString() || 0}
          </div>
        ),
      },
      {
        id: "toGiveAmount",
        label: "Bериладиган сумма",
        accessor: "amount",
        width: 10,
        render: (_, row) => (
          <div
            className="px-2 py-1 text-right"
            title={calculateTotalPrice(
              row.amount,
              row.unitPrice
            ).toLocaleString()}
          >
            {calculateTotalPrice(row.amount, row.unitPrice).toLocaleString()}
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
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                  value as string
                )}`}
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
                onChange={(e) =>
                  handleCellEdit(row.id, "start", e.target.value)
                }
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
        icon: <Save size={18} className="text-green-600" />,
        onClick: (row) => handleSaveRow(row.id),
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: "Бекор қилиш",
        icon: <X size={18} className="text-red-600" />,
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
        onClick: (row) => handleViewReport(row),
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

  const [reportOpen, setReportOpen] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportData, setReportData] = useState<any | null>(null);
  const [reportWorkOrderId, setReportWorkOrderId] = useState<number | null>(
    null
  );

  const [reportBossInfo, setReportBossInfo] = useState<WorkItem | null>(null);

  const handleViewReport = async (row: WorkItem) => {
    try {
      setReportLoading(true);
      setReportOpen(true);
      setReportWorkOrderId(row.id);
      setReportBossInfo(row);
      const res = await api.get(`/reports/works/chiefs/${row.boosId}`, {
        params: { workOrderId: row.id },
      });
      setReportData(res.data?.data || null);
    } catch (e) {
      setReportData(null);
      toast.error("Xatolik", "Hisobot yuklashda xatolik");
    } finally {
      setReportLoading(false);
    }
  };

  const getReportHTML = (data: any, workOrderId: number) => {
    const formatCurrency = (amount: number, currency: string) =>
      `${(amount || 0).toLocaleString("uz-UZ")} ${currency || ""}`;
    const formatDate = (dateString: string) => {
      if (!dateString) return "";
      const d = new Date(dateString);
      if (isNaN(d.getTime())) return dateString;
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const year = d.getFullYear();
      return `${day}-${month} ${year}`;
    };
    const formatDateFull = (dateString: string) => {
      if (!dateString) return "";
      const d = new Date(dateString);
      if (isNaN(d.getTime())) return dateString;
      return d.toLocaleDateString("uz-UZ", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    };

    const bossName = reportBossInfo?.bossName || "";
    const currentDate = new Date();
    const dateStr = currentDate.toLocaleDateString("uz-UZ", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
    const timeStr = currentDate.toLocaleTimeString("uz-UZ", {
      hour: "2-digit",
      minute: "2-digit",
    });

    return `<!DOCTYPE html><html lang="uz"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width, initial-scale=1.0"/>
      <title>Masul Shaxs Hisoboti - ${bossName}</title>
      <style>
        @page { size: A4; margin: 15mm; }
        body { font-family: 'Times New Roman', Times, serif; font-size: 11pt; line-height: 1.4; color: #000; background: #fff; }
        .page { width: 210mm; min-height: 297mm; padding: 5mm; margin: 0 auto; background: #fff; }
        .header-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; font-size: 9pt; }
        .header-title { text-align: center; margin-bottom: 15px; }
        .header-title h1 { font-size: 16pt; font-weight: bold; margin-bottom: 5px; }
        .header-title .subtitle { font-size: 12pt; font-weight: bold; }
        .company-name { font-size: 14pt; font-weight: bold; text-align: center; margin-bottom: 10px; }
        .person-info { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 15px; font-size: 10pt; }
        .person-info-item { display: flex; gap: 5px; }
        .person-info-label { font-weight: bold; min-width: 120px; }
        .naryad-header { font-size: 12pt; font-weight: bold; margin: 15px 0 10px 0; }
        .section { margin-bottom: 18px; page-break-inside: avoid; }
        .section-title { font-size: 12pt; font-weight: bold; margin-bottom: 8px; padding: 5px 0; border-bottom: 1px solid #333; }
        table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 10pt; }
        table th, table td { border: 1px solid #000; padding: 5px 6px; text-align: left; vertical-align: top; }
        table th { background: #f0f0f0; text-align: center; font-weight: bold; }
        td.number { text-align: center; width: 30px; }
        td.amount, td.price, td.total { text-align: right; white-space: nowrap; }
        .total-row { background: #f5f5f5; font-weight: bold; }
        .total-summary { margin-top: 10px; font-size: 11pt; font-weight: bold; }
        .signatures { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-top: 30px; page-break-inside: avoid; break-inside: avoid-page; }
        .signature-box { border: 1px solid #000; padding: 10px; min-height: 80px; text-align: center; page-break-inside: avoid; break-inside: avoid-page; }
        .signature-label { font-size: 9pt; margin-bottom: 5px; font-weight: bold; }
        .signature-line { border-top: 1px solid #000; margin-top: 40px; padding-top: 5px; font-size: 9pt; }
        .images-section { margin-top: 20px; }
        .images-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 10px 0; }
        .image-item { border: 1px solid #ccc; padding: 5px; text-align: center; }
        .image-item img { max-width: 100%; height: auto; max-height: 250px; object-fit: cover; }
        .footer { margin-top: 20px; padding-top: 10px; border-top: 1px solid #ccc; font-size: 9pt; text-align: right; }
        @media print { .no-print { display:none } }
      </style></head>
      <body><div class="page">
        <div class="header-top">
          <div>${dateStr}, ${timeStr}</div>
        </div>
        <div class="company-name">QURILISH INVEST</div>
        <div class="header-title">
          <div class="subtitle">Masul Shaxs Hisoboti - ${bossName}</div>
        </div>
        <div class="person-info">
          <div class="person-info-item"><span class="person-info-label">Участка бошлиги:</span><span>__________________________</span></div>
          <div class="person-info-item"><span class="person-info-label">Прораб:</span><span>__________________________</span></div>
          <div class="person-info-item"><span class="person-info-label">Склад:</span><span>__________________________</span></div>
          <div class="person-info-item"><span class="person-info-label">Бригадир: (Ф.И.Ш.)</span><span>${bossName}</span></div>
          <div class="person-info-item"><span class="person-info-label">Бригадир касби:</span><span>__________________________</span></div>
          <div class="person-info-item"><span class="person-info-label">Бригадир теле номери:</span><span>__________________________</span></div>
        </div>
        <div class="naryad-header">Наряд № ${String(workOrderId).padStart(
          3,
          "0"
        )}</div>
        ${
          data.works && data.works.length
            ? `
          <div class="section">
            <table><thead><tr><th style="width:30px;">№</th><th>Иш тури</th><th>Бирлиги</th><th>Хажми</th><th>Нархи</th><th>Суммаси</th></tr></thead><tbody>
              ${data.works
                .map(
                  (w: any, i: number) => `
                <tr><td class="number">${i + 1}</td><td>${
                    w.name
                  }</td><td style="text-align:center;">${
                    w.unit
                  }</td><td class="amount">${
                    w.amount
                  }</td><td class="price">${formatCurrency(
                    w.price,
                    w.moneyType
                  )}</td><td class="total">${formatCurrency(
                    w.amount * w.price,
                    w.moneyType
                  )}</td></tr>
              `
                )
                .join("")}
            </tbody></table>
            <div class="total-summary">ЖАМИ бажарган суммаси: ${formatCurrency(
              data.totalWorks,
              data.moneyType
            )}</div>
          </div>`
            : ""
        }
        ${
          data.prePayments && data.prePayments.length
            ? `
          <div class="section">
            <div class="section-title">Берилган аванслар</div>
            <table><thead><tr><th style="width:30px;">№</th><th style="width:100px;">Санаси</th><th>Миқдори</th><th>Изох</th></tr></thead><tbody>
              ${data.prePayments
                .map(
                  (p: any, i: number) => `
                <tr><td class="number">${
                  i + 1
                }</td><td style="text-align:center;">${formatDateFull(
                    p.date
                  )}</td><td class="total">${formatCurrency(
                    p.amount,
                    p.moneyType
                  )}</td><td>${p.comment || "Boshlangich to'lov"}</td></tr>
              `
                )
                .join("")}
            </tbody></table>
            <div class="total-summary">ЖАМИ бериладиган сумма: ${formatCurrency(
              data.totalMadeAmount,
              data.moneyType
            )}</div>
            <div class="total-summary">ЖАМИ берилган сумма: ${formatCurrency(
              data.totalPrePayment,
              data.moneyType
            )}</div>
          </div>`
            : ""
        }
        ${
          data.instruments && data.instruments.length
            ? `
          <div class="section">
            <div class="section-title">Берилган инструментлар</div>
            <table><thead><tr><th style="width:30px;">№</th><th>nomi</th><th>ресурс коди</th><th>миқдор</th><th>нархи</th><th>умумий</th><th>санаси</th></tr></thead><tbody>
              ${data.instruments
                .map(
                  (it: any, i: number) => `
                <tr><td class="number">${i + 1}</td><td>${
                    it.resourceTypeName
                  }</td><td style="text-align:center;">${
                    it.code
                  }</td><td class="amount">${
                    it.amount
                  }</td><td class="price">${formatCurrency(
                    it.price,
                    it.moneyTypeName
                  )}</td><td class="total">${formatCurrency(
                    it.amount * it.price,
                    it.moneyTypeName
                  )}</td><td style="text-align:center;">${formatDate(
                    it.date || new Date().toISOString()
                  )}</td></tr>
              `
                )
                .join("")}
            </tbody></table>
            <div class="total-summary">Умумий: ${formatCurrency(
              data.totalInstrument,
              data.moneyType
            )}</div>
          </div>`
            : ""
        }
          <table><thead><tr><th>ЖАМИ бериладиган сумма:</th><th>${formatCurrency(
            data.totalWorks - data.totalPrePayment - data.totalInstrument,
            data.moneyType
          )}</th></table>
        <div class="signatures">
          <div class="signature-box">
            <div class="signature-label">Учаска бошлиги:</div>
            <div class="signature-line"></div>
          </div>
          <div class="signature-box">
            <div class="signature-label">Прораб:</div>
            <div class="signature-line"></div>
          </div>
          <div class="signature-box">
            <div class="signature-label">Склад:</div>
            <div class="signature-line"></div>
          </div>
          <div class="signature-box">
            <div class="signature-label">Бригадир:</div>
            <div class="signature-line"></div>
          </div>
        </div>
        <div class="footer">${dateStr}, ${timeStr}</div>
        ${
          data.images && data.images.length
            ? `
          <div class="images-section">
            <div class="section-title">Ишдан расмлар</div>
            <div class="images-grid">
              ${data.images
                .map(
                  (img: any) =>
                    `<div class="image-item"><img src="${img.url}" alt="${img.name}"/></div>`
                )
                .join("")}
            </div>
          </div>`
            : ""
        }
      </div></body></html>`;
  };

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
              <Link
                to={"/tasks/work-plan"}
                className="flex items-center font-bold"
              >
                <CalendarCheck size={18} />
                Ишлар режаси
              </Link>
            </button>

            <button className="gap-2 py-1 px-5 text-gray-700 hover:bg-gray-100 rounded-md">
              <Link
                to={"/tasks/work-types"}
                className="flex items-center font-bold"
              >
                <ListChecks size={18} />
                Иш турлари рўйхати
              </Link>
            </button>

            <button className="gap-2 py-1 px-5 text-gray-700 hover:bg-gray-100 rounded-md">
              <Link
                to={"/tasks/work-categories"}
                className="flex items-center font-bold"
              >
                <Building2 size={18} />
                Иш бўлимлари
              </Link>
            </button>
          </div>
        </div>
        <div className="px-6 py-4 border-b ">
          <div className="flex items-center gap-4">
            <div className="flex-shrink-0">
              <h1 className="text-xl font-semibold">Ишлар</h1>
            </div>

            <div className="relative flex-1 max-w-md">
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={18}
              />
              <Input
                placeholder="Қидириш..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <Select value={selectedBoss} onValueChange={setSelectedBoss}>
                <SelectTrigger className="w-[160px] h-9">
                  <div className="flex items-center gap-1.5">
                    <Filter size={14} />
                    <SelectValue placeholder="Масъул шахс" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Барчаси</SelectItem>
                  {uniqueBosses.length > 0 ? (
                    uniqueBosses.map((boss) => (
                      <SelectItem key={boss.id} value={String(boss.id)}>
                        {boss.name}
                      </SelectItem>
                    ))
                  ) : (
                    <div className="px-2 py-1.5 text-sm text-gray-500">
                      Маълумот йўқ
                    </div>
                  )}
                </SelectContent>
              </Select>

              <Select
                value={selectedBuilding}
                onValueChange={setSelectedBuilding}
              >
                <SelectTrigger className="w-[160px] h-9">
                  <div className="flex items-center gap-1.5">
                    <Filter size={14} />
                    <SelectValue placeholder="Объект" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Барчаси</SelectItem>
                  {buildings.length > 0 ? (
                    buildings.map((building) => (
                      <SelectItem key={building.id} value={String(building.id)}>
                        {building.name}
                      </SelectItem>
                    ))
                  ) : (
                    <div className="px-2 py-1.5 text-sm text-gray-500">
                      Маълумот йўқ
                    </div>
                  )}
                </SelectContent>
              </Select>

              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger className="w-[160px] h-9">
                  <div className="flex items-center gap-1.5">
                    <Filter size={14} />
                    <SelectValue placeholder="Ҳолати" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Барчаси</SelectItem>
                  {statusOptions.length > 0 ? (
                    statusOptions.map((status) => (
                      <SelectItem key={status.value} value={status.value}>
                        {status.label}
                      </SelectItem>
                    ))
                  ) : (
                    <div className="px-2 py-1.5 text-sm text-gray-500">
                      Маълумот йўқ
                    </div>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="p-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-6">
              <div className="relative">
                <div className="w-16 h-16 border-4 border-gray-200 border-t-blue-600 rounded-full animate-spin"></div>
              </div>

              <div className="text-center space-y-2">
                <p className="text-lg font-semibold text-gray-700">
                  Юкланмоқда...
                </p>
              </div>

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
                  <p className="text-lg font-semibold text-gray-900">
                    Хатолик юз берди
                  </p>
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
                }}
                onCellEdit={handleCellEdit}
                modifiedRows={modifiedRows}
                storageKey="works-table-widths"
              />
              {works.length > 0 && (
                <div className="mt-4 px-2">
                  <p className="text-sm text-gray-600">
                    Жами: <span className="font-semibold">{works.length}</span>{" "}
                    та иш
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent className="max-w-7xl max-h-[95vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="text-xl font-bold">
                Иш ҳисоботи {reportWorkOrderId ? `#${reportWorkOrderId}` : ""}
              </DialogTitle>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => {
                    const w = window.open("", "_blank");
                    if (!w || !reportData || !reportWorkOrderId) return;
                    const html = getReportHTML(reportData, reportWorkOrderId);
                    w.document.write(html);
                    w.document.close();
                    w.focus();
                    setTimeout(() => w.print(), 500);
                  }}
                  className="h-9"
                  disabled={!reportData}
                >
                  <Printer className="w-4 h-4 mr-2" />
                  Чоп этиш
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const w = window.open("", "_blank");
                    if (!w || !reportData || !reportWorkOrderId) return;
                    const html = getReportHTML(reportData, reportWorkOrderId);
                    w.document.write(html);
                    w.document.close();
                    w.focus();
                    setTimeout(() => w.print(), 500);
                  }}
                  className="h-9"
                  disabled={!reportData}
                >
                  <Download className="w-4 h-4 mr-2" />
                  PDF
                </Button>
              </div>
            </div>
          </DialogHeader>

          <div className="bg-gray-100 p-4 rounded-lg">
            {reportLoading ? (
              <div className="h-40 flex items-center justify-center text-gray-600">
                Юкланмоқда...
              </div>
            ) : reportData ? (
              <div
                className="bg-white shadow mx-auto"
                style={{ maxWidth: "210mm" }}
              >
                <iframe
                  title="report-preview"
                  style={{ width: "100%", height: "80vh", border: "0" }}
                  srcDoc={getReportHTML(reportData, reportWorkOrderId || 0)}
                />
              </div>
            ) : (
              <div className="h-40 flex items-center justify-center text-gray-600">
                Маълумот йўқ
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={moneyDialogOpen} onOpenChange={setMoneyDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Пул сўраш</DialogTitle>
          </DialogHeader>
          {moneyRequestWork && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="text-gray-600">Объект:</div>
                <div className="text-right font-medium">
                  {moneyRequestWork.buildingName}
                </div>
                <div className="text-gray-600">Умумий нарх:</div>
                <div className="text-right">
                  {(
                    moneyRequestWork.amount * moneyRequestWork.unitPrice
                  ).toLocaleString()}{" "}
                  {moneyRequestWork.moneyType}
                </div>
                <div className="text-gray-600">Берилган сумма:</div>
                <div className="text-right text-green-600">
                  {(moneyRequestWork.finance?.made || 0).toLocaleString()}{" "}
                  {moneyRequestWork.moneyType}
                </div>
                <div className="text-gray-600">Бериладиган сумма:</div>
                <div className="text-right text-blue-600 font-semibold">
                  {remainingAmount.toLocaleString()}{" "}
                  {moneyRequestWork.moneyType}
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-sm text-gray-700">
                  Пул миқдори ({moneyRequestWork.moneyType})
                </label>
                <input
                  value={moneyAmount}
                  onChange={(e) => setMoneyAmount(e.target.value)}
                  placeholder="Сумма киритинг"
                  className="w-full h-10 border rounded px-3"
                />
              </div>
              <div className="flex items-center gap-2">
                {[25, 50, 100].map((p) => (
                  <button
                    key={p}
                    onClick={() =>
                      setMoneyAmount(
                        String(Math.floor((remainingAmount * p) / 100))
                      )
                    }
                    className="flex-1 h-9 border rounded text-sm hover:bg-gray-50"
                  >
                    {p}%
                  </button>
                ))}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setMoneyDialogOpen(false)}>
              Бекор қилиш
            </Button>
            <Button
              onClick={submitMoneyRequest}
              className="bg-[#635bff] text-white"
            >
              Сақлаш
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <WorkOrderResourcePooling
        key={resourceDialogKey}
        open={resourceDialogOpen}
        onOpenChange={setResourceDialogOpen}
        onSave={handleSaveResources}
        requiredWorkId={selectedWorkForResource?.requiredWorkId}
      />
    </div>
  );
};

export default WorksPage;
