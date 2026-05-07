import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Trash2, Edit, LogOut, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppToast } from "@/components/common/toast";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { buildingsGet } from "../api/buildingApi";
import type { BuildingItem } from "../types/building";
import {
  getBuildingSectionsByBuildingId,
  deleteBuildingSection,
  updateBuildingSection,
  type BuildingSectionUpdateRequest,
} from "@/shared/common/buildingSectionApi";
import type { BuildingSection } from "@/types/buildSection";
import { BuildingSectionDialog } from "./BuildingSectionDialog";
import { useMoneyTypes } from "@/features/employees/hooks/useEmployees";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import { useBuildingSection } from "@/hooks/common/useBuildingSection";
import { useWorkPlanExcel } from "@/features/tasks/pages/work-plan/hooks/useWorkPlanExcel";
import WorkPlan from "@/features/tasks/pages/work-plan/components/WorkPlan";
import { ImportStep2Dialog } from "@/features/tasks/pages/work-plan/components/ImportStep2Dialog";
import { NotificationBell } from "@/components/websocket/NotificationBell";

const BuildingSectionDetailPage = () => {
  const { id, sectionId } = useParams<{ id: string; sectionId: string }>();
  const navigate = useNavigate();
  const toast = useAppToast();
  const { user, logout } = useAuthStore();
  const { moneyTypes } = useMoneyTypes();
  const isPTO = user?.roles?.includes("PTO");
  const isAccountant = user?.roles?.includes("ACCOUNTANT");
  const isAdmin = user?.roles?.includes("ADMIN");
  const [showPtoLogoutDialog, setShowPtoLogoutDialog] = useState(false);

  const buildingId = id ? parseInt(id) : null;
  const sectionIdNum = sectionId ? parseInt(sectionId) : null;

  // States
  const [building, setBuilding] = useState<BuildingItem | null>(null);
  const [section, setSection] = useState<BuildingSection | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sectionDialogOpen, setSectionDialogOpen] = useState(false);
  const [deleteSectionOpen, setDeleteSectionOpen] = useState(false);

  // Import (Смета) — obyekt va bo'lim URL dan ma'lum, faqat Step2
  const [openImportStep2, setOpenImportStep2] = useState(false);
  const [dialogSelectedSection, setDialogSelectedSection] = useState<
    string | null
  >(null);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importDialogKey, setImportDialogKey] = useState<string>(() =>
    Date.now().toString(),
  );

  const { buildings } = useUserBuildings();
  const { buildingSection: allBuildingSections } =
    useBuildingSection(buildingId);

  const refetchAfterImport = useCallback(() => {
    if (!buildingId || !sectionIdNum) return;
    buildingsGet({ page: 0, size: 1000 })
      .then((res) => {
        const found = res.data?.find((b) => b.id === buildingId);
        if (found) setBuilding(found);
      })
      .catch(() => {});
    getBuildingSectionsByBuildingId(buildingId).then((sectionsResponse) => {
      const found = sectionsResponse.data?.find((s) => s.id === sectionIdNum);
      if (found) setSection(found);
    });
  }, [buildingId, sectionIdNum]);

  const {
    excelReadLoading,
    excelReadError,
    excelCells,
    handleFileChange,
    handleConfirmExcel,
    resetExcel,
  } = useWorkPlanExcel({
    selectedSection: dialogSelectedSection,
    ensureCanModify: () => true,
    onImportStep1Close: () => {},
    onImportStep2Open: () => setOpenImportStep2(true),
    onImportStep2Close: () => setOpenImportStep2(false),
    onFileSet: setImportFile,
    onRefetch: refetchAfterImport,
  });

  // Load building and section
  useEffect(() => {
    const loadData = async () => {
      if (!buildingId || !sectionIdNum) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        // Load building
        const buildingResponse = await buildingsGet({
          page: 0,
          size: 1000,
        });
        const foundBuilding = buildingResponse.data?.find(
          (b) => b.id === buildingId,
        );

        if (!foundBuilding) {
          setError("Obyekt topilmadi");
          setLoading(false);
          return;
        }
        setBuilding(foundBuilding);

        // Load sections
        const sectionsResponse =
          await getBuildingSectionsByBuildingId(buildingId);
        const foundSection = sectionsResponse.data?.find(
          (s) => s.id === sectionIdNum,
        );

        if (!foundSection) {
          setError("Bo'lim topilmadi");
          setLoading(false);
          return;
        }
        setSection(foundSection);
      } catch (error: any) {
        console.error("Error loading data:", error);
        setError(error?.message || "Маълумот юклашда хатолик");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [buildingId, sectionIdNum]);

  const handleEditSection = () => {
    setSectionDialogOpen(true);
  };

  const confirmDeleteSection = async () => {
    if (!section || !sectionIdNum) return;

    try {
      await deleteBuildingSection(sectionIdNum);
      toast.success("Муваффақиятли", "Бўлим ўчирилди");
      navigate(`/objects/${buildingId}?tab=sections`);
    } catch (error: any) {
      console.error("Section delete error:", error);
      toast.error(
        "Хатолик",
        error?.response?.data?.message || "Ўчиришда хатолик",
      );
    }
  };

  const reloadSection = async () => {
    if (!buildingId || !sectionIdNum) return;
    try {
      const sectionsResponse =
        await getBuildingSectionsByBuildingId(buildingId);
      const updatedSection = sectionsResponse.data?.find(
        (s) => s.id === sectionIdNum,
      );
      if (updatedSection) {
        setSection(updatedSection);
      }
    } catch (error) {
      console.error("Error reloading section:", error);
    }
  };

  if (loading) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Юкланмоқда...</p>
        </div>
      </div>
    );
  }

  if (error || !building || !section) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center text-red-600">
          <p className="text-lg font-semibold mb-2">Хатолик юз берди</p>
          <p>{error || "Ma'lumot topilmadi"}</p>
          <Button
            onClick={() => navigate(`/objects/${buildingId}`)}
            className="mt-4"
          >
            Орқага
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col bg-white overflow-y-auto">
      {/* Header */}
      <div className="flex-shrink-0 border-b bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="sm"
              className="gap-2 border-gray-200 hover:bg-gray-50 hover:border-gray-300"
              onClick={() => {
                if (buildingId != null) {
                  navigate(`/objects/${buildingId}?tab=sections`);
                } else {
                  navigate("/objects");
                }
              }}
            >
              <ArrowLeft className="size-4" />
              Орқага
            </Button>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Link to="/objects" className="hover:text-gray-900">
                Объектлар
              </Link>
              <span>/</span>
              <Link
                to={`/objects/${buildingId}`}
                className="hover:text-gray-900"
              >
                {building.name}
              </Link>
              <span>/</span>
              <span className="text-gray-900 font-medium">{section.name}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!isAccountant && (
              <>
                <NotificationBell />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleEditSection}
                  className="flex items-center gap-2"
                >
                  <Edit size={16} />
                  Таҳрирлаш
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setDeleteSectionOpen(true);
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
      <div className="flex-1 px-2 space-y-6">
        {/* Title and Actions */}
        {(isPTO || isAdmin) && (
          <WorkPlan
            hideBuildingFilter
            initialBuildingId={buildingId}
            initialSectionId={sectionIdNum}
          />
        )}
      </div>

      {/* Section Dialog */}
      <BuildingSectionDialog
        open={sectionDialogOpen}
        onClose={() => {
          setSectionDialogOpen(false);
        }}
        onSubmit={async (data) => {
          if (!buildingId || !sectionIdNum) {
            return {
              success: false,
              error: "Building ID yoki Section ID topilmadi",
            };
          }

          try {
            const updateData: BuildingSectionUpdateRequest = {
              name: data.name,
              buildingId: buildingId,
              totalValue: data.totalValue || null,
              moneyTypeId: data.moneyTypeId || null,
              contractNumber: data.contractNumber || null,
              startedDate: data.startedDate || null,
              endedDate: data.endedDate || null,
              floorCount: data.floorCount || null,
              comment: data.comment || null,
            };
            await updateBuildingSection(sectionIdNum, updateData);
            toast.success("Муваффақиятли", "Бўлим янгиланди");
            await reloadSection();
            return { success: true };
          } catch (error: any) {
            console.error("Section update error:", error);
            return {
              success: false,
              error: error?.response?.data?.message || "Янгилашда хатолик",
            };
          }
        }}
        section={section}
        moneyTypes={moneyTypes}
      />

      <ConfirmDialog
        open={deleteSectionOpen}
        onOpenChange={setDeleteSectionOpen}
        onConfirm={confirmDeleteSection}
        title={`"${section?.name}" бўлимини ўчириш`}
        description="Бу амални ортга қайтариб бўлмайди. Бўлимни ўчиришни тасдиқлайсизми?"
        confirmText="Тасдиқлаш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />

      <ImportStep2Dialog
        key={importDialogKey}
        open={openImportStep2}
        onOpenChange={(open) => {
          setOpenImportStep2(open);
          if (!open) {
            setDialogSelectedSection(null);
            setImportFile(null);
            setImportDialogKey(Date.now().toString());
            resetExcel();
          }
        }}
        selectedSection={dialogSelectedSection}
        file={importFile}
        onFileChange={handleFileChange}
        cells={excelCells}
        loading={excelReadLoading}
        error={excelReadError}
        onUpload={handleConfirmExcel}
        buildingSection={allBuildingSections}
        buildings={buildings}
      />
    </div>
  );
};

export default BuildingSectionDetailPage;
