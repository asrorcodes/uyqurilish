import {
  useState,
  useEffect,
  useCallback,
  useRef,
  lazy,
  Suspense,
} from "react";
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
  ImagePlus,
  LayoutGrid,
  Package,
  LogOut,
  BarChart2,
  FileStack,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppToast } from "@/components/common/Toast";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import {
  buildingsGet,
  buildingDelete,
  buildingUpdate,
  buildingGet,
  uploadFiles,
} from "../api/buildingApi";
import type { BuildingItem, BuildingUpdateRequest } from "../types/building";
import { getBuildingDocumentsByCategory } from "../types/building";
import {
  getBuildingSectionsByBuildingId,
  createBuildingSection,
  updateBuildingSection,
  type BuildingSectionCreateRequest,
  type BuildingSectionUpdateRequest,
} from "@/shared/common/buildingSectionApi";
import type { BuildingSection } from "@/types/buildSection";
import { useMoneyTypes } from "@/features/employees/hooks/useEmployees";
import { BuildingSectionDialog } from "./BuildingSectionDialog";
import { BuildingDialog } from "./BuildingDialog";
import { ImagePreviewDialog } from "@/features/resources/components/ImagePreviewDialog";
import { ConfirmDialog } from "@/components/common/AlertDialog/ConfirmDialog";
import { NotificationBell } from "@/components/websocket/NotificationBell";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";
import TasksBoardPage from "@/features/tasks/pages/board/components/TasksBoardPage";
import WorkPlan from "@/features/tasks/pages/work-plan/components/WorkPlan";
import { BuildingReportsTab } from "./BuildingReportsTab";
import { BuildingDocumentsTab } from "./BuildingDocumentsTab";
import { BuildingStatsHeader } from "./BuildingStatsHeader";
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

const API_BASE =
  import.meta.env.VITE_API_URL || "http://84.247.139.7:8081/api/v1";

function getViewUrl(url: string | null | undefined): string {
  if (!url) return "";
  if (url.startsWith("http")) return url;
  const base = API_BASE.endsWith("/") ? API_BASE.slice(0, -1) : API_BASE;
  return url.startsWith("/") ? `${base}${url}` : `${base}/${url}`;
}

const BuildingSectionCard = ({
  section,
  isAccountant,
  onEdit,
  onClick,
  onUploadSuccess,
}: {
  section: BuildingSection;
  isAccountant?: boolean;
  onEdit: (s: BuildingSection) => void;
  onClick: () => void;
  onUploadSuccess?: () => void;
}) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [api, setApi] = useState<CarouselApi>();
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      await uploadFiles("BUILDING_SECTION", section.id, [file]);
      onUploadSuccess?.();
    } catch (error) {
      console.error("Error uploading image:", error);
    } finally {
      setIsUploading(false);
    }
  };

  useEffect(() => {
    if (!api) return;

    // Set initial slide
    setActiveSlide(api.selectedScrollSnap());

    api.on("select", () => {
      setActiveSlide(api.selectedScrollSnap());
    });
  }, [api]);

  // Fallback to imageUrl if images array is empty
  const images =
    section.images?.length > 0
      ? section.images
      : section.imageUrl
        ? [{ url: section.imageUrl }]
        : [];

  return (
    <div
      onClick={onClick}
      className="bg-white rounded-2xl overflow-hidden cursor-pointer group shadow-sm hover:shadow-md transition-all border border-gray-100 flex flex-col h-full relative"
    >
      <div className="relative aspect-[4/3] bg-gray-100 w-full flex-shrink-0 group-hover:opacity-95 transition-opacity overflow-hidden">
        {!isAccountant && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit(section);
            }}
            className="absolute top-3 right-3 z-10 p-2 bg-white/80 hover:bg-white text-gray-700 hover:text-[#635bff] rounded-full backdrop-blur-md transition-all shadow-sm opacity-0 group-hover:opacity-100"
            title="Таҳрирлаш"
          >
            <Edit className="w-4 h-4" />
          </button>
        )}

        {images.length > 0 ? (
          <Carousel
            setApi={setApi}
            className="w-full h-full flex flex-col items-center justify-center"
          >
            <CarouselContent className="h-full m-0">
              {images.map((img: any, idx: number) => (
                <CarouselItem key={idx} className="p-0">
                  <div className="w-full h-full relative aspect-[4/3]">
                    <img
                      src={getViewUrl(img.url)}
                      alt={section.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
          </Carousel>
        ) : (
          <div
            className="w-full h-full flex flex-col items-center justify-center text-gray-400 bg-gray-50 hover:bg-gray-100 transition-colors"
            onClick={handleFileClick}
          >
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept="image/*"
              onChange={handleFileChange}
            />
            {isUploading ? (
              <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
            ) : (
              <>
                <ImagePlus className="w-10 h-10 opacity-20 mb-2" />
                <span className="text-sm font-medium">Расм қўшиш</span>
              </>
            )}
          </div>
        )}

        {images.length > 1 && (
          <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5 z-10">
            {images.map((_, idx) => (
              <div
                key={idx}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  activeSlide === idx ? "w-4 bg-white" : "w-1.5 bg-white/50",
                )}
              />
            ))}
          </div>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1">
        <h3
          className="font-semibold text-lg text-gray-900 line-clamp-1"
          title={section.name}
        >
          {section.name}
        </h3>

        <div className="mt-auto">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500">Умумий сумма:</span>
            <span className="font-medium text-gray-900">
              {section.totalAmount?.toLocaleString("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
              }) || "0"}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500">Бошланиш:</span>
            <span className="font-medium text-gray-900">
              {section.startDate
                ? new Date(section.startDate).toLocaleDateString("ru-RU")
                : "-"}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500">Тугаш санаси:</span>
            <span className="font-medium text-gray-900">
              {section.endDate
                ? new Date(section.endDate).toLocaleDateString("ru-RU")
                : "-"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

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
  >("reports");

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
  const [sectionsLoading, setSectionsLoading] = useState(false);
  const [sectionDialogOpen, setSectionDialogOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<BuildingSection | null>(
    null,
  );
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [buildingDialogOpen, setBuildingDialogOpen] = useState(false);

  // Image preview states
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [previewImageName, setPreviewImageName] = useState<string>("");

  // States for building
  const [building, setBuilding] = useState<BuildingItem | null>(null);
  const [buildingLoading, setBuildingLoading] = useState(true);
  const [buildingError, setBuildingError] = useState<string | null>(null);

  // Obyektni yuklash (ID bo‘yicha); hujjat yuklagandan keyin qayta chaqirish uchun
  const loadBuilding = useCallback(
    async (showLoadingIndicator = true) => {
      if (!buildingId || !id) {
        setBuilding(null);
        if (showLoadingIndicator) setBuildingLoading(false);
        return;
      }
      if (showLoadingIndicator) setBuildingLoading(true);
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
        if (showLoadingIndicator) setBuildingLoading(false);
      }
    },
    [buildingId, id],
  );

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

  const handleAddSection = () => {
    setEditingSection(null);
    setSectionDialogOpen(true);
  };

  const handleEditSection = (section: BuildingSection) => {
    setEditingSection(section);
    setSectionDialogOpen(true);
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
      <div className="flex-1 py-2 px-6">
        {/* Sections / Board / Resources (PTO tabs) */}
        <div>
          <div
            className={cn(
              "flex flex-wrap items-center justify-between gap-4 mb-2 pb-1",
              !isPTO && "border-b border-gray-200",
            )}
          >
            <div className="flex flex-wrap items-center gap-2 flex-1">
              {building && !isPTO && (
                <BuildingStatsHeader building={building} className="w-full" />
              )}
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
                    Дашборд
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
            <div className="mt-4 border-t-[2px] pt-2">
              {sectionsLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                </div>
              ) : sections.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {sections.map((section) => (
                    <BuildingSectionCard
                      key={section.id}
                      section={section}
                      isAccountant={isAccountant}
                      onEdit={handleEditSection}
                      onUploadSuccess={loadSections}
                      onClick={() =>
                        navigate(
                          `/objects/${buildingId}/sections/${section.id}`,
                        )
                      }
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  Бўлимлар топилмади
                </div>
              )}
            </div>
          )}
        </div>

        {/* PTO embedded views */}
        {isPTO && activePtoTab === "board" && (
          <div className="mt-8 border-t pt-6">
            <TasksBoardPage />
          </div>
        )}

        {isPTO && activePtoTab === "work-plan" && id && (
          <div className="mt-2 border-t">
            <WorkPlan hideBuildingFilter />
          </div>
        )}

        {isPTO && activePtoTab === "reports" && (
          <div className="mt-4 border-t-[2px] pt-1">
            <BuildingReportsTab building={building} buildingId={buildingId} />
          </div>
        )}

        {isPTO && activePtoTab === "documents" && building && (
          <div className="mt-4">
            <BuildingDocumentsTab
              buildingId={buildingId}
              contractFiles={getBuildingDocumentsByCategory(
                building,
              ).contractFiles.map((f) => ({
                name: f.name,
                url: f.url,
                filePath: f.filePath,
                mimeType: f.mimeType,
                size: f.size,
              }))}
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
              onUploadSuccess={() => loadBuilding(false)}
            />
          </div>
        )}

        {isPTO && activePtoTab === "resources" && id && (
          <div className="flex flex-col flex-1 min-h-0 mt-4 border-t-[2px] pt-2">
            <div className="flex-shrink-0 flex flex-wrap items-center gap-2 mb-2">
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
                  Инструментлар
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
                  <Materials hideBuildingFilter />
                </Suspense>
              )}
              {resourcesTab === "instrument" && (
                <Suspense fallback={<ResourcesPageLoadingState />}>
                  <Instruments hideBuildingFilter />
                </Suspense>
              )}
              {resourcesTab === "technique" && (
                <Suspense fallback={<ResourcesPageLoadingState />}>
                  <Technologies hideBuildingFilter />
                </Suspense>
              )}
            </div>
          </div>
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
    </div>
  );
};

export default BuildingDetailPage;
