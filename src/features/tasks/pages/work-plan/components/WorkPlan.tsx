import { useEffect, useState } from "react";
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
  X,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ArrowLeft,
  ClipboardList,
  CalendarCheck,
  ListChecks,
  Building2,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { DataTree } from "@/components/common/TreeTable";
import { EditableCombobox } from "@/components/common/EditableCombobox";
import { useBuildings } from "@/hooks/common/useBuildings";
import { useBuildingSection } from "@/hooks/common/useBuildingSection";
import { useCategories } from "@/hooks/common/useCategories";
import {
  useWorksRequired,
  useWorkTypeUnits,
  useMoneyTypes,
} from "../hooks/useWorkPlan";
import type { WorkItem, MoneyTypeItem } from "../types/workPlan";
import type {
  WorkCreateRequest,
  ResourceCreateRequest,
  ResourceUpdateRequest,
  WorkUpdateRequest,
} from "../api/workplanApi";

interface TableWorkItem extends WorkItem {
  isFavorite?: boolean;
  isModified?: boolean;
}

const STATUS_OPTIONS = [
  { label: "Boshlanmagan", value: "NOT_STARTED" },
  { label: "Jarayonda", value: "PROGRESS" },
  { label: "Tugallangan", value: "COMPLETED" },
];

// Forma validatsiyasi uchun schema (Ish uchun)
const workSchema = z.object({
  categoryName: z.string().min(1, "Kategoriya nomi kiritilishi kerak"),
  workCode: z.string().min(1, "Resurs kodi kiritilishi kerak"),
  workTypeName: z.string().min(1, "Ish turi nomi kiritilishi kerak"),
  workTypeUnit: z.string().min(1, "Ish birligi tanlanishi kerak"),
  amount: z.number().min(0, "Miqdor 0 dan katta bo'lishi kerak"),
  unitPrice: z.number().min(0, "Narx 0 dan katta bo'lishi kerak"),
  moneyTypeId: z.number().nullable().optional(),
  status: z.string().min(1, "Holat tanlanishi kerak"),
  buildingSectionId: z.number().min(1, "Bo'lim tanlanishi kerak"),
  start: z.string().min(1, "Boshlanish sanasi kiritilishi kerak"),
  end: z.string().min(1, "Tugash sanasi kiritilishi kerak"),
  comment: z.string().nullable().optional(),
});

// Forma validatsiyasi uchun schema (Resurs uchun)
const resourceSchema = z.object({
  type: z.string().min(1, "Turi kiritilishi kerak"),
  resourceCode: z.string().min(1, "Resurs kodi kiritilishi kerak"),
  resourceName: z.string().min(1, "Resurs nomi kiritilishi kerak"),
  unit: z.string().nullable().optional(),
  amount: z.number().min(0, "Miqdor 0 dan katta bo'lishi kerak"),
  unitPrice: z.number().min(0, "Narx 0 dan katta bo'lishi kerak"),
  moneyTypeId: z.number().min(1, "Pul birligi tanlanishi kerak"),
  requiredWorkId: z.number().min(1, "Ish ID si kiritilishi kerak"),
});

type WorkFormValues = z.infer<typeof workSchema>;
type ResourceFormValues = z.infer<typeof resourceSchema>;

const WorkPlan = () => {
  // Dialogs
  const [openImportStep1, setOpenImportStep1] = useState(false);
  const [openImportStep2, setOpenImportStep2] = useState(false);
  const [openExport, setOpenExport] = useState(false);
  const [openAddWork, setOpenAddWork] = useState(false);
  const [openAddResource, setOpenAddResource] = useState(false); // YANGI: Resurs qo'shish dialogi
  const [selectedWorkId, setSelectedWorkId] = useState<number | null>(null); // YANGI: Resurs qo'shish uchun ish ID
  const [file, setFile] = useState<File | null>(null);


  // Data
  const [data, setData] = useState<TableWorkItem[]>([]);
  const [modifiedRows, setModifiedRows] = useState<Set<number>>(new Set());

  // Pagination
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  // Filters
  const [selectedBuilding, setSelectedBuilding] = useState<string | null>(null);
  const [selectedSection, setSelectedSection] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [searchText, setSearchText] = useState<string>("");

  const handleContinueStep1 = () => {
    setOpenImportStep1(false);
    setOpenImportStep2(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploaded = e.target.files?.[0];
    if (uploaded) {
      setFile(uploaded);
    }
  };





  // Hooks
  const { buildings } = useBuildings();
  const { buildingSection } = useBuildingSection();
  const { categoriesAll } = useCategories();
  const { units } = useWorkTypeUnits();
  const { moneyTypes } = useMoneyTypes();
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

  // Forma boshqaruvi (Ish uchun)
  const {
    register: registerWork,
    handleSubmit: handleSubmitWork,
    formState: { errors: workErrors, isSubmitting: isSubmittingWork },
    reset: resetWork,
    setValue: setWorkValue,
  } = useForm<WorkFormValues>({
    resolver: zodResolver(workSchema),
    defaultValues: {
      categoryName: "",
      workCode: "",
      workTypeName: "",
      workTypeUnit: "",
      amount: 0,
      unitPrice: 0,
      moneyTypeId: null,
      status: "NOT_STARTED",
      buildingSectionId: 0,
      start: "",
      end: "",
      comment: "",
    },
  });

  // Forma boshqaruvi (Resurs uchun)
  const {
    register: registerResource,
    handleSubmit: handleSubmitResource,
    formState: { errors: resourceErrors, isSubmitting: isSubmittingResource },
    reset: resetResource,
    setValue: setResourceValue,
  } = useForm<ResourceFormValues>({
    resolver: zodResolver(resourceSchema),
    defaultValues: {
      type: "",
      resourceCode: "",
      resourceName: "",
      unit: "",
      amount: 0,
      unitPrice: 0,
      moneyTypeId: 0,
      requiredWorkId: 0,
    },
  });

  useEffect(() => {
    if (works) {
      setData(
        works.map((work) => ({
          ...work,
          isFavorite: false,
          isModified: false,
        }))
      );
    }
  }, [works]);

  // Children yuklash funksiyasi
  const loadChildren = async (parentId: number | string) => {
    const numId = typeof parentId === 'string' ? parseInt(parentId) : parentId;
    const children = await getResources(numId);
    setData((prev) =>
      prev.map((item) => {
        if (item.id === parentId) {
          return { ...item, children: children || [] };
        }
        return item;
      })
    );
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

  // Handlers
  const handleCellEdit = (
    id: string | number,
    field: keyof TableWorkItem,
    value: any
  ) => {
    const numericId = typeof id === "string" ? parseInt(id) : id;
    setData((prev) =>
      prev.map((item) => {
        if (item.id === numericId) {
          setModifiedRows((rows) => new Set(rows).add(numericId));
          return { ...item, [field]: value, isModified: true };
        }
        return item;
      })
    );
  };

  const handleSaveRow = async (row: TableWorkItem) => {
    if (row.isResource) {
      const updateData: ResourceUpdateRequest = {
        type: row.categoryName,
        resourceCode: row.workCode,
        resourceName: row.workTypeName,
        unit: row.workTypeUnit || null,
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
    } else {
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
  };

  const handleDelete = async (row: TableWorkItem) => {
    if (confirm(`"${row.workTypeName}" ni o'chirmoqchimisiz?`)) {
 row.isResource? await deleteResourceItem(row.id) : await deleteWork(row.id);
    }
  };

  const handleAddNew = () => {
    resetWork();
    setOpenAddWork(true);
  };

  const handleAddNewResource = (workId: number) => {
    resetResource();
    setResourceValue("requiredWorkId", workId);
    setSelectedWorkId(workId);
    setOpenAddResource(true);
  };

  const onSubmitWork = async (formData: WorkFormValues) => {
    const createData: WorkCreateRequest = {
      ...formData,
      moneyTypeId: formData.moneyTypeId || null,
      comment: formData.comment || null,
    };

    const result = await createWork(createData);
    if (result.success) {
      setOpenAddWork(false);
      resetWork();
    } 
  };

  const onSubmitResource = async (formData: ResourceFormValues) => {
    const createData: ResourceCreateRequest = {
      ...formData,
      unit: formData.unit || null,
    };

    const result = await createResourceItem(createData);
    if (result.success) {
      setOpenAddResource(false);
      resetResource();
      if (selectedWorkId) {
        await loadChildren(selectedWorkId); // Yangi resurs qo'shilgandan so'ng children ni yangilash
      }
    } 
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

  const moneyTypeOptions = moneyTypes.map((money: MoneyTypeItem) => ({
    label: `${money.name} (${money.code})`,
    value: String(money.id),
  }));

  const sectionOptions = buildingSection.map((section: any) => ({
    label: section.name,
    value: String(section.id),
  }));

  // Config
  const config = {
    columns: [
      {
        id: "categoryName",
        label: "Категория номи",
        accessor: "categoryName" as keyof TableWorkItem,
        width: 150,
        editable: true,
        maxLength: 50,
        render: (value: string, row: TableWorkItem) => (
          <EditableCombobox
            value={String(value || "")}
            options={categoryOptions}
            onChange={(newValue) =>
              handleCellEdit(row.id, "categoryName", newValue)
            }
            placeholder="Kategoriya"
            allowCustomValue={true}
          />
        ),
      },
      {
        id: "workCode",
        label: "Ресурс коди",
        accessor: "workCode" as keyof TableWorkItem,
        width: 120,
        editable: true,
        maxLength: 20,
      },
      {
        id: "workTypeName",
        label: "Иш тури номи",
        accessor: "workTypeName" as keyof TableWorkItem,
        width: 180,
        editable: true,
        maxLength: 20,
      },
      {
        id: "workTypeUnit",
        label: "Иш бирлиги",
        accessor: "workTypeUnit" as keyof TableWorkItem,
        width: 120,
        editable: true,
        maxLength: 15,
        render: (value: string, row: TableWorkItem) => (
          <div className="w-[120px]">
            <EditableCombobox
            value={String(value || "")}
            options={unitOptions}
            onChange={(newValue) =>
              handleCellEdit(row.id, "workTypeUnit", newValue)
            }
            placeholder="Tanlang"
            allowCustomValue={true}
          />
          </div>
        ),
      },
      {
        id: "moneyTypeId",
        label: "Пул бирлиги",
        accessor: "moneyTypeId" as keyof TableWorkItem,
        width: 120,
        editable: true,
        maxLength: 20,
        render: (_value: number | null, row: TableWorkItem) => {
          return (
            <EditableCombobox
              value={String(row.moneyTypeId || "")}
              options={moneyTypeOptions}
              onChange={(newValue) => {
                handleCellEdit(row.id, "moneyTypeId", Number(newValue));
                const selectedMoney = moneyTypes.find(
                  (m: MoneyTypeItem) => m.id === Number(newValue)
                );
                if (selectedMoney) {
                  handleCellEdit(row.id, "moneyType", selectedMoney.name);
                }
              }}
              placeholder="Tanlang"
              allowCustomValue={false}
            />
          );
        },
      },
      {
        id: "amount",
        label: "Миқдори",
        accessor: "amount" as keyof TableWorkItem,
        width: 100,
        editable: true,
        maxLength: 10,
      },
      {
        id: "unitPrice",
        label: "Бирлик нарх",
        accessor: "unitPrice" as keyof TableWorkItem,
        width: 120,
        editable: true,
        maxLength: 15,
      },
      {
        id: "status",
        label: "Ҳолати",
        accessor: "status" as keyof TableWorkItem,
        width: 120,
        editable: (row: TableWorkItem) => !row.isResource, // YANGI: Resurslarda status tahrirlanmaydi
        maxLength: 20,
        render: (value: string, row: TableWorkItem) =>
          !row.isResource ? (
            <select
              value={value}
              onChange={(e) => handleCellEdit(row.id, "status", e.target.value)}
              className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-gray-400 italic">N/A</span>
          ),
      },
      {
        id: "buildingSectionName",
        label: "Объект бўлими",
        accessor: "buildingSectionName" as keyof TableWorkItem,
        width: 150,
        maxLength: 50,
      },
      {
        id: "start",
        label: "Бошланиш",
        accessor: "start" as keyof TableWorkItem,
        width: 120,
        editable: (row: TableWorkItem) => !row.isResource, // YANGI: Resurslarda tahrirlanmaydi
        maxLength: 10,
      },
      {
        id: "end",
        label: "Тугаш",
        accessor: "end" as keyof TableWorkItem,
        width: 120,
        editable: (row: TableWorkItem) => !row.isResource, // YANGI: Resurslarda tahrirlanmaydi
        maxLength: 10,
      },
      {
        id: "comment",
        label: "Изоҳ",
        accessor: "comment" as keyof TableWorkItem,
        width: 150,
        editable: true,
        maxLength: 100,
      },
    ],
    actions: [
      {
        label: "Saqlash",
        icon: <Save size={16} />,
        onClick: handleSaveRow,
        show: (row: TableWorkItem) => modifiedRows.has(row.id),
        variant: "ghost" as const,
      },
      {
        label: "O'chirish",
        icon: <Trash2 size={16} />,
        onClick: handleDelete,
        variant: "ghost" as const,
      },
      {
        label: "Resurs qo'shish",
        icon: <Plus size={16} />,
        onClick: (row: TableWorkItem) => handleAddNewResource(row.id),
        show: (row: TableWorkItem) => !row.isResource, // YANGI: Faqat ota qatorlarda ko'rinadi
        variant: "ghost" as const,
      },
    ],
    enablePagination: false,
    emptyMessage: "Ishlar topilmadi",
  };

  return (
      <div className="w-full space-y-4">
        {/* Header - Navigation Tabs */}
        <div className="w-fit bg-white rounded-lg shadow-sm border p-2">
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
        <div className="flex items-center w-full gap-2">
          <Input
            placeholder="Qidirish..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="flex-1"
          />

          <Select
            value={selectedBuilding || "all"}
            onValueChange={(value) =>
              setSelectedBuilding(value === "all" ? null : value)
            }
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Bino" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Barchasi</SelectItem>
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
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Bo'lim" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Barchasi</SelectItem>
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
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Kategoriya" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Barchasi</SelectItem>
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
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Holat" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Barchasi</SelectItem>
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
            onClick={() => setOpenImportStep1(true)}
          >
            <Upload className="mr-2 h-4 w-4" />
            Import
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setOpenExport(true)}
          >
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
          <Button size="sm" onClick={handleAddNew} style={{ backgroundColor: '#635bff' }} className="hover:opacity-90 text-white">
            <Plus className="mr-2 h-4 w-4" />
            Янги иш
          </Button>
        </div>

        {/* Table */}
        {loading ? (
          <div className="text-center py-8">Yuklanmoqda...</div>
        ) : (
          <div className="w-full overflow-x-auto">
            <DataTree
              data={data}
              config={config}
              onCellEdit={handleCellEdit}
              modifiedRows={Array.from(modifiedRows)}
              startIndex={page * pageSize}
              onExpand={loadChildren}
            />

            {/* Pagination */}
            {total > 0 && (
              <div className="flex items-center justify-between px-2 py-4 border-t bg-white rounded-b-lg">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <span>
                    Jami: <strong>{total}</strong> ta
                  </span>
                  <span className="text-gray-400">•</span>
                  <span>
                    Sahifa: <strong>{page + 1}</strong> / {totalPages}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">Sahifada:</span>
                  <Select
                    value={String(pageSize)}
                    onValueChange={handlePageSizeChange}
                  >
                    <SelectTrigger className="w-20 h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="20">20</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                      <SelectItem value="100">100</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(0)}
                    disabled={page === 0}
                    className="h-8 w-8 p-0"
                  >
                    <ChevronsLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(page - 1)}
                    disabled={page === 0}
                    className="h-8 w-8 p-0"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <div className="flex items-center gap-1 mx-2">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNumber: number;
                      if (totalPages <= 5) {
                        pageNumber = i;
                      } else if (page < 3) {
                        pageNumber = i;
                      } else if (page >= totalPages - 3) {
                        pageNumber = totalPages - 5 + i;
                      } else {
                        pageNumber = page - 2 + i;
                      }

                      return (
                        <Button
                          key={pageNumber}
                          variant={page === pageNumber ? "default" : "outline"}
                          size="sm"
                          onClick={() => handlePageChange(pageNumber)}
                          className="h-8 w-8 p-0"
                        >
                          {pageNumber + 1}
                        </Button>
                      );
                    })}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(page + 1)}
                    disabled={page >= totalPages - 1}
                    className="h-8 w-8 p-0"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(totalPages - 1)}
                    disabled={page >= totalPages - 1}
                    className="h-8 w-8 p-0"
                  >
                    <ChevronsRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}


      {/* STEP 1: Tanlash */}
      <AlertDialog open={openImportStep1} onOpenChange={setOpenImportStep1}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Маълумотларни импорт қилиш</AlertDialogTitle>
            <AlertDialogDescription>
              Объект бўлимини танланг
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="mt-3">
            <label className="text-sm font-medium">Объект бўлими</label>
            <Select
              value={selectedSection || undefined}
              onValueChange={(v) => setSelectedSection(v)}
            >
              <SelectTrigger className="mt-2">
                <SelectValue placeholder="Tanlang" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="New Park">New Park</SelectItem>
                <SelectItem value="Mega Mall">Mega Mall</SelectItem>
                <SelectItem value="Business Center">Business Center</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <p className="text-gray-600 text-sm mt-4">
            Танланган объект бўлимига маълумотлар юкланади. Давом этишдан олдин
            тўғри бўлимни танлаганингизга ишонч ҳосил қилинг.
          </p>

          <AlertDialogFooter className="mt-6">
            <AlertDialogCancel>Бекор қилиш</AlertDialogCancel>
            <Button onClick={handleContinueStep1}>Давом этиш</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

            {/* STEP 2: Fayl yuklash */}
      <AlertDialog open={openImportStep2} onOpenChange={setOpenImportStep2}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Маълумотларни импорт қилиш</AlertDialogTitle>
            <AlertDialogDescription>Excel файлни юкланг</AlertDialogDescription>
          </AlertDialogHeader>

          <div className="mt-4 border rounded-lg p-4 bg-gray-50 text-center">
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              id="file-upload"
              className="hidden"
              onChange={handleFileChange}
            />
            <label
              htmlFor="file-upload"
              className="cursor-pointer text-blue-600 hover:underline font-medium"
            >
              Файл танлаш
            </label>
            <p className="text-sm text-gray-500 mt-1">
              .xlsx, .xls ёки .csv форматидаги файлларни юкланг
            </p>
          </div>

          {file && (
            <p className="text-sm mt-2 text-center text-green-600">
              ✅ {file.name} tanlandi
            </p>
          )}

          <div className="mt-5 text-sm text-gray-700">
            <strong>Объект бўлими:</strong> {selectedSection}
          </div>

          <AlertDialogFooter className="mt-6">
            <AlertDialogCancel>Бекор қилиш</AlertDialogCancel>
            <Button
              onClick={() => {
                setOpenImportStep2(false);
              }}
            >
              Юклаш
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

        {/* Export Dialog */}
       <AlertDialog open={openExport} onOpenChange={setOpenExport}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Экспорт</AlertDialogTitle>
            <AlertDialogDescription>
              Маълумотлар Excel файлга юкланмоқда...
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setOpenExport(false)}>
              OK
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

        {/* Add Work Dialog */}
        <AlertDialog open={openAddWork} onOpenChange={setOpenAddWork}>
          <AlertDialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <form onSubmit={handleSubmitWork(onSubmitWork)}>
              <AlertDialogHeader className="pb-3 border-b">
                <div className="flex items-center justify-between">
                  <AlertDialogTitle className="text-lg font-semibold">
                    Янги иш қўшиш
                  </AlertDialogTitle>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0"
                    onClick={() => setOpenAddWork(false)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </AlertDialogHeader>

              <div className="py-4 space-y-4">
                {/* Asosiy ma'lumotlar */}
                <div className="space-y-3">
                  <h3 className="text-base font-medium text-gray-700 border-b pb-1">
                    Asosiy ma'lumotlar
                  </h3>
                  <div className="grid grid-cols-1 gap-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium text-gray-700">
                          Категория номи *
                        </label>
                        <Input
                          {...registerWork("categoryName")}
                          className="mt-1 h-9 text-sm border-gray-300 focus:ring-2 focus:ring-blue-500 rounded-md"
                          placeholder="Kategoriya"
                        />
                        {workErrors.categoryName && (
                          <p className="text-xs text-red-500 mt-1">
                            {workErrors.categoryName.message}
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-700">
                          Ресурс коди *
                        </label>
                        <Input
                          {...registerWork("workCode")}
                          className="mt-1 h-9 text-sm border-gray-300 focus:ring-2 focus:ring-blue-500 rounded-md"
                          placeholder="Kod"
                        />
                        {workErrors.workCode && (
                          <p className="text-xs text-red-500 mt-1">
                            {workErrors.workCode.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-medium text-gray-700">
                        Иш тури номи *
                      </label>
                      <Input
                        {...registerWork("workTypeName")}
                        className="mt-1 h-9 text-sm border-gray-300 focus:ring-2 focus:ring-blue-500 rounded-md"
                        placeholder="Ish turi"
                      />
                      {workErrors.workTypeName && (
                        <p className="text-xs text-red-500 mt-1">
                          {workErrors.workTypeName.message}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium text-gray-700">
                          Иш бирлиги *
                        </label>
                        <Select
                          onValueChange={(value) =>
                            setWorkValue("workTypeUnit", value)
                          }
                        >
                          <SelectTrigger className="mt-1 h-9 text-sm border-gray-300 focus:ring-2 focus:ring-blue-500 rounded-md">
                            <SelectValue placeholder="Birlik" />
                          </SelectTrigger>
                          <SelectContent>
                            {units.map((unit) => (
                              <SelectItem key={unit.id} value={unit.code}>
                                {unit.name
                                  ? `${unit.name} (${unit.code})`
                                  : unit.code}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {workErrors.workTypeUnit && (
                          <p className="text-xs text-red-500 mt-1">
                            {workErrors.workTypeUnit.message}
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-700">
                          Ҳолати *
                        </label>
                        <Select
                          onValueChange={(value) =>
                            setWorkValue("status", value)
                          }
                        >
                          <SelectTrigger className="mt-1 h-9 text-sm border-gray-300 focus:ring-2 focus:ring-blue-500 rounded-md">
                            <SelectValue placeholder="Holat" />
                          </SelectTrigger>
                          <SelectContent>
                            {STATUS_OPTIONS.map((status) => (
                              <SelectItem
                                key={status.value}
                                value={status.value}
                              >
                                {status.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {workErrors.status && (
                          <p className="text-xs text-red-500 mt-1">
                            {workErrors.status.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-medium text-gray-700">
                        Объект бўлими *
                      </label>
                      <Select
                        onValueChange={(value) =>
                          setWorkValue("buildingSectionId", Number(value))
                        }
                      >
                        <SelectTrigger className="mt-1 h-9 text-sm border-gray-300 focus:ring-2 focus:ring-blue-500 rounded-md">
                          <SelectValue placeholder="Bo'lim" />
                        </SelectTrigger>
                        <SelectContent>
                          {sectionOptions.map((section) => (
                            <SelectItem
                              key={section.value}
                              value={section.value}
                            >
                              {section.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {workErrors.buildingSectionId && (
                        <p className="text-xs text-red-500 mt-1">
                          {workErrors.buildingSectionId.message}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Qo'shimcha ma'lumotlar */}
                <div className="space-y-3">
                  <h3 className="text-base font-medium text-gray-700 border-b pb-1">
                    Qo'shimcha ma'lumotlar
                  </h3>
                  <div className="grid grid-cols-1 gap-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium text-gray-700">
                          Миқдори *
                        </label>
                        <Input
                          type="number"
                          {...registerWork("amount", { valueAsNumber: true })}
                          className="mt-1 h-9 text-sm border-gray-300 focus:ring-2 focus:ring-blue-500 rounded-md"
                          placeholder="Miqdor"
                        />
                        {workErrors.amount && (
                          <p className="text-xs text-red-500 mt-1">
                            {workErrors.amount.message}
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-700">
                          Бирлик нарх *
                        </label>
                        <Input
                          type="number"
                          {...registerWork("unitPrice", {
                            valueAsNumber: true,
                          })}
                          className="mt-1 h-9 text-sm border-gray-300 focus:ring-2 focus:ring-blue-500 rounded-md"
                          placeholder="Narx"
                        />
                        {workErrors.unitPrice && (
                          <p className="text-xs text-red-500 mt-1">
                            {workErrors.unitPrice.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-medium text-gray-700">
                        Пул бирлиги (ixtiyoriy)
                      </label>
                      <Select
                        onValueChange={(value) =>
                          setWorkValue(
                            "moneyTypeId",
                            value ? Number(value) : null
                          )
                        }
                      >
                        <SelectTrigger className="mt-1 h-9 text-sm border-gray-300 focus:ring-2 focus:ring-blue-500 rounded-md">
                          <SelectValue placeholder="Pul birligi" />
                        </SelectTrigger>
                        <SelectContent>
                          {moneyTypes.map((money: MoneyTypeItem) => (
                            <SelectItem key={money.id} value={String(money.id)}>
                              {money.name} ({money.code})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {workErrors.moneyTypeId && (
                        <p className="text-xs text-red-500 mt-1">
                          {workErrors.moneyTypeId.message}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium text-gray-700">
                          Бошланиш санаси *
                        </label>
                        <Input
                          type="date"
                          {...registerWork("start")}
                          className="mt-1 h-9 text-sm border-gray-300 focus:ring-2 focus:ring-blue-500 rounded-md"
                        />
                        {workErrors.start && (
                          <p className="text-xs text-red-500 mt-1">
                            {workErrors.start.message}
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-700">
                          Тугаш санаси *
                        </label>
                        <Input
                          type="date"
                          {...registerWork("end")}
                          className="mt-1 h-9 text-sm border-gray-300 focus:ring-2 focus:ring-blue-500 rounded-md"
                        />
                        {workErrors.end && (
                          <p className="text-xs text-red-500 mt-1">
                            {workErrors.end.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-medium text-gray-700">
                        Изоҳ (ixtiyoriy)
                      </label>
                      <Input
                        {...registerWork("comment")}
                        className="mt-1 h-9 text-sm border-gray-300 focus:ring-2 focus:ring-blue-500 rounded-md"
                        placeholder="Izoh"
                      />
                      {workErrors.comment && (
                        <p className="text-xs text-red-500 mt-1">
                          {workErrors.comment.message}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <AlertDialogFooter className="mt-4 flex justify-end gap-2 pt-2 border-t">
                <AlertDialogCancel
                  type="button"
                  className="h-9 text-sm hover:bg-gray-100"
                >
                  Бекор қилиш
                </AlertDialogCancel>
                <Button
                  type="submit"
                  disabled={isSubmittingWork}
                  className="h-9 text-sm bg-blue-600 hover:bg-blue-700"
                >
                  {isSubmittingWork ? "Yuklanmoqda..." : "Қўшиш"}
                </Button>
              </AlertDialogFooter>
            </form>
          </AlertDialogContent>
        </AlertDialog>

        {/* Add Resource Dialog */}
        <AlertDialog open={openAddResource} onOpenChange={setOpenAddResource}>
          <AlertDialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <form onSubmit={handleSubmitResource(onSubmitResource)}>
              <AlertDialogHeader className="pb-3 border-b">
                <div className="flex items-center justify-between">
                  <AlertDialogTitle className="text-lg font-semibold">
                    Янги ресурс қўшиш
                  </AlertDialogTitle>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0"
                    onClick={() => setOpenAddResource(false)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </AlertDialogHeader>

              <div className="py-4 space-y-4">
                {/* Asosiy ma'lumotlar */}
                <div className="space-y-3">
                  <h3 className="text-base font-medium text-gray-700 border-b pb-1">
                    Asosiy ma'lumotlar
                  </h3>
                  <div className="grid grid-cols-1 gap-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium text-gray-700">
                          Тури *
                        </label>
                        <Input
                          {...registerResource("type")}
                          className="mt-1 h-9 text-sm border-gray-300 focus:ring-2 focus:ring-blue-500 rounded-md"
                          placeholder="Tur"
                        />
                        {resourceErrors.type && (
                          <p className="text-xs text-red-500 mt-1">
                            {resourceErrors.type.message}
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-700">
                          Ресурс коди *
                        </label>
                        <Input
                          {...registerResource("resourceCode")}
                          className="mt-1 h-9 text-sm border-gray-300 focus:ring-2 focus:ring-blue-500 rounded-md"
                          placeholder="Kod"
                        />
                        {resourceErrors.resourceCode && (
                          <p className="text-xs text-red-500 mt-1">
                            {resourceErrors.resourceCode.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-medium text-gray-700">
                        Ресурс номи *
                      </label>
                      <Input
                        {...registerResource("resourceName")}
                        className="mt-1 h-9 text-sm border-gray-300 focus:ring-2 focus:ring-blue-500 rounded-md"
                        placeholder="Resurs nomi"
                      />
                      {resourceErrors.resourceName && (
                        <p className="text-xs text-red-500 mt-1">
                          {resourceErrors.resourceName.message}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium text-gray-700">
                          Бирлиги
                        </label>
                        <Select
                          onValueChange={(value) =>
                            setResourceValue("unit", value || null)
                          }
                        >
                          <SelectTrigger className="mt-1 h-9 text-sm border-gray-300 focus:ring-2 focus:ring-blue-500 rounded-md">
                            <SelectValue placeholder="Birlik" />
                          </SelectTrigger>
                          <SelectContent>
                            {units.map((unit) => (
                              <SelectItem key={unit.id} value={unit.code}>
                                {unit.name
                                  ? `${unit.name} (${unit.code})`
                                  : unit.code}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {resourceErrors.unit && (
                          <p className="text-xs text-red-500 mt-1">
                            {resourceErrors.unit.message}
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-700">
                          Пул бирлиги *
                        </label>
                        <Select
                          onValueChange={(value) =>
                            setResourceValue("moneyTypeId", Number(value))
                          }
                        >
                          <SelectTrigger className="mt-1 h-9 text-sm border-gray-300 focus:ring-2 focus:ring-blue-500 rounded-md">
                            <SelectValue placeholder="Pul birligi" />
                          </SelectTrigger>
                          <SelectContent>
                            {moneyTypes.map((money: MoneyTypeItem) => (
                              <SelectItem
                                key={money.id}
                                value={String(money.id)}
                              >
                                {money.name} ({money.code})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {resourceErrors.moneyTypeId && (
                          <p className="text-xs text-red-500 mt-1">
                            {resourceErrors.moneyTypeId.message}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Qo'shimcha ma'lumotlar */}
                <div className="space-y-3">
                  <h3 className="text-base font-medium text-gray-700 border-b pb-1">
                    Qo'shimcha ma'lumotlar
                  </h3>
                  <div className="grid grid-cols-1 gap-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium text-gray-700">
                          Миқдори *
                        </label>
                        <Input
                          type="number"
                          {...registerResource("amount", {
                            valueAsNumber: true,
                          })}
                          className="mt-1 h-9 text-sm border-gray-300 focus:ring-2 focus:ring-blue-500 rounded-md"
                          placeholder="Miqdor"
                        />
                        {resourceErrors.amount && (
                          <p className="text-xs text-red-500 mt-1">
                            {resourceErrors.amount.message}
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-700">
                          Бирлик нарх *
                        </label>
                        <Input
                          type="number"
                          {...registerResource("unitPrice", {
                            valueAsNumber: true,
                          })}
                          className="mt-1 h-9 text-sm border-gray-300 focus:ring-2 focus:ring-blue-500 rounded-md"
                          placeholder="Narx"
                        />
                        {resourceErrors.unitPrice && (
                          <p className="text-xs text-red-500 mt-1">
                            {resourceErrors.unitPrice.message}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <AlertDialogFooter className="mt-4 flex justify-end gap-2 pt-2 border-t">
                <AlertDialogCancel
                  type="button"
                  className="h-9 text-sm hover:bg-gray-100"
                >
                  Бекор қилиш
                </AlertDialogCancel>
                <Button
                  type="submit"
                  disabled={isSubmittingResource}
                  className="h-9 text-sm bg-blue-600 hover:bg-blue-700"
                >
                  {isSubmittingResource ? "Yuklanmoqda..." : "Қўшиш"}
                </Button>
              </AlertDialogFooter>
            </form>
          </AlertDialogContent>
        </AlertDialog>
      </div>
  );
};

export default WorkPlan;
