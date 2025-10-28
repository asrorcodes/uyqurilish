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
  ChevronLeft,
  ChevronRight,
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

const RESOURCE_TYPE_OPTIONS = [
  { label: "Иш", value: "WORK" },
  { label: "Материал", value: "MATERIAL" },
  { label: "Асбоб", value: "INSTRUMENT" },
  { label: "Иш ҳақи", value: "SALARY" },
  { label: "Бошқа", value: "OTHER" },
];

const WorkPlan = () => {
  // Dialogs
  const [openImportStep1, setOpenImportStep1] = useState(false);
  const [openImportStep2, setOpenImportStep2] = useState(false);
  const [openExport, setOpenExport] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [tempIdCounter, setTempIdCounter] = useState<number>(-1); // Yangi qatorlar uchun temporary ID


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
    console.log(`🔧 handleCellEdit: id=${numericId}, field=${field}, value=`, value);
    setData((prev) =>
      prev.map((item) => {
        // Asosiy elementni tekshirish
        if (item.id === numericId) {
          setModifiedRows((rows) => new Set(rows).add(numericId));
          console.log(`✅ Updated main item: ${item.workTypeName || 'N/A'}`);
          return { ...item, [field]: value, isModified: true };
        }
        // Children ichidagi elementni tekshirish
        if (item.children && item.children.length > 0) {
          let childUpdated = false;
          const updatedChildren = item.children.map((child) => {
            if (child.id === numericId) {
              setModifiedRows((rows) => new Set(rows).add(numericId));
              childUpdated = true;
              console.log(`✅ Updated child resource: ${child.workTypeName || 'N/A'}, parent: ${item.workTypeName || 'N/A'}`);
              return { ...child, [field]: value, isModified: true };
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
    const newRow: TableWorkItem = {
      id: tempIdCounter,
      categoryName: "",
      workCode: "",
      workTypeName: "",
      workTypeUnit: "",
      amount: 0,
      unitPrice: 0,
      moneyTypeId: null,
      moneyType: "",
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
    const newResource: TableWorkItem = {
      id: tempIdCounter,
      categoryName: "WORK", // Type - default value
      workCode: "", // Resource Code
      workTypeName: "", // Resource Name
      workTypeUnit: "",
      amount: 0,
      unitPrice: 0,
      moneyTypeId: null,
      moneyType: "",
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

  const moneyTypeOptions = moneyTypes.map((money: MoneyTypeItem) => ({
    label: `${money.name} (${money.code})`,
    value: String(money.id),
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
                placeholder="Tur"
                allowCustomValue={false}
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
                placeholder="Kategoriya"
                allowCustomValue={true}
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
        editable: (row: TableWorkItem) => !row.isResource,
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
              placeholder="Bo'lim tanlang"
              allowCustomValue={false}
            />
          );
        },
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
            placeholder="Qidirish..."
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
            <SelectTrigger className="w-[100px]">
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
            <SelectTrigger className="w-[100px]">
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
            <SelectTrigger className="w-[100px]">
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

      </div>
  );
};

export default WorkPlan;
