import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  X,
  FileText,
  Image as ImageIcon,
  Trash2,
  Edit,
  Eye,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppToast } from "@/components/common/Toast";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { buildingsGet } from "../api/buildingApi";
import type { BuildingItem } from "../types/building";
import {
  getBuildingSectionsByBuildingId,
  deleteBuildingSection,
  updateBuildingSection,
  type BuildingSectionUpdateRequest,
} from "@/shared/common/buildingSectionApi";
import { uploadFiles, deleteFile } from "../api/buildingApi";
import type { BuildingSection } from "@/types/buildSection";
import { BuildingSectionDialog } from "./BuildingSectionDialog";
import { useMoneyTypes } from "@/features/employees/hooks/useEmployees";
import { ImagePreviewDialog } from "@/features/resources/components/ImagePreviewDialog";
import { ConfirmDialog } from "@/components/common/AlertDialog/ConfirmDialog";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import { useBuildingSection } from "@/hooks/common/useBuildingSection";
import { useWorkPlanExcel } from "@/features/tasks/pages/work-plan/hooks/useWorkPlanExcel";
import { ImportStep2Dialog } from "@/features/tasks/pages/work-plan/components/ImportStep2Dialog";

const BuildingSectionDetailPage = () => {
  const { id, sectionId } = useParams<{ id: string; sectionId: string }>();
  const navigate = useNavigate();
  const toast = useAppToast();
  const { user, logout } = useAuthStore();
  const { moneyTypes } = useMoneyTypes();
  const isPTO = user?.roles?.includes("PTO");
  const isAccountant = user?.roles?.includes("ACCOUNTANT");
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
  const { buildingSection: allBuildingSections } = useBuildingSection(null);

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

  // Obyekt va bo'lim avtomatik tanlangan — to'g'ridan-to'g'ri Step2
  const openImportFlow = useCallback(() => {
    setDialogSelectedSection(
      sectionIdNum != null ? String(sectionIdNum) : null,
    );
    setOpenImportStep2(true);
  }, [sectionIdNum]);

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
        setError(error?.message || "Ma'lumot yuklashda xatolik");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [buildingId, sectionIdNum]);

  const formatFileSize = (bytes: string) => {
    const size = parseInt(bytes);
    if (isNaN(size)) return bytes;

    if (size < 1024) return size + " B";
    if (size < 1024 * 1024) return (size / 1024).toFixed(1) + " KB";
    return (size / (1024 * 1024)).toFixed(1) + " MB";
  };

  const handleImageUpload = async (files: FileList | File[]) => {
    if (!sectionIdNum) return;

    const imageFiles = Array.from(files).filter((file) =>
      file.type.startsWith("image/"),
    );

    if (imageFiles.length === 0) {
      toast.error("Xatolik", "Iltimos, rasm fayllarini tanlang");
      return;
    }

    setUploadingImages(true);
    try {
      await uploadFiles("BUILDING_SECTION", sectionIdNum, imageFiles);
      toast.success("Муваффақиятли", `${imageFiles.length} ta rasm yuklandi`);
      await reloadSection();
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
    if (!sectionIdNum) return;

    const documentFiles = Array.from(files);

    if (documentFiles.length === 0) {
      toast.error("Xatolik", "Iltimos, hujjat fayllarini tanlang");
      return;
    }

    setUploadingDocuments(true);
    try {
      await uploadFiles("BUILDING_SECTION", sectionIdNum, documentFiles);
      toast.success(
        "Муваффақиятли",
        `${documentFiles.length} ta hujjat yuklandi`,
      );
      await reloadSection();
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

  const handleEditSection = () => {
    setSectionDialogOpen(true);
  };

  const confirmDeleteSection = async () => {
    if (!section || !sectionIdNum) return;

    if (
      window.confirm(`"${section.name}" bo'limini o'chirishni tasdiqlaysizmi?`)
    ) {
      try {
        await deleteBuildingSection(sectionIdNum);
        toast.success("Муваффақиятли", "Bo'lim o'chirildi");
        navigate(`/objects/${buildingId}`);
      } catch (error: any) {
        console.error("Section delete error:", error);
        toast.error(
          "Xatolik",
          error?.response?.data?.message || "O'chirishda xatolik",
        );
      }
    }
  };

  const confirmDeleteImage = async () => {
    try {
      await deleteFile(imagePath);
      toast.success("Муваффақиятли", "Расм ўчирилди");
      await reloadSection();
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
      await reloadSection();
    } catch (error: any) {
      toast.error(
        "Хатолик",
        error?.response?.data?.message || "Файлни ўчиришда хатолик",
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

  const totalFiles =
    (section.images?.length || 0) + (section.files?.length || 0);

  return (
    <div className="w-full h-full flex flex-col bg-white overflow-y-auto">
      {/* Header */}
      <div className="flex-shrink-0 border-b bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(`/objects/${buildingId}`)}
              className="p-2"
            >
              <X size={20} />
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
      <div className="flex-1 p-6 space-y-6">
        {/* Title and Document Count */}
        {isPTO && (
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {section.name}
            </h1>
            <Button
              variant="outline"
              size="sm"
              className="gap-2 border-gray-200 hover:bg-gray-50 hover:border-gray-300"
              onClick={openImportFlow}
            >
              <FileText className="size-4" />
              Смета файлларини юклаш
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-2 border-gray-200 hover:bg-gray-50 hover:border-gray-300"
              asChild
            >
              <Link
                to={`/tasks/work-plan${buildingId != null && sectionIdNum != null ? `?buildingId=${buildingId}&buildingSectionId=${sectionIdNum}` : ""}`}
              >
                <FileText className="size-4" />
                Смета
              </Link>
            </Button>
            <p className="text-gray-600 mt-2">{totalFiles} файл</p>
          </div>
        )}

        {/* Images Section */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Расмлар</h2>
            {!isAccountant && (
              <>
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
              </>
            )}
          </div>

          {/* Images Grid */}
          {section.images && section.images.length > 0 ? (
            <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {section.images.map((image, index) => (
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
                    {!isAccountant && (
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
                    )}
                  </div>
                  <div className="mt-2">
                    <p className="text-xs text-gray-700 truncate">
                      {image.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatFileSize(image.size)}
                    </p>
                  </div>
                </div>
              ))}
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
            <h2 className="text-xl font-semibold text-gray-900">Ҳужжатлар</h2>
            {!isAccountant && (
              <>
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
              </>
            )}
          </div>

          {/* Documents List */}
          {section.files && section.files.length > 0 ? (
            <div className="space-y-2">
              {section.files.map((file, index) => (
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
                        {formatFileSize(file.size)}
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
                    {!isAccountant && (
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
                    )}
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
            };
            await updateBuildingSection(sectionIdNum, updateData);
            toast.success("Муваффақиятли", "Bo'lim yangilandi");
            await reloadSection();
            return { success: true };
          } catch (error: any) {
            console.error("Section update error:", error);
            return {
              success: false,
              error: error?.response?.data?.message || "Yangilashda xatolik",
            };
          }
        }}
        section={section}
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
        open={deleteSectionOpen}
        onOpenChange={setDeleteSectionOpen}
        onConfirm={confirmDeleteSection}
        title={`"${section?.name}" бўлимини ўчириш`}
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

export default BuildingSectionDetailPage;
