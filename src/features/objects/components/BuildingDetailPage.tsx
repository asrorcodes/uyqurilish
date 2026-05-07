import {
  useState,
  useEffect,
  useCallback,
  lazy,
  Suspense,
  useRef,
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
  LayoutGrid,
  Package,
  LogOut,
  BarChart2,
  FileStack,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppToast } from "@/components/common/toast";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import {
  buildingsGet,
  buildingDelete,
  buildingUpdate,
  buildingGet,
} from "../api/buildingApi";
import type { BuildingItem, BuildingUpdateRequest } from "../types/building";
import { getBuildingDocumentsByCategory } from "../types/building";
import {
  getBuildingSectionsByBuildingId,
  createBuildingSection,
  updateBuildingSection,
  deleteBuildingSection,
  type BuildingSectionCreateRequest,
  type BuildingSectionUpdateRequest,
} from "@/shared/common/buildingSectionApi";
import type { BuildingSection } from "@/types/buildSection";
import { useMoneyTypes } from "@/features/employees/hooks/useEmployees";
import { BuildingSectionDialog } from "./BuildingSectionDialog";
import { BuildingSectionCard } from "./BuildingSectionCard";
import { BuildingDialog } from "./BuildingDialog";
import { ImagePreviewDialog } from "@/features/resources/components/ImagePreviewDialog";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { NotificationBell } from "@/components/websocket/NotificationBell";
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
  const isAdmin = user?.roles?.includes("ADMIN");
  const [showPtoLogoutDialog, setShowPtoLogoutDialog] = useState(false);
  const [activePtoTab, setActivePtoTab] = useState<
    "sections" | "board" | "work-plan" | "resources" | "reports" | "documents"
  >(() => {
    const validTabs = [
      "board",
      "resources",
      "sections",
      "work-plan",
      "reports",
      "documents",
    ];
    const resourceSubTabs = ["material", "instrument", "technique"];

    // 1. URL dan o'qish
    const tab = new URLSearchParams(window.location.search).get("tab");
    const mappedFromUrl = resourceSubTabs.includes(tab ?? "")
      ? "resources"
      : tab;
    if (mappedFromUrl && validTabs.includes(mappedFromUrl))
      return mappedFromUrl as
        | "sections"
        | "board"
        | "work-plan"
        | "resources"
        | "reports"
        | "documents";

    // 2. sessionStorage dan o'qish
    const saved = sessionStorage.getItem(
      `building-active-tab-${new URLSearchParams(window.location.search).get("buildingId") || id}`,
    );
    if (saved && validTabs.includes(saved))
      return saved as
        | "sections"
        | "board"
        | "work-plan"
        | "resources"
        | "reports"
        | "documents";

    return "reports";
  });

  const buildingId = id ? parseInt(id) : null;

  // Faol tabni sessionStorage ga saqlash
  useEffect(() => {
    if (id) {
      sessionStorage.setItem(`building-active-tab-${id}`, activePtoTab);
    }
  }, [activePtoTab, id]);

  // PTO: URL ?tab= dan active tab ni sinxronlash (faqat to'g'ridan-to'g'ri URL o'tishda)
  useEffect(() => {
    if ((!isPTO && !isAccountant && !isAdmin) || !id) return;
    const tab = searchParams.get("tab");
    const resourceSubTabs = ["material", "instrument", "technique"];
    const mapped = resourceSubTabs.includes(tab ?? "") ? "resources" : tab;
    if (
      mapped === "board" ||
      mapped === "resources" ||
      mapped === "sections" ||
      mapped === "work-plan" ||
      mapped === "reports" ||
      mapped === "documents"
    ) {
      setActivePtoTab(
        mapped as
          | "sections"
          | "board"
          | "work-plan"
          | "resources"
          | "reports"
          | "documents",
      );
    }
  }, [isPTO, isAccountant, isAdmin, id, searchParams]);

  // States
  const [sections, setSections] = useState<BuildingSection[]>([]);
  const [sectionsLoading, setSectionsLoading] = useState(false);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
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
        setBuildingError(error?.message || "Объект юклашда хатолик");
      } finally {
        if (showLoadingIndicator) setBuildingLoading(false);
      }
    },
    [buildingId, id],
  );

  useEffect(() => {
    loadBuilding();
  }, [loadBuilding]);

  const loadSections = useCallback(
    async (resetFlag: any = false) => {
      if (!buildingId) return;
      const reset = resetFlag === true;
      const targetPage = reset ? 0 : page;

      if (reset) setSectionsLoading(true);

      try {
        const response = await getBuildingSectionsByBuildingId(
          buildingId,
          targetPage,
          10,
        );
        const resData = response.data || [];

        if (reset) {
          setSections(resData);
        } else {
          setSections((prev) => [...prev, ...resData]);
        }

        setHasMore(resData.length === 10);
        setPage(targetPage + 1);
      } catch (error) {
        console.error("Error loading sections:", error);
        toast.error("Хатолик", "Бўлимларни юклашда хатолик");
      } finally {
        if (reset) setSectionsLoading(false);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    },
    [buildingId, page],
  );

  const lastElementRef = useCallback(
    (node: HTMLDivElement) => {
      if (sectionsLoading) return;
      if (observerRef.current) observerRef.current.disconnect();

      observerRef.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasMore) {
          loadSections(false);
        }
      });

      if (node) observerRef.current.observe(node);
    },
    [sectionsLoading, hasMore, loadSections],
  );

  // Load sections
  useEffect(() => {
    if (buildingId) {
      loadSections(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildingId]);

  // Reload sections when returning to the sections tab
  useEffect(() => {
    if (activePtoTab === "sections" && buildingId) {
      loadSections(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePtoTab, buildingId]);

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
        "Хатолик",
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
          <p className="text-gray-600">Юкланмоқда...</p>
        </div>
      </div>
    );
  }

  if (buildingError || !building) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center text-red-600">
          <p className="text-lg font-semibold mb-2">Хатолик юз берди</p>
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
      <div className="flex-1 flex flex-col overflow-hidden px-6">
        {/* Sections / Board / Resources (PTO tabs) */}
        <div className="flex-shrink-0">
          <div
            className={cn(
              "flex flex-wrap items-center justify-between gap-4 mb-2 border-b-2 border-gray-300",
              !isPTO && "border-gray-200",
            )}
          >
            <div className="flex flex-wrap items-center gap-2 flex-1 mt-2">
              {(isPTO || isAccountant || isAdmin) && (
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
                    onClick={() => {
                      setActivePtoTab("sections");
                      if (id)
                        setSearchParams({ tab: "sections", buildingId: id });
                    }}
                  >
                    <Folder className="size-4" />
                    Бўлимлар
                  </Button>

                  {isPTO && !isAdmin && (
                    <>
                      <Button
                        variant={
                          activePtoTab === "board" ? "default" : "outline"
                        }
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
                            setSearchParams({ tab: "board", buildingId: id });
                          }
                        }}
                      >
                        <LayoutGrid className="size-4" />
                        Ишлар доскаси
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
                            setSearchParams({
                              tab: "material",
                              buildingId: id,
                            });
                          }
                        }}
                      >
                        <Package className="size-4" />
                        Ресурслар
                      </Button>
                    </>
                  )}

                  {(isPTO || isAdmin) && (
                    <>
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
                            setSearchParams({
                              tab: "work-plan",
                              buildingId: id,
                            });
                          }
                        }}
                      >
                        <LayoutGrid className="size-4" />
                        Смета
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
                            setSearchParams({
                              tab: "documents",
                              buildingId: id,
                            });
                        }}
                      >
                        <FileStack className="size-4" />
                        Ҳужжатлар
                      </Button>
                    </>
                  )}
                </>
              )}
              
              {building && !isPTO && (
                <BuildingStatsHeader building={building} className="w-full border-t border-gray-200 pt-2" />
              )}
            </div>
            {!isAccountant && activePtoTab === "sections" && (
                <Button
                  onClick={handleAddSection}
                  className="flex items-center gap-2 bg-[#635bff] hover:bg-[#5548e6] text-white"
                >
                  <Plus size={16} />
                  Янги бўлим
                </Button>
              )}
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          {/* Sections list — only when sections tab (PTO) or not PTO */}
          {(((isPTO || isAccountant || isAdmin) &&
            activePtoTab === "sections") ||
            (!isPTO && !isAccountant && !isAdmin)) && (
            <div>
              {sectionsLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                </div>
              ) : sections.length > 0 ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {sections.map((section, index) => {
                      const CardComponent = (
                        <BuildingSectionCard
                          section={section}
                          isAccountant={isAccountant}
                          onEdit={handleEditSection}
                          onUploadSuccess={() => loadSections(true)}
                          onPreviewImage={(url, name) => {
                            setPreviewImage(url);
                            setPreviewImageName(name);
                          }}
                          onClick={() => {
                            if (!isAccountant) {
                              navigate(
                                `/objects/${buildingId}/sections/${section.id}`,
                              );
                            }
                          }}
                        />
                      );

                      if (sections.length === index + 1) {
                        return (
                          <div ref={lastElementRef} key={section.id}>
                            {CardComponent}
                          </div>
                        );
                      }
                      return <div key={section.id}>{CardComponent}</div>;
                    })}
                  </div>
                  {!sectionsLoading && hasMore && sections.length > 0 && (
                    <div className="text-center py-4">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  Бўлимлар топилмади
                </div>
              )}
            </div>
          )}

        {/* PTO embedded views */}
        {isPTO && activePtoTab === "board" && (
          <div className="border-t">
            <TasksBoardPage />
          </div>
        )}

        {(isPTO || isAdmin) && activePtoTab === "work-plan" && id && (
          <div>
            <WorkPlan hideBuildingFilter />
          </div>
        )}

        {(isPTO || isAccountant || isAdmin) && activePtoTab === "reports" && (
          <div>
            <BuildingReportsTab building={building} buildingId={buildingId} />
          </div>
        )}

        {(isPTO || isAdmin) && activePtoTab === "documents" && building && (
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
              f3Files={
                (
                  building.files?.find(
                    (entry) => String(entry.category) === "F3",
                  )?.dto.files ?? []
                ).map((f) => ({
                  name: f.name,
                  url: f.url,
                  filePath: f.filePath,
                  mimeType: f.mimeType,
                  size: f.size,
                  other:
                    "other" in (f as object)
                      ? (
                          f as {
                            other?: {
                              date?: string;
                              amount?: number;
                            };
                          }
                        ).other
                      : undefined,
                }))
              }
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
      </div>

      {/* Section Dialog */}
      <BuildingSectionDialog
        open={sectionDialogOpen}
        onClose={() => {
          setSectionDialogOpen(false);
          setEditingSection(null);
        }}
        onDelete={async (sectionId) => {
          try {
            await deleteBuildingSection(sectionId);
            toast.success("Муваффақиятли", "Бўлим ўчирилди");
            await loadSections(true);
            return { success: true };
          } catch (error: any) {
            toast.error(
              "Хатолик",
              error?.response?.data?.message || "Ўчиришда хатолик",
            );
            return { success: false, error: error?.response?.data?.message };
          }
        }}
        onSubmit={async (data) => {
          if (!buildingId)
            return { success: false, error: "Building ID топилмади" };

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
                floorCount: data.floorCount,
                comment: data.comment,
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
                floorCount: data.floorCount,
                comment: data.comment,
              };
              await createBuildingSection(createData);
              toast.success("Муваффақиятли", "Bo'lim qo'shildi");
            }
            await loadSections(true);
            return { success: true };
          } catch (error: any) {
            console.error("Section save error:", error);
            return {
              success: false,
              error: error?.response?.data?.message || "Сақлашда хатолик",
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
            return { success: false, error: "Building ID топилмади" };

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
            toast.success("Муваффақиятли", "Объект янгиланди");
            await reloadBuilding();
            return { success: true };
          } catch (error: any) {
            console.error("Building update error:", error);
            return {
              success: false,
              error: error?.response?.data?.message || "Янгилашда хатолик",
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
