import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Download,
  Upload,
  Plus,
  Trash2,
  Save,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CalendarCheck,
  ListChecks,
  Building2,
  UserPlus,
} from "lucide-react";
import { DataTree } from "@/components/common/TreeTable";
import { EditableCombobox } from "@/components/common/EditableCombobox";
import { useBuildings } from "@/hooks/common/useBuildings";
import { useBuildingSection } from "@/hooks/common/useBuildingSection";
import { useCategories } from "@/hooks/common/useCategories";
import {
  useWorksRequired,
  useWorkTypeUnits,
} from "../hooks/useWorkPlan";
import type { WorkItem } from "../types/workPlan";
import type {
  WorkCreateRequest,
  ResourceCreateRequest,
  ResourceUpdateRequest,
  WorkUpdateRequest,
} from "../api/workplanApi";
import { ImportStep1Dialog } from "./ImportStep1Dialog";
import { ImportStep2Dialog } from "./ImportStep2Dialog";
import { useAppToast } from "@/components/common/Toast";
import { useExcelImport } from "../hooks/useExcel";
import { ExportDialog } from "./ExportDialog";
import { WorkTypeModal } from "./WorkTypeModal";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

interface TableWorkItem extends WorkItem {
  isFavorite?: boolean;
  isModified?: boolean;
}

const STATUS_OPTIONS = [
  { label: "Boshlanmagan", value: "NOT_STARTED" },
  { label: "Jarayonda", value: "PROGRESS" },
  { label: "Tugallangan", value: "COMPLETED" },
];

type StatusDisplayConfig = {
  label: string;
  background: string;
  color: string;
  border?: string;
};

const STATUS_DISPLAY_MAP: Record<string, StatusDisplayConfig> = {
  CREATED: {
    label: "Яратилди",
    background: "#FFFFFF",
    color: "#1F2937",
    border: "1px solid #E5E7EB",
  },
  CHECKING: {
    label: "Кутилмоқда",
    background: "#4CAF50",
    color: "#FFFFFF",
  },
  COMPLETED: {
    label: "Якунланди",
    background: "#2196F3",
    color: "#FFFFFF",
  },
  REJECTED: {
    label: "Рад этилди",
    background: "#F44336",
    color: "#FFFFFF",
  },
  IN_PROGRESS: {
    label: "Жараёнда",
    background: "#9E9E9E",
    color: "#FFFFFF",
  },
};

const getStatusDisplayConfig = (
  status: string | null | undefined,
): StatusDisplayConfig => {
  if (!status) {
    return {
      label: "—",
      background: "#F3F4F6",
      color: "#374151",
    };
  }

  const normalizedStatus = status
    .toString()
    .trim()
    .toUpperCase()
    .replace(/[-\s]+/g, "_");

  return (
    STATUS_DISPLAY_MAP[normalizedStatus] || {
      label: status,
      background: "#F3F4F6",
      color: "#374151",
    }
  );
};

const RESOURCE_TYPE_OPTIONS = [
  { label: "Иш", value: "WORK" },
  { label: "Материал", value: "MATERIAL" },
  { label: "Асбоб", value: "INSTRUMENT" },
  { label: "Техника", value: "TECHNIQUE" },
  { label: "Бошқа", value: "OTHER" },
];

const WorkPlan = () => {
  // Dialogs
  const [openImportStep1, setOpenImportStep1] = useState(false);
  const [openImportStep2, setOpenImportStep2] = useState(false);
  const [openExport, setOpenExport] = useState(false);
  const [selectedWorkTypeName, setSelectedWorkTypeName] = useState<string | null>(null); // Tanlangan ish turi nomi (additionalTitle uchun)
  const [selectedWorkAmount, setSelectedWorkAmount] = useState<number>(0); // TableWorkItem dan olingan amount qiymati
  const [selectedWorkUnitPrice, setSelectedWorkUnitPrice] = useState<number>(0); // TableWorkItem dan olingan unitPrice qiymati
  const [openWorkTypeModal, setOpenWorkTypeModal] = useState(false);
  const [selectedWorkId, setSelectedWorkId] = useState<number | null>(null); // Tanlangan ish ID (requiredWorkId uchun)
  const [selectedWorkTypeId, setSelectedWorkTypeId] = useState<number | null>(null); // Tanlangan ish turi ID (workTypeId uchun)
  const [file, setFile] = useState<File | null>(null);
  const [tempIdCounter, setTempIdCounter] = useState<number>(-1); // Yangi qatorlar uchun temporary ID
  // Excel import state
  const toast = useAppToast();
  const { loading: excelReadLoading, error: excelReadError, cells: excelCells, read: readExcel, confirm: confirmExcel, reset: resetExcel } = useExcelImport();


  // Data
  const [data, setData] = useState<TableWorkItem[]>([]);
  const [modifiedRows, setModifiedRows] = useState<Set<number>>(new Set());

  // Filter States
  // localStorage dan filterlarni yuklash (faqat bir marta component mount bo'lganda)
  const getInitialFilters = (): {
    searchText: string;
    selectedBuilding: string | null;
    selectedSection: string | null;
    selectedCategory: string | null;
    selectedStatus: string | null;
    page: number;
    pageSize: number;
  } => {
    try {
      const saved = localStorage.getItem("work-plan-page-filters");
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          searchText: parsed.searchText || "",
          selectedBuilding: parsed.selectedBuilding || null,
          selectedSection: parsed.selectedSection || null,
          selectedCategory: parsed.selectedCategory || null,
          selectedStatus: parsed.selectedStatus || null,
          page: parsed.page ? Number(parsed.page) : 0,
          pageSize: parsed.pageSize ? Number(parsed.pageSize) : 20,
        };
      }
    } catch (error) {
      console.error("Filterlarni yuklashda xatolik:", error);
    }
    return {
      searchText: "",
      selectedBuilding: null,
      selectedSection: null,
      selectedCategory: null,
      selectedStatus: null,
      page: 0,
      pageSize: 20,
    };
  };

  // Bir marta localStorage dan yuklash
  const initialFilters = getInitialFilters();
  
  // Pagination
  const [page, setPage] = useState(initialFilters.page);
  const [pageSize, setPageSize] = useState(initialFilters.pageSize);

  // Filters
  const [selectedBuilding, setSelectedBuilding] = useState<string | null>(initialFilters.selectedBuilding);
  const [selectedSection, setSelectedSection] = useState<string | null>(initialFilters.selectedSection);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(initialFilters.selectedCategory);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(initialFilters.selectedStatus);
  const [searchText, setSearchText] = useState<string>(initialFilters.searchText);

  // Filterlarni localStorage ga saqlash
  useEffect(() => {
    try {
      const filtersToSave = {
        searchText,
        selectedBuilding,
        selectedSection,
        selectedCategory,
        selectedStatus,
        page,
        pageSize,
      };
      localStorage.setItem("work-plan-page-filters", JSON.stringify(filtersToSave));
    } catch (error) {
      console.error("Filterlarni saqlashda xatolik:", error);
    }
  }, [searchText, selectedBuilding, selectedSection, selectedCategory, selectedStatus, page, pageSize]);

  const { user } = useAuthStore();
  const normalizedRoles = useMemo(
    () =>
      (user?.roles ?? []).map((role) =>
        typeof role === "string" ? role.toUpperCase() : String(role ?? "")
      ),
    [user?.roles]
  );
  const isPtoUser = useMemo(
    () => normalizedRoles.includes("PTO"),
    [normalizedRoles]
  );
  const isForemanUser = useMemo(
    () => normalizedRoles.includes("FOREMAN"),
    [normalizedRoles]
  );
  const isReadOnly = isForemanUser;

  const ensureCanModify = useCallback(() => {
    if (isReadOnly) {
      toast.warning("Рухсат берилмаган", "Сизга бу амални бажаришга рухсат йўқ");
      return false;
    }
    return true;
  }, [isReadOnly, toast]);

  const handleContinueStep1 = () => {
    if (!ensureCanModify()) return;
    setOpenImportStep1(false);
    setOpenImportStep2(true);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!ensureCanModify()) return;
    const uploaded = e.target.files?.[0];
    if (uploaded) {
      setFile(uploaded);
      await readExcel(uploaded);
    }
  };
  const handleConfirmExcel = async () => {
    if (!ensureCanModify()) return;
    if (!selectedSection) {
      toast.error("Хатолик", "Объект бўлими танланмаган");
      return;
    }
    try {
      await confirmExcel(Number(selectedSection));
      toast.success("Муффақиятли", "Импорт тасдиқланди");
      setOpenImportStep2(false);
      resetExcel();
      setFile(null);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err.message || "Тасдиқлашда хатолик";
      toast.error("Хатолик", msg);
    }
  };



  // Hooks
  const { buildings } = useBuildings();
  const { buildingSection } = useBuildingSection();
  const { categoriesAll } = useCategories();
  const { units } = useWorkTypeUnits();
  const {
    works,
    loading,
    metadata,
    createWork,
    updateWork,
    deleteWork,
    getResources,
    createResourceItem,
    updateResourceItem,
    deleteResourceItem,
  } = useWorksRequired({
    page: page,
    size: pageSize,
    buildingId: selectedBuilding ? Number(selectedBuilding) : null,
    buildingSectionId: selectedSection ? Number(selectedSection) : null,
    workCategoryId: selectedCategory ? Number(selectedCategory) : null,
    status: selectedStatus || null,
    searchText: searchText,
  });

  useEffect(() => {
    if (works) {
      setData(
        works.map((work) => {
          const normalizedChildren = work.children?.map((child) => ({
            ...child,
            total:
              typeof child.total === "number" && !Number.isNaN(child.total)
                ? child.total
                : parseNumericValue(child.amount) * parseNumericValue(child.unitPrice),
            isFavorite: child.isFavorite ?? false,
            isModified: child.isModified ?? false,
          }));

          return {
            ...work,
            total:
              typeof work.total === "number" && !Number.isNaN(work.total)
                ? work.total
                : parseNumericValue(work.amount) * parseNumericValue(work.unitPrice),
            children: normalizedChildren,
            isFavorite: false,
            isModified: false,
          };
        })
      );
    }
  }, [works]);

  // Watch for Excel read errors and show toast
  useEffect(() => {
    if (excelReadError) {
      toast.error("Хатолик", "Файлни юклашда хатолик. Яна бир бор уриниб кўринг.");
    }
  }, [excelReadError, toast]);

  // Children yuklash funksiyasi
  const loadChildren = async (parentId: number | string, shouldOpenModal: boolean = false) => {
    const numId = typeof parentId === 'string' ? parseInt(parentId) : parentId;
    try {
      const children = await getResources(numId);
      
      setData((prev) =>
        prev.map((item) => {
          if (item.id === parentId) {
            return { ...item, children: children || [] };
          }
          return item;
        })
      );
      
      // Faqat "Иш тури қўшиш" tugmasi bosilganda modal ochish
      if (shouldOpenModal) {
        setOpenWorkTypeModal(true);
      }
    } catch (error) {
      console.error("loadChildren error:", error);
    }
  };

  // Pagination
  const total = metadata?.total || 0;
  const totalPages = Math.ceil(total / pageSize);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 0 && newPage < totalPages) {
      setPage(newPage);
    }
  };

  const handlePageSizeChange = (newSize: string) => {
    setPageSize(Number(newSize));
    setPage(0);
  };

  const parseNumericValue = (val: any) => {
    if (val === "" || val === null || typeof val === "undefined") return 0;
    const num = Number(val);
    return Number.isFinite(num) ? num : 0;
  };

  const applyFieldUpdateWithTotal = (
    item: TableWorkItem,
    field: keyof TableWorkItem,
    value: any
  ): TableWorkItem => {
    let updated: TableWorkItem = { ...item, [field]: value, isModified: true };

    if (field === "amount" || field === "unitPrice") {
      const amount = field === "amount" ? parseNumericValue(value) : parseNumericValue(updated.amount);
      const unitPrice = field === "unitPrice" ? parseNumericValue(value) : parseNumericValue(updated.unitPrice);
      updated = {
        ...updated,
        amount: field === "amount" ? amount : parseNumericValue(updated.amount),
        unitPrice: field === "unitPrice" ? unitPrice : parseNumericValue(updated.unitPrice),
        total: amount * unitPrice,
      };
    } else if (typeof updated.total === "undefined") {
      const amount = parseNumericValue(updated.amount);
      const unitPrice = parseNumericValue(updated.unitPrice);
      updated = { ...updated, total: amount * unitPrice };
    }

    return updated;
  };

  // Handlers
  const handleCellEdit = (
    id: string | number,
    field: keyof TableWorkItem,
    value: any
  ) => {
    if (isReadOnly) {
      return;
    }
    const numericId = typeof id === "string" ? parseInt(id) : id;
    console.log(`🔧 handleCellEdit: id=${numericId}, field=${field}, value=`, value);
    setData((prev) =>
      prev.map((item) => {
        // Asosiy elementni tekshirish
        if (item.id === numericId) {
          setModifiedRows((rows) => new Set(rows).add(numericId));
          console.log(`✅ Updated main item: ${item.workTypeName || 'N/A'}`);
          return applyFieldUpdateWithTotal(item, field, value);
        }
        // Children ichidagi elementni tekshirish
        if (item.children && item.children.length > 0) {
          let childUpdated = false;
          const updatedChildren = item.children.map((child) => {
            if (child.id === numericId) {
              setModifiedRows((rows) => new Set(rows).add(numericId));
              childUpdated = true;
              console.log(`✅ Updated child resource: ${child.workTypeName || 'N/A'}, parent: ${item.workTypeName || 'N/A'}`);
              return applyFieldUpdateWithTotal(child, field, value);
            }
            return child;
          });
          // Agar biror child o'zgargan bo'lsa, yangilangan item ni qaytarish
          if (childUpdated) {
            return { ...item, children: updatedChildren };
          }
        }
        return item;
      })
    );
  };

  const handleSaveRow = async (row: TableWorkItem) => {
    if (!ensureCanModify()) return;
    if (row.isResource) {
      // Yangi resurs (ID < 0)
      if (row.id < 0) {
        const createData: ResourceCreateRequest = {
          type: row.categoryName || "WORK",
          resourceCode: row.workCode,
          resourceName: row.workTypeName,
          unit: row.workTypeUnit || "",
          amount: row.amount,
          unitPrice: row.unitPrice || 0,
          moneyTypeId: row.moneyTypeId || 0,
          requiredWorkId: row.requiredWorkId || 0,
        };
        
        console.log("📤 Creating new resource:", createData);
        const result = await createResourceItem(createData);
        if (result.success) {
          // Parent ishning children laridan vaqtinchalik qatorni o'chirish
          setData((prev) =>
            prev.map((item) => {
              if (item.id === row.requiredWorkId && item.children) {
                return {
                  ...item,
                  children: item.children.filter((child) => child.id !== row.id),
                };
              }
              return item;
            })
          );
          setModifiedRows((rows) => {
            const newRows = new Set(rows);
            newRows.delete(row.id);
            return newRows;
          });
          // Children ni qayta yuklash
          if (row.requiredWorkId) {
            await loadChildren(row.requiredWorkId);
          }
        }
      } else {
        // Mavjud resursni yangilash
        const updateData: ResourceUpdateRequest = {
          type: row.categoryName || "WORK",
          resourceCode: row.workCode,
          resourceName: row.workTypeName,
          unit: row.workTypeUnit || "",
          amount: row.amount,
          unitPrice: row.unitPrice || 0,
          moneyTypeId: row.moneyTypeId || 0,
          requiredWorkId: row.requiredWorkId || 0,
        };

        const result = await updateResourceItem(row.id, updateData);
        if (result.success) {
          setModifiedRows((rows) => {
            const newRows = new Set(rows);
            newRows.delete(row.id);
            return newRows;
          });
        }
      }
    } else {
      // Yangi qator (ID < 0)
      if (row.id < 0) {
        const createData: WorkCreateRequest = {
          categoryName: row.categoryName,
          workCode: row.workCode,
          workTypeName: row.workTypeName,
          workTypeUnit: row.workTypeUnit,
          amount: row.amount,
          unitPrice: row.unitPrice || 0,
          moneyTypeId: row.moneyTypeId || null,
          status: row.status,
          buildingSectionId: row.buildingSectionId,
          start: row.start,
          end: row.end,
          comment: row.comment || null,
        };

        const result = await createWork(createData);
        if (result.success) {
          // Yangi qatorni o'chirish va yangi ma'lumotni qayta yuklash
          setData((prev) => prev.filter((item) => item.id !== row.id));
          setModifiedRows((rows) => {
            const newRows = new Set(rows);
            newRows.delete(row.id);
            return newRows;
          });
        }
      } else {
        // Mavjud qatorni yangilash
        const updateData: WorkUpdateRequest = {
          categoryName: row.categoryName,
          workCode: row.workCode,
          workTypeName: row.workTypeName,
          workTypeUnit: row.workTypeUnit,
          amount: row.amount,
          unitPrice: row.unitPrice || 0,
          moneyTypeId: row.moneyTypeId || null,
          status: row.status,
          buildingSectionId: row.buildingSectionId,
          start: row.start,
          end: row.end,
          comment: row.comment || null,
        };

        const result = await updateWork(row.id, updateData);
        if (result.success) {
          setModifiedRows((rows) => {
            const newRows = new Set(rows);
            newRows.delete(row.id);
            return newRows;
          });
        }
      }
    }
  };

  const handleDelete = async (row: TableWorkItem) => {
    if (!ensureCanModify()) return;
    const itemName = row.workTypeName || "Bu element";
    if (confirm(`"${itemName}" ni o'chirmoqchimisiz?`)) {
      // Agar yangi qator bo'lsa (ID < 0), API ga so'rov yubormasdan o'chirish
      if (row.id < 0) {
        if (row.isResource) {
          // Yangi resursni parent ning children dan o'chirish
          setData((prev) =>
            prev.map((item) => {
              if (item.id === row.requiredWorkId && item.children) {
                return {
                  ...item,
                  children: item.children.filter((child) => child.id !== row.id),
                };
              }
              return item;
            })
          );
        } else {
          // Yangi ishni asosiy ro'yxatdan o'chirish
          setData((prev) => prev.filter((item) => item.id !== row.id));
        }
        setModifiedRows((rows) => {
          const newRows = new Set(rows);
          newRows.delete(row.id);
          return newRows;
        });
      } else {
        // Mavjud qatorni API orqali o'chirish
        row.isResource ? await deleteResourceItem(row.id) : await deleteWork(row.id);
      }
    }
  };

  const handleAddNew = () => {
    if (!ensureCanModify()) return;
    const newRow: TableWorkItem = {
      id: tempIdCounter,
      categoryName: "",
      workCode: "",
      workTypeName: "",
      workTypeUnit: "",
      amount: 0,
      unitPrice: 0,
      total: 0,
      moneyTypeId: 1,
      moneyType: "UZS",
      status: "NOT_STARTED",
      buildingSectionId: 0,
      buildingSectionName: "",
      start: new Date().toISOString().split('T')[0],
      end: new Date().toISOString().split('T')[0],
      comment: "",
      isResource: false,
      requiredWorkId: 0,
      isFavorite: false,
      isModified: true,
    };
    
    setData((prev) => [newRow, ...prev]);
    setModifiedRows((prev) => new Set(prev).add(tempIdCounter));
    setTempIdCounter((prev) => prev - 1);
  };

  const handleAddNewResource = (workId: number) => {
    if (!ensureCanModify()) return;
    const newResource: TableWorkItem = {
      id: tempIdCounter,
      categoryName: "WORK", // Type - default value
      workCode: "", // Resource Code
      workTypeName: "", // Resource Name
      workTypeUnit: "",
      amount: 0,
      unitPrice: 0,
      total: 0,
      moneyTypeId: 1,
      moneyType: "UZS",
      status: "",
      buildingSectionId: 0,
      buildingSectionName: "",
      start: "",
      end: "",
      comment: "",
      isResource: true,
      requiredWorkId: workId,
      isFavorite: false,
      isModified: true,
    };

    // Parent ishni topib, unga yangi resursni children sifatida qo'shish
    setData((prev) =>
      prev.map((item) => {
        if (item.id === workId) {
          const updatedChildren = item.children ? [newResource, ...item.children] : [newResource];
          return { ...item, children: updatedChildren };
        }
        return item;
      })
    );
    
    setModifiedRows((prev) => new Set(prev).add(tempIdCounter));
    setTempIdCounter((prev) => prev - 1);
  };

  // Options
  const categoryOptions = categoriesAll.map((cat: any) => ({
    label: cat.name,
    value: cat.name,
  }));

  const unitOptions = units.map((unit) => ({
    label: unit.name ? `${unit.name} (${unit.code})` : unit.code,
    value: unit.code,
  }));

  // Config
  const config = {
    columns: [
      {
        id: "categoryName",
        label: "Категория номи",
        accessor: "categoryName" as keyof TableWorkItem,
        width: 150,
        editable: !isReadOnly,
        maxLength: 50,
        render: (value: string, row: TableWorkItem) => {
          if (row.isResource) {
            // Resurslar uchun type dropdown
            return (
              <EditableCombobox
                value={String(value || "WORK")}
                options={RESOURCE_TYPE_OPTIONS}
                onChange={(newValue) =>
                  handleCellEdit(row.id, "categoryName", newValue)
                }
                placeholder="Тур"
                allowCustomValue={false}
                disabled={isReadOnly}
              />
            );
          } else {
            // Ishlar uchun kategoriya dropdown
            return (
              <EditableCombobox
                value={String(value || "")}
                options={categoryOptions}
                onChange={(newValue) =>
                  handleCellEdit(row.id, "categoryName", newValue)
                }
                placeholder="Категория"
                allowCustomValue={true}
                disabled={isReadOnly}
              />
            );
          }
        },
      },
      {
        id: "workCode",
        label: "Ресурс коди",
        accessor: "workCode" as keyof TableWorkItem,
        width: 120,
        editable: !isReadOnly,
        maxLength: 20,
      },
      {
        id: "workTypeName",
        label: "Иш тури номи",
        accessor: "workTypeName" as keyof TableWorkItem,
        width: 180,
        editable: !isReadOnly,
        maxLength: 20,
      },
      {
        id: "workTypeUnit",
        label: "Иш бирлиги",
        accessor: "workTypeUnit" as keyof TableWorkItem,
        width: 120,
        editable: !isReadOnly,
        maxLength: 15,
        render: (value: string, row: TableWorkItem) => (
          <div className="w-[120px]">
            <EditableCombobox
            value={String(value || "")}
            options={unitOptions}
            onChange={(newValue) =>
              handleCellEdit(row.id, "workTypeUnit", newValue)
            }
            placeholder="Танланг"
            allowCustomValue={true}
            disabled={isReadOnly}
          />
          </div>
        ),
      },
      {
        id: "amount",
        label: "Миқдори",
        accessor: "amount" as keyof TableWorkItem,
        width: 100,
        editable: !isReadOnly,
        maxLength: 10,
      },
      {
        id: "unitPrice",
        label: "Бирлик нарх",
        accessor: "unitPrice" as keyof TableWorkItem,
        width: 120,
        editable: !isReadOnly,
        maxLength: 15,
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
              {parseNumericValue(totalValue).toLocaleString()}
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
        editable: (row: TableWorkItem) => !isReadOnly && !row.isResource,
        maxLength: 50,
        render: (value: string, row: TableWorkItem) => {
          if (row.isResource) {
            return <span>{value}</span>;
          }
          const sectionOptions = buildingSection.map((section: any) => ({
            label: section.name,
            value: String(section.id),
          }));
          return (
            <EditableCombobox
              value={String(row.buildingSectionId || "")}
              options={sectionOptions}
              onChange={(newValue) => {
                handleCellEdit(row.id, "buildingSectionId", Number(newValue));
                const selectedSection = buildingSection.find(
                  (s: any) => s.id === Number(newValue)
                );
                if (selectedSection) {
                  handleCellEdit(row.id, "buildingSectionName", selectedSection.name);
                }
              }}
              placeholder="Бўлим танланг"
              allowCustomValue={false}
              disabled={isReadOnly}
            />
          );
        },
      },
      {
        id: "start",
        label: "Бошланиш",
        accessor: "start" as keyof TableWorkItem,
        width: 120,
        editable: (row: TableWorkItem) => !isReadOnly && !row.isResource, // YANGI: Resurslarda tahrirlanmaydi
        maxLength: 10,
      },
      {
        id: "end",
        label: "Тугаш",
        accessor: "end" as keyof TableWorkItem,
        width: 120,
        editable: (row: TableWorkItem) => !isReadOnly && !row.isResource, // YANGI: Resurslarda tahrirlanmaydi
        maxLength: 10,
      },
      {
        id: "comment",
        label: "Изоҳ",
        accessor: "comment" as keyof TableWorkItem,
        width: 150,
        editable: !isReadOnly,
        maxLength: 100,
      },
    ],
    actions: [
      {
        label: "Ишни бошлаш",
        icon: <UserPlus size={16} />,
        onClick: (row: TableWorkItem) => {
          if (!ensureCanModify()) return;
          if (isPtoUser) {
            toast.warning("Рухсат берилмаган", "Сизга бу амални бажаришга рухсат йўқ");
            return;
          }
          setSelectedWorkId(row.id); // requiredWorkId uchun
          setSelectedWorkTypeId(row.workTypeId || null); // workTypeId uchun
          setSelectedWorkTypeName(row.workTypeName || null); // workTypeName uchun
          // TableWorkItem dan amount va unitPrice ni olish
          setSelectedWorkAmount(row.amount || 0);
          setSelectedWorkUnitPrice(row.unitPrice || 0);
          setOpenWorkTypeModal(true);
        },
        show: (row: TableWorkItem) => !row.isResource && !isReadOnly,
        variant: "ghost" as const,
      },
      {
        label: "Ресурс қўшиш",
        icon: <Plus size={16} />,
        onClick: (row: TableWorkItem) => handleAddNewResource(row.id),
        show: (row: TableWorkItem) => !row.isResource && !isReadOnly, // YANGI: Faqat ota qatorlarda ko'rinadi
        variant: "ghost" as const,
      },
      {
        label: "Сақлаш",
        icon: <Save size={16} className="text-green-600" />,
        onClick: handleSaveRow,
        show: (row: TableWorkItem) => !isReadOnly && modifiedRows.has(row.id),
        variant: "ghost" as const,
      },
      {
        label: "Ўчириш",
        icon: <Trash2 size={16} className="text-red-600" />,
        onClick: handleDelete,
        show: () => !isReadOnly,
        variant: "ghost" as const,
      },      
    ],
    enablePagination: false,
    emptyMessage: "Ишлар топилмади",
  };

  return (
      <div className="w-full space-y-4">
        {/* Header - Navigation Tabs */}
        <div className="w-fit ms-4 mt-4 bg-white rounded-lg shadow-sm border p-2">
          <div className="flex space-x-4 rounded-md w-fit">
            <button className="gap-2 py-1 px-5 text-gray-700 hover:bg-gray-100 rounded-md">
              <Link to={"/tasks/works"} className="flex items-center font-bold">
                <ClipboardList size={18} />
                Ишлар
              </Link>
            </button>

            <button className="flex items-center gap-2 py-1 px-5 text-white font-bold bg-blue-600 rounded-md">
              <CalendarCheck size={18} />
              Ишлар режаси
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

        {/* Filters */}
        <div className="flex items-center w-full px-4 gap-2">
          <Input
            placeholder="Қидириш..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="w-[250px]"
          />

          <Select
            value={selectedBuilding || "all"}
            onValueChange={(value) =>
              setSelectedBuilding(value === "all" ? null : value)
            }
          >
            <SelectTrigger className="w-[100px]">
              <SelectValue placeholder="Объект" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Объект</SelectItem>
              {buildings.map((building: any) => (
                <SelectItem key={building.id} value={String(building.id)}>
                  {building.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={selectedSection || "all"}
            onValueChange={(value) =>
              setSelectedSection(value === "all" ? null : value)
            }
          >
            <SelectTrigger className="w-[100px]">
              <SelectValue placeholder="Бўлим" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Бўлим</SelectItem>
              {buildingSection.map((section: any) => (
                <SelectItem key={section.id} value={String(section.id)}>
                  {section.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={selectedCategory || "all"}
            onValueChange={(value) =>
              setSelectedCategory(value === "all" ? null : value)
            }
          >
            <SelectTrigger className="w-[100px]">
              <SelectValue placeholder="Категория" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Категория</SelectItem>
              {categoriesAll.map((category: any) => (
                <SelectItem key={category.id} value={String(category.id)}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={selectedStatus || "all"}
            onValueChange={(value) =>
              setSelectedStatus(value === "all" ? null : value)
            }
          >
            <SelectTrigger className="w-[100px]">
              <SelectValue placeholder="Ҳолат" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Ҳолат</SelectItem>
              {STATUS_OPTIONS.map((status) => (
                <SelectItem key={status.value} value={status.value}>
                  {status.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (!ensureCanModify()) return;
              setOpenImportStep1(true);
            }}
          >
            <Upload className="mr-2 h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setOpenExport(true)}
          >
            <Download className="mr-2 h-4 w-4" />
          </Button>
          <Button size="sm" onClick={handleAddNew} style={{ backgroundColor: '#635bff' }} className="hover:opacity-90 text-white">
            <Plus className="mr-2 h-4 w-4" />
            Янги иш
          </Button>

          {/* Minimal Pagination */}
          {total > 0 && (
            <div className="flex items-center gap-2 ml-auto">
              <span className="text-sm text-gray-600">
                {page * pageSize + 1}-{Math.min((page + 1) * pageSize, total)} / {total}
              </span>
              <Select
                value={String(pageSize)}
                onValueChange={handlePageSizeChange}
              >
                <SelectTrigger className="w-16 h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="20">20</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page === 0}
                  className="h-8 w-8 p-0"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= totalPages - 1}
                  className="h-8 w-8 p-0"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Table */}
        {loading ? (
          <div className="text-center py-8">Yuklanmoqda...</div>
        ) : (
          <DataTree
              data={data}
              config={config}
              onCellEdit={handleCellEdit}
              modifiedRows={Array.from(modifiedRows)}
              startIndex={page * pageSize}
              onExpand={loadChildren}
            />
        )}


      {/* Modals */}
      <ImportStep1Dialog
        open={openImportStep1}
        onOpenChange={(open) => {
          if (open && !ensureCanModify()) return;
          setOpenImportStep1(open);
        }}
        selectedSection={selectedSection}
        onSectionChange={setSelectedSection}
        onContinue={handleContinueStep1}
        buildingSection={buildingSection}
      />

      <ImportStep2Dialog
        open={openImportStep2}
        onOpenChange={(open) => {
          if (open && !ensureCanModify()) return;
          setOpenImportStep2(open);
        }}
        selectedSection={selectedSection}
        file={file}
        onFileChange={handleFileChange}
        cells={excelCells}
        loading={excelReadLoading}
        error={excelReadError}
        onUpload={handleConfirmExcel}
        buildingSection={buildingSection}
        buildings={buildings}
      />

      <ExportDialog
        open={openExport}
        onOpenChange={setOpenExport}
        buildingSection={buildingSection}
        selectedSection={selectedSection}
      />

      <WorkTypeModal
        open={openWorkTypeModal}
        onOpenChange={(open) => {
          if (open && !ensureCanModify()) return;
          setOpenWorkTypeModal(open);
          if (!open) {
            setSelectedWorkId(null); // Modal yopilganda state'ni tozalash
            setSelectedWorkTypeId(null); // Modal yopilganda state'ni tozalash
            setSelectedWorkTypeName(null); // Modal yopilganda state'ni tozalash
          }
        }}
        categoriesAll={categoriesAll}
        unitOptions={unitOptions}
        requiredWorkId={selectedWorkId || undefined}
        workTypeId={selectedWorkTypeId || undefined}
        additionalTitle={selectedWorkTypeName || undefined}
        initialAmount={selectedWorkAmount}
        initialUnitPrice={selectedWorkUnitPrice}
      />

      </div>
  );
};

export default WorkPlan;
