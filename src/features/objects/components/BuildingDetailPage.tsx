import { useState, useEffect, useCallback, lazy, Suspense } from "react";
import {
  useParams,
  useNavigate,
  Link,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowLeft,
  Home,
  Folder,
  Plus,
  Trash2,
  Edit,
  FileText,
  Image as ImageIcon,
  Eye,
  LayoutGrid,
  Package,
  LogOut,
  BarChart2,
  FileStack,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppToast } from "@/components/common/Toast";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import {
  buildingsGet,
  buildingDelete,
  buildingUpdate,
  buildingGet,
} from "../api/buildingApi";
import type {
  BuildingItem,
  BuildingUpdateRequest,
} from "../types/building";
import {
  getBuildingDocumentsByCategory,
} from "../types/building";
import {
  getBuildingSectionsByBuildingId,
  createBuildingSection,
  deleteBuildingSection,
  updateBuildingSection,
  type BuildingSectionCreateRequest,
  type BuildingSectionUpdateRequest,
} from "@/shared/common/buildingSectionApi";
import { uploadFiles, deleteFile } from "../api/buildingApi";
import type { BuildingSection } from "@/types/buildSection";
import { useMoneyTypes } from "@/features/employees/hooks/useEmployees";
import { BuildingSectionDialog } from "./BuildingSectionDialog";
import { BuildingDialog } from "./BuildingDialog";
import { ImagePreviewDialog } from "@/features/resources/components/ImagePreviewDialog";
import { ConfirmDialog } from "@/components/common/AlertDialog/ConfirmDialog";
import { NotificationBell } from "@/components/websocket/NotificationBell";
import TasksBoardPage from "@/features/tasks/pages/board/components/TasksBoardPage";
import WorkPlan from "@/features/tasks/pages/work-plan/components/WorkPlan";
import { BuildingReportsTab } from "./BuildingReportsTab";
import { BuildingDocumentsTab } from "./BuildingDocumentsTab";
import { useResourcesTab } from "@/features/resources/hooks/useResourcesTab";
import { ResourcesPageLoadingState } from "@/features/resources/components/ResourcesPageLoadingState";
import { cn } from "@/lib/utils";

const Materials = lazy(
  () => import("@/features/resources/pages/materials/components/Materials"),
);
const Instruments = lazy(
  () => import("@/features/resources/pages/instruments/components/Instruments"),
);
const Technologies = lazy(
  () =>
    import("@/features/resources/pages/technologies/components/Technologies"),
);

const BuildingDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useAppToast();
  const { tab: resourcesTab } = useResourcesTab();
  const { user, logout } = useAuthStore();
  const { moneyTypes } = useMoneyTypes();
  const isPTO = user?.roles?.includes("PTO");
  const isAccountant = user?.roles?.includes("ACCOUNTANT");
  const [showPtoLogoutDialog, setShowPtoLogoutDialog] = useState(false);
  const [activePtoTab, setActivePtoTab] = useState<
    "sections" | "board" | "work-plan" | "resources" | "reports" | "documents"
  >("sections");

  const buildingId = id ? parseInt(id) : null;

  // PTO: URL ?tab=board yoki ?tab=resources dan active tab ni sinxronlash
  useEffect(() => {
    if (!isPTO || !id) return;
    const tab = searchParams.get("tab");
    if (
      tab === "board" ||
      tab === "resources" ||
      tab === "sections" ||
      tab === "work-plan" ||
      tab === "reports" ||
      tab === "documents"
    ) {
      setActivePtoTab(
        tab as
          | "sections"
          | "board"
          | "work-plan"
          | "resources"
          | "reports"
          | "documents",
      );
    }
  }, [isPTO, id, searchParams]);

  // States
  const [sections, setSections] = useState<BuildingSection[]>([]);
  const [selectedSection, setSelectedSection] =
    useState<BuildingSection | null>(null);
  const [sectionsLoading, setSectionsLoading] = useState(false);
  const [sectionDialogOpen, setSectionDialogOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<BuildingSection | null>(
    null,
  );
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteSectionOpen, setDeleteSectionOpen] = useState(false);
  const [buildingDialogOpen, setBuildingDialogOpen] = useState(false);
  const [deleteImageOpen, setDeleteImageOpen] = useState(false);
  const [deleteFileOpen, setDeleteFileOpen] = useState(false);
  const [filePath, setFilePath] = useState<string>("");
  const [fileName, setFileName] = useState<string>("");
  const [imagePath, setImagePath] = useState<string>("");
  const [imageName, setImageName] = useState<string>("");

  // File upload states
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadingDocuments, setUploadingDocuments] = useState(false);

  // Image preview states
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [previewImageName, setPreviewImageName] = useState<string>("");

  // States for building
  const [building, setBuilding] = useState<BuildingItem | null>(null);
  const [buildingLoading, setBuildingLoading] = useState(true);
  const [buildingError, setBuildingError] = useState<string | null>(null);

  // Obyektni yuklash (ID bo‘yicha); hujjat yuklagandan keyin qayta chaqirish uchun
  const loadBuilding = useCallback(async () => {
    if (!buildingId || !id) {
      setBuilding(null);
      setBuildingLoading(false);
      return;
    }
    setBuildingLoading(true);
    setBuildingError(null);
    try {
      const response = await buildingGet(id);
      if (response) {
        setBuilding(response);
      } else {
        setBuildingError("Obyekt topilmadi");
      }
    } catch (error: any) {
      console.error("Error loading building:", error);
      setBuildingError(error?.message || "Obyekt yuklashda xatolik");
    } finally {
      setBuildingLoading(false);
    }
  }, [buildingId, id]);

  useEffect(() => {
    loadBuilding();
  }, [loadBuilding]);

  // Load sections
  useEffect(() => {
    if (buildingId) {
      loadSections();
    }
  }, [buildingId]);

  const loadSections = async () => {
    if (!buildingId) return;
    setSectionsLoading(true);
    try {
      const response = await getBuildingSectionsByBuildingId(buildingId);
      setSections(response.data || []);
    } catch (error) {
      console.error("Error loading sections:", error);
      toast.error("Xatolik", "Bo'limlarni yuklashda xatolik");
    } finally {
      setSectionsLoading(false);
    }
  };

  const formatCurrency = (amount: number, moneyType: string) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: moneyType === "USD" ? "USD" : "UZS",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatFileSize = (bytes: string) => {
    const size = parseInt(bytes);
    if (isNaN(size)) return bytes;

    if (size < 1024) return size + " B";
    if (size < 1024 * 1024) return (size / 1024).toFixed(1) + " KB";
    return (size / (1024 * 1024)).toFixed(1) + " MB";
  };

  const handleAddSection = () => {
    setEditingSection(null);
    setSectionDialogOpen(true);
  };

  const handleEditSection = (section: BuildingSection) => {
    setEditingSection(section);
    setSectionDialogOpen(true);
  };

  const handleDeleteSection = async (section: BuildingSection) => {
    setSelectedSection(section);
    setDeleteSectionOpen(true);
  };

  const handleEditBuilding = () => {
    setBuildingDialogOpen(true);
  };

  const handleDeleteBuilding = async () => {
    if (!building || !buildingId) return;

    try {
      await buildingDelete(buildingId);
      toast.success("Муваффақиятли", "Obyekt ўчирилди");
      navigate("/objects");
    } catch (error: any) {
      toast.error(
        "Xatolik",
        error?.response?.data?.message || "Ўчиришда хатолик",
      );
    }
  };

  const confirmDeleteSection = async () => {
    if (!selectedSection) return;

    try {
      await deleteBuildingSection(selectedSection.id);
      toast.success("Муваффақиятли", "Бўлим ўчирилди");
      await loadSections();
    } catch (error: any) {
      toast.error(
        "Xatolik",
        error?.response?.data?.message || "Ўчиришда хатолик",
      );
    }
  };

  const reloadBuilding = async () => {
    if (!buildingId) return;
    try {
      const response = await buildingsGet({
        page: 0,
        size: 1000,
      });
      const updatedBuilding = response.data?.find((b) => b.id === buildingId);
      if (updatedBuilding) {
        setBuilding(updatedBuilding);
      }
    } catch (error) {
      console.error("Error reloading building:", error);
    }
  };

  const handleImageUpload = async (files: FileList | File[]) => {
    if (!buildingId) return;

    const imageFiles = Array.from(files).filter((file) =>
      file.type.startsWith("image/"),
    );

    if (imageFiles.length === 0) {
      toast.error("Xatolik", "Iltimos, rasm fayllarini tanlang");
      return;
    }

    setUploadingImages(true);
    try {
      await uploadFiles("BUILDING", buildingId, imageFiles);
      toast.success("Муваффақиятли", `${imageFiles.length} ta rasm yuklandi`);
      await reloadBuilding();
    } catch (error: any) {
      console.error("Image upload error:", error);
      toast.error(
        "Xatolik",
        error?.response?.data?.message || "Rasm yuklashda xatolik",
      );
    } finally {
      setUploadingImages(false);
    }
  };

  const handleDocumentUpload = async (files: FileList | File[]) => {
    if (!buildingId) return;

    const documentFiles = Array.from(files);

    if (documentFiles.length === 0) {
      toast.error("Xatolik", "Iltimos, hujjat fayllarini tanlang");
      return;
    }

    setUploadingDocuments(true);
    try {
      await uploadFiles("BUILDING", buildingId, documentFiles);
      toast.success(
        "Муваффақиятли",
        `${documentFiles.length} ta hujjat yuklandi`,
      );
      await reloadBuilding();
    } catch (error: any) {
      console.error("Document upload error:", error);
      toast.error(
        "Xatolik",
        error?.response?.data?.message || "Hujjat yuklashda xatolik",
      );
    } finally {
      setUploadingDocuments(false);
    }
  };

  const handleDeleteFile = async (filePath: string, fileName: string) => {
    setFilePath(filePath);
    setFileName(fileName);
    setDeleteFileOpen(true);
  };
  const handleDeleteImage = async (filePath: string, fileName: string) => {
    setImagePath(filePath);
    setImageName(fileName);
    setDeleteImageOpen(true);
  };

  const handleImageFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleImageUpload(e.target.files);
    }
  };

  const handleDocumentFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleDocumentUpload(e.target.files);
    }
  };

  const confirmDeleteImage = async () => {
    try {
      await deleteFile(imagePath);
      toast.success("Муваффақиятли", "Расм ўчирилди");
      await reloadBuilding();
    } catch (error: any) {
      toast.error(
        "Хатолик",
        error?.response?.data?.message || "Расмни ўчиришда хатолик",
      );
    }
  };

  const confirmDeleteFile = async () => {
    try {
      await deleteFile(filePath);
      toast.success("Муваффақиятли", "Файл ўчирилди");
      await reloadBuilding();
    } catch (error: any) {
      toast.error(
        "Хатолик",
        error?.response?.data?.message || "Файлни ўчиришда хатолик",
      );
    }
  };

  if (buildingLoading) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Yuklanmoqda...</p>
        </div>
      </div>
    );
  }

  if (buildingError || !building) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center text-red-600">
          <p className="text-lg font-semibold mb-2">Xatolik yuz berdi</p>
          <p>{buildingError || "Obyekt topilmadi"}</p>
          <Button onClick={() => navigate("/objects")} className="mt-4">
            Orqaga
          </Button>
        </div>
      </div>
    );
  }

  const completionPercent = building.completionPercent || 0;
  const safeCompletionPercent = Math.max(0, Math.min(100, completionPercent));

  return (
    <div className="w-full h-full flex flex-col bg-white">
      {/* Breadcrumb + Actions */}
      <div className="flex-shrink-0 border-b bg-white px-6 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Link to="/" className="hover:text-gray-900">
              <Home size={16} />
            </Link>
            <span>/</span>
            <Link to="/objects" className="hover:text-gray-900">
              Объектлар
            </Link>
            <span>/</span>
            <span className="text-gray-900 font-medium">{building.name}</span>
          </div>
          <div className="flex items-center gap-2">
            {isPTO && <NotificationBell />}
            {!isAccountant && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleEditBuilding}
                  className="flex items-center gap-2"
                >
                  <Edit size={16} />
                  Таҳрирлаш
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setDeleteDialogOpen(true);
                  }}
                  className="flex items-center gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 size={16} />
                  Ўчириш
                </Button>
              </>
            )}
            {isPTO && (
              <Button
                variant="outline"
                size="sm"
                className="gap-2 border-gray-200 hover:bg-gray-50 hover:border-gray-300"
                onClick={() => setShowPtoLogoutDialog(true)}
              >
                <LogOut size={16} />
                Чиқиш
              </Button>
            )}
          </div>
        </div>
      </div>

      {isPTO && (
        <ConfirmDialog
          open={showPtoLogoutDialog}
          onOpenChange={setShowPtoLogoutDialog}
          onConfirm={() => {
            logout();
            setShowPtoLogoutDialog(false);
          }}
          title="Ростан чиқишни хоҳлайсизми?"
          description="Тизимдан чиқишни тасдиқлайсизми?"
          confirmText="Тасдиқлаш"
          cancelText="Бекор қилиш"
          variant="destructive"
        />
      )}

      {/* Content */}
      <div className="flex-1 py-2 px-6 space-y-6">
        {/* Header and Financial Info Row */}
        <div className="flex flex-col lg:flex-row items-center gap-6 border-b border-gray-200">
          {/* Left: Header */}
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              {building.name}
            </h1>
          </div>

          {/* Right: Financial Info */}
          <div className="grid grid-cols-2 md:grid-cols-8 gap-6 lg:flex-shrink-0">
            {/* Shartnoma */}
            <div className="flex-shrink-0">
              <p className="text-sm text-gray-600 mb-1">Шартнома</p>
              <p className="font-medium text-gray-900">
                {building.contractNumber || "—"}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Бошланиш санаси</p>
              <p className="font-medium text-gray-900">
                {formatDate(building.startDate)}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Тугаш санаси</p>
              <p className="font-medium text-gray-900">
                {formatDate(building.endDate)}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Жами</p>
              <p className="font-medium text-gray-900">
                {formatCurrency(
                  building.totalValue || 0,
                  building.totalAmountMoney || "UZS",
                )}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Ишлатилган</p>
              <p className="font-medium text-blue-600">
                {(building.usedMoneyAmount || 0).toLocaleString("en-Us", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Кутилмоқда</p>
              <p className="font-medium text-blue-600">
                {building.pendingMoneyAmount.toLocaleString("en-Us", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Қолган</p>
              <p className="font-medium text-green-600">
                {(
                  Number(building.totalValue) - Number(building.usedMoneyAmount)
                ).toLocaleString("en-US", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}
              </p>
            </div>
            <div className="flex-1 max-w-md flex flex-col gap-3">
              <div className="flex items-center justify-between text-sm text-gray-600">
                <span className="font-medium">Битганлиги</span>
                <span className="font-semibold text-orange-600">
                  {safeCompletionPercent.toLocaleString("en-Us", {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 0,
                  })}
                  %
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-orange-500 h-2 rounded-full transition-all"
                  style={{ width: `${safeCompletionPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Sections / Board / Resources (PTO tabs) */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div className="flex flex-wrap items-center gap-2">
              {isPTO && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 border-gray-200 hover:bg-gray-50 hover:border-gray-300"
                    onClick={() => navigate("/objects")}
                  >
                    <ArrowLeft className="size-4" />
                    Орқага
                  </Button>

                  <Button
                    variant={
                      activePtoTab === "sections" ? "default" : "outline"
                    }
                    size="sm"
                    className={cn(
                      "gap-2 font-medium transition-colors",
                      activePtoTab === "sections"
                        ? "bg-[#635bff] text-white border-2 border-[#635bff] hover:bg-[#5548e6] hover:border-[#5548e6] hover:text-white shadow-sm"
                        : "border-gray-200 hover:bg-gray-50 hover:border-gray-300",
                    )}
                    onClick={() => setActivePtoTab("sections")}
                  >
                    <Folder className="size-4" />
                    Бўлимлар
                  </Button>

                  <Button
                    variant={activePtoTab === "board" ? "default" : "outline"}
                    size="sm"
                    className={cn(
                      "gap-2 font-medium transition-colors",
                      activePtoTab === "board"
                        ? "bg-[#635bff] text-white border-2 border-[#635bff] hover:bg-[#5548e6] hover:border-[#5548e6] hover:text-white shadow-sm"
                        : "border-gray-200 hover:bg-gray-50 hover:border-gray-300",
                    )}
                    onClick={() => {
                      setActivePtoTab("board");
                      if (id) {
                        navigate(`/objects/${id}?buildingId=${id}`, {
                          replace: true,
                        });
                      }
                    }}
                  >
                    <LayoutGrid className="size-4" />
                    Ишлар доскаси
                  </Button>

                  <Button
                    variant={
                      activePtoTab === "work-plan" ? "default" : "outline"
                    }
                    size="sm"
                    className={cn(
                      "gap-2 font-medium transition-colors",
                      activePtoTab === "work-plan"
                        ? "bg-[#635bff] text-white border-2 border-[#635bff] hover:bg-[#5548e6] hover:border-[#5548e6] hover:text-white shadow-sm"
                        : "border-gray-200 hover:bg-gray-50 hover:border-gray-300",
                    )}
                    onClick={() => {
                      setActivePtoTab("work-plan");
                      if (id) {
                        setSearchParams({ tab: "work-plan", buildingId: id });
                      }
                    }}
                  >
                    <LayoutGrid className="size-4" />
                    Смета
                  </Button>

                  <Button
                    variant={
                      activePtoTab === "resources" ? "default" : "outline"
                    }
                    size="sm"
                    className={cn(
                      "gap-2 font-medium transition-colors",
                      activePtoTab === "resources"
                        ? "bg-[#635bff] text-white border-2 border-[#635bff] hover:bg-[#5548e6] hover:border-[#5548e6] hover:text-white shadow-sm"
                        : "border-gray-200 hover:bg-gray-50 hover:border-gray-300",
                    )}
                    onClick={() => {
                      setActivePtoTab("resources");
                      if (id) {
                        setSearchParams({ tab: "material", buildingId: id });
                      }
                    }}
                  >
                    <Package className="size-4" />
                    Ресурслар
                  </Button>

                  <Button
                    variant={activePtoTab === "reports" ? "default" : "outline"}
                    size="sm"
                    className={cn(
                      "gap-2 font-medium transition-colors",
                      activePtoTab === "reports"
                        ? "bg-[#635bff] text-white border-2 border-[#635bff] hover:bg-[#5548e6] hover:border-[#5548e6] hover:text-white shadow-sm"
                        : "border-gray-200 hover:bg-gray-50 hover:border-gray-300",
                    )}
                    onClick={() => {
                      setActivePtoTab("reports");
                      if (id)
                        setSearchParams({ tab: "reports", buildingId: id });
                    }}
                  >
                    <BarChart2 className="size-4" />
                    Ҳисоботлар
                  </Button>

                  <Button
                    variant={
                      activePtoTab === "documents" ? "default" : "outline"
                    }
                    size="sm"
                    className={cn(
                      "gap-2 font-medium transition-colors",
                      activePtoTab === "documents"
                        ? "bg-[#635bff] text-white border-2 border-[#635bff] hover:bg-[#5548e6] hover:border-[#5548e6] hover:text-white shadow-sm"
                        : "border-gray-200 hover:bg-gray-50 hover:border-gray-300",
                    )}
                    onClick={() => {
                      setActivePtoTab("documents");
                      if (id)
                        setSearchParams({ tab: "documents", buildingId: id });
                    }}
                  >
                    <FileStack className="size-4" />
                    Ҳужжатлар
                  </Button>
                </>
              )}
            </div>
            {!isAccountant &&
              ((isPTO && activePtoTab === "sections") || !isPTO) && (
                <Button
                  onClick={handleAddSection}
                  className="flex items-center gap-2 bg-[#635bff] hover:bg-[#5548e6] text-white"
                >
                  <Plus size={16} />
                  Янги бўлим
                </Button>
              )}
          </div>

          {/* Sections list — only when sections tab (PTO) or not PTO */}
          {((isPTO && activePtoTab === "sections") || !isPTO) && (
            <>
              {sectionsLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                </div>
              ) : sections.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {sections.map((section) => (
                    <div
                      key={section.id}
                      onClick={() =>
                        navigate(
                          `/objects/${buildingId}/sections/${section.id}`,
                        )
                      }
                      className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0">
                          <Folder
                            className="text-blue-600"
                            size={24}
                            strokeWidth={2}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-gray-900 mb-1">
                            {section.name}
                          </h3>
                          <p className="text-sm text-gray-500">
                            {section.files.length} ҳужжат
                          </p>
                        </div>
                        {!isAccountant && (
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEditSection(section);
                              }}
                              className="flex-shrink-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                              title="Таҳрирлаш"
                            >
                              <Edit size={16} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteSection(section);
                              }}
                              className="flex-shrink-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                              title="Ўчириш"
                            >
                              <Trash2 size={16} />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  Бўлимлар топилмади
                </div>
              )}
            </>
          )}
        </div>

        {/* PTO embedded views */}
        {isPTO && activePtoTab === "board" && (
          <div className="mt-8 border-t pt-6">
            <TasksBoardPage />
          </div>
        )}

        {isPTO && activePtoTab === "work-plan" && id && (
          <div className="mt-8 border-t pt-6">
            <WorkPlan />
          </div>
        )}

        {isPTO && activePtoTab === "reports" && (
          <div className="mt-8 border-t pt-6">
            <BuildingReportsTab buildingId={buildingId} />
          </div>
        )}

        {isPTO && activePtoTab === "documents" && building && (
          <div className="mt-8 border-t pt-6">
            <BuildingDocumentsTab
              buildingId={buildingId}
              contractFiles={getBuildingDocumentsByCategory(building).contractFiles.map(
                (f) => ({
                  name: f.name,
                  url: f.url,
                  filePath: f.filePath,
                  mimeType: f.mimeType,
                  size: f.size,
                }),
              )}
              files={getBuildingDocumentsByCategory(building).otherFiles.map(
                (f) => ({
                  name: f.name,
                  url: f.url,
                  filePath: f.filePath,
                  mimeType: f.mimeType,
                  size: f.size,
                }),
              )}
              images={getBuildingDocumentsByCategory(building).otherImages.map(
                (f) => ({
                  name: f.name,
                  url: f.url,
                  filePath: f.filePath,
                  mimeType: f.mimeType,
                  size: f.size,
                }),
              )}
              onUploadSuccess={loadBuilding}
            />
          </div>
        )}

        {isPTO && activePtoTab === "resources" && id && (
          <div className="mt-8 border-t pt-6 flex flex-col flex-1 min-h-0">
            <div className="flex-shrink-0 flex flex-wrap items-center gap-2 mb-4">
              <Button
                variant="outline"
                size="sm"
                className={cn(
                  "gap-2 border-gray-200 hover:bg-gray-50 hover:border-gray-300",
                  resourcesTab === "material" &&
                    "bg-gray-100 border-gray-300 font-medium",
                )}
                asChild
              >
                <Link to={`/objects/${id}?tab=material&buildingId=${id}`}>
                  Материаллар
                </Link>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className={cn(
                  "gap-2 border-gray-200 hover:bg-gray-50 hover:border-gray-300",
                  resourcesTab === "instrument" &&
                    "bg-gray-100 border-gray-300 font-medium",
                )}
                asChild
              >
                <Link to={`/objects/${id}?tab=instrument&buildingId=${id}`}>
                  Асбоблар
                </Link>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className={cn(
                  "gap-2 border-gray-200 hover:bg-gray-50 hover:border-gray-300",
                  resourcesTab === "technique" &&
                    "bg-gray-100 border-gray-300 font-medium",
                )}
                asChild
              >
                <Link to={`/objects/${id}?tab=technique&buildingId=${id}`}>
                  Техника
                </Link>
              </Button>
            </div>
            <div className="flex-1 min-h-0">
              {resourcesTab === "material" && (
                <Suspense fallback={<ResourcesPageLoadingState />}>
                  <Materials />
                </Suspense>
              )}
              {resourcesTab === "instrument" && (
                <Suspense fallback={<ResourcesPageLoadingState />}>
                  <Instruments />
                </Suspense>
              )}
              {resourcesTab === "technique" && (
                <Suspense fallback={<ResourcesPageLoadingState />}>
                  <Technologies />
                </Suspense>
              )}
            </div>
          </div>
        )}

        {/* Images Section — only when sections tab (PTO) or not PTO */}
        {((isPTO && activePtoTab === "sections") || !isPTO) && (
          <>
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900">Расмлар</h2>
                <label htmlFor="image-upload">
                  <Button
                    type="button"
                    onClick={() =>
                      document.getElementById("image-upload")?.click()
                    }
                    disabled={uploadingImages}
                    className="flex items-center gap-2 bg-[#635bff] hover:bg-[#5548e6] text-white"
                  >
                    <ImageIcon size={16} />
                    {uploadingImages ? "Юкланмоқда..." : "Расм юклаш (мах 1мб)"}
                  </Button>
                </label>
                <input
                  type="file"
                  id="image-upload"
                  className="hidden"
                  onChange={handleImageFileInput}
                  accept="image/*"
                  multiple
                />
              </div>

              {/* Images Grid */}
              {building &&
              getBuildingDocumentsByCategory(building).allImages.length > 0 ? (
                <div className="grid grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-4">
                  {getBuildingDocumentsByCategory(building).allImages.map(
                    (image, index) => (
                    <div key={index} className="relative group">
                      <img
                        src={image.url}
                        alt={image.name}
                        className="w-full h-48 object-cover rounded-lg border border-gray-200"
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all rounded-lg flex items-center justify-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setPreviewImage(image.url);
                            setPreviewImageName(image.name);
                          }}
                          className="opacity-0 group-hover:opacity-100 text-white hover:text-white hover:bg-white/20"
                        >
                          <Eye size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            handleDeleteImage(image.filePath, image.name)
                          }
                          className="opacity-0 group-hover:opacity-100 text-white hover:text-white hover:bg-white/20"
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                      <div className="mt-2">
                        <p className="text-xs text-gray-700 truncate">
                          {image.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatFileSize(String(image.size))}
                        </p>
                      </div>
                    </div>
                    ),
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  Расмлар мавжуд эмас
                </div>
              )}
            </div>

            {/* Documents Section */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900">
                  Ҳужжатлар
                </h2>
                <label htmlFor="document-upload">
                  <Button
                    type="button"
                    onClick={() =>
                      document.getElementById("document-upload")?.click()
                    }
                    disabled={uploadingDocuments}
                    className="flex items-center gap-2 bg-[#635bff] hover:bg-[#5548e6] text-white"
                  >
                    <FileText size={16} />
                    {uploadingDocuments
                      ? "Юкланмоқда..."
                      : "Ҳужжат юклаш (мах 1мб)"}
                  </Button>
                </label>
                <input
                  type="file"
                  id="document-upload"
                  className="hidden"
                  onChange={handleDocumentFileInput}
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.txt"
                  multiple
                />
              </div>

              {/* Documents List */}
              {building &&
              getBuildingDocumentsByCategory(building).allFiles.length > 0 ? (
                <div className="space-y-2">
                  {getBuildingDocumentsByCategory(building).allFiles.map(
                    (file, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <FileText
                          className="text-gray-400 flex-shrink-0"
                          size={20}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {file.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {formatFileSize(String(file.size))}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <a
                          href={file.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button
                            variant="ghost"
                            size="sm"
                            className="flex-shrink-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                          >
                            Ko'rish
                          </Button>
                        </a>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            handleDeleteFile(file.filePath, file.name)
                          }
                          className="flex-shrink-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  Ҳужжатлар мавжуд эмас
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Section Dialog */}
      <BuildingSectionDialog
        open={sectionDialogOpen}
        onClose={() => {
          setSectionDialogOpen(false);
          setEditingSection(null);
        }}
        onSubmit={async (data) => {
          if (!buildingId)
            return { success: false, error: "Building ID topilmadi" };

          try {
            if (editingSection) {
              // Update existing section
              const updateData: BuildingSectionUpdateRequest = {
                name: data.name,
                buildingId: buildingId,
                totalValue: data.totalValue || null,
                moneyTypeId: data.moneyTypeId || null,
                contractNumber: data.contractNumber || null,
                startedDate: data.startedDate || null,
                endedDate: data.endedDate || null,
              };
              await updateBuildingSection(editingSection.id, updateData);
              toast.success("Муваффақиятли", "Bo'lim yangilandi");
            } else {
              // Create new section
              const createData: BuildingSectionCreateRequest = {
                name: data.name,
                buildingId: buildingId,
                totalValue: data.totalValue || null,
                moneyTypeId: data.moneyTypeId || null,
                contractNumber: data.contractNumber || null,
                startedDate: data.startedDate || null,
                endedDate: data.endedDate || null,
              };
              await createBuildingSection(createData);
              toast.success("Муваффақиятли", "Bo'lim qo'shildi");
            }
            await loadSections();
            return { success: true };
          } catch (error: any) {
            console.error("Section save error:", error);
            return {
              success: false,
              error: error?.response?.data?.message || "Saqlashda xatolik",
            };
          }
        }}
        section={editingSection}
        moneyTypes={moneyTypes}
      />

      {/* Building Dialog */}
      <BuildingDialog
        open={buildingDialogOpen}
        onClose={() => {
          setBuildingDialogOpen(false);
        }}
        onSubmit={async (data) => {
          if (!buildingId)
            return { success: false, error: "Building ID topilmadi" };

          try {
            const updateData: BuildingUpdateRequest = {
              name: data.name,
              status: data.status,
              totalValue: data.totalValue,
              moneyTypeId: data.moneyTypeId,
              contractNumber: data.contractNumber,
              startedDate: data.startedDate,
              endedDate: data.endedDate,
              lat: data.lat,
              lang: data.lang,
              comment: data.comment,
              color: data.color,
            };
            await buildingUpdate(buildingId, updateData);
            toast.success("Муваффақиятли", "Obyekt yangilandi");
            await reloadBuilding();
            return { success: true };
          } catch (error: any) {
            console.error("Building update error:", error);
            return {
              success: false,
              error: error?.response?.data?.message || "Yangilashda xatolik",
            };
          }
        }}
        building={building}
        moneyTypes={moneyTypes}
      />

      {/* Image Preview Dialog */}
      <ImagePreviewDialog
        open={!!previewImage}
        onOpenChange={(open) => {
          if (!open) {
            setPreviewImage(null);
            setPreviewImageName("");
          }
        }}
        imageUrl={previewImage || ""}
        alt={previewImageName}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDeleteBuilding}
        title={`"${building?.name}" объектини ўчириш`}
        description="Бу амални ортга қайтариб бўлмайди. Объектни ўчиришни тасдиқлайсизми?"
        confirmText="Тасдиқлаш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />

      <ConfirmDialog
        open={deleteSectionOpen}
        onOpenChange={setDeleteSectionOpen}
        onConfirm={confirmDeleteSection}
        title={`"${selectedSection?.name}" бўлимини ўчириш`}
        description="Бу амални ортга қайтариб бўлмайди. Бўлимни ўчиришни тасдиқлайсизми?"
        confirmText="Тасдиқлаш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />

      <ConfirmDialog
        open={deleteImageOpen}
        onOpenChange={setDeleteImageOpen}
        onConfirm={confirmDeleteImage}
        title={`"${imageName}" расмни ўчириш`}
        description="Бу амални ортга қайтариб бўлмайди. Расмни ўчиришни тасдиқлайсизми?"
        confirmText="Тасдиқлаш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />

      <ConfirmDialog
        open={deleteFileOpen}
        onOpenChange={setDeleteFileOpen}
        onConfirm={confirmDeleteFile}
        title={`"${fileName}" файл ўчириш`}
        description="Бу амални ортга қайтариб бўлмайди. Файлни ўчиришни тасдиқлайсизми?"
        confirmText="Тасдиқлаш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />
    </div>
  );
};

export default BuildingDetailPage;
