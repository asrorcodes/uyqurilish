import { Plus, Folder, Edit, Trash2 } from "lucide-react";
import { useState, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppToast } from "@/components/common/Toast";
import { useBuildings } from "../hooks/useBuildings";
import { useNavigate } from "react-router-dom";
import { BuildingDialog } from "./BuildingDialog";
import { useMoneyTypesQuery } from "@/features/employees/hooks/useEmployees";
import {
  buildingCreate,
  buildingUpdate,
  buildingDelete,
} from "../api/buildingApi";
import { getBuildingSectionsByBuildingId } from "@/shared/common/buildingSectionApi";
import type { BuildingItem } from "../types/building";
import { ConfirmDialog } from "@/components/common/AlertDialog/ConfirmDialog";

const ObjectsPage = () => {
  const toast = useAppToast();
  const navigate = useNavigate();
  const { data: moneyTypes = [] } = useMoneyTypesQuery();

  // States
  const [page] = useState(0);
  const [size] = useState(20);
  const [searchText, setSearchText] = useState("");
  const [sectionsCounts, setSectionsCounts] = useState<Record<number, number>>(
    {},
  );

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingBuilding, setEditingBuilding] = useState<BuildingItem | null>(
    null,
  );
  const [deletingBuilding, setDeletingBuilding] = useState<BuildingItem | null>(
    null,
  );

  // Hooks
  const { buildings, loading, error, metadata, refetch } = useBuildings({
    page,
    size,
    search: searchText.trim() || undefined,
  });

  const handleAddNew = useCallback(() => {
    setEditingBuilding(null);
    setDialogOpen(true);
  }, []);

  const handleEdit = useCallback(
    (building: BuildingItem, e: React.MouseEvent) => {
      e.stopPropagation();
      setEditingBuilding(building);
      setDialogOpen(true);
    },
    [],
  );

  // Step 1: card'dagi delete tugmasi bosilganda — faqat state'ni set qilamiz
  const handleDelete = useCallback(
    (building: BuildingItem, e: React.MouseEvent) => {
      e.stopPropagation();
      setDeletingBuilding(building);
      setDeleteDialogOpen(true);
    },
    [],
  );

  // Step 2: ConfirmDialog tasdiqlanganda — haqiqiy o'chirish logikasi (void)
  const handleDeleteConfirm = useCallback(async () => {
    if (!deletingBuilding) return;
    try {
      await buildingDelete(deletingBuilding.id);
      toast.success("Muvaffaqiyatli", "Obyekt o'chirildi");
      await refetch();
    } catch (error: any) {
      console.error("Delete error:", error);
      toast.error(
        "Xatolik",
        error?.response?.data?.message || "O'chirishda xatolik",
      );
    } finally {
      setDeletingBuilding(null);
    }
  }, [deletingBuilding, toast, refetch]);

  const handleCardClick = (buildingId: number) => {
    navigate(`/objects/${buildingId}`);
  };

  // Load sections count for each building
  useEffect(() => {
    const loadSectionsCounts = async () => {
      const counts: Record<number, number> = {};

      const promises = buildings.map(async (building) => {
        try {
          const response = await getBuildingSectionsByBuildingId(
            building.id,
            0,
            1,
          );
          counts[building.id] = response.metadata?.total || 0;
        } catch (error) {
          console.error(
            `Error loading sections count for building ${building.id}:`,
            error,
          );
          counts[building.id] = 0;
        }
      });

      await Promise.all(promises);
      setSectionsCounts(counts);
    };

    if (buildings.length > 0) {
      loadSectionsCounts();
    }
  }, [buildings]);

  const formatCurrency = (amount: number, moneyType: string) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: moneyType === "USD" ? "USD" : "UZS",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (loading && buildings.length === 0) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Yuklanmoqda...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center text-red-600">
          <p className="text-lg font-semibold mb-2">Xatolik yuz berdi</p>
          <p>{error}</p>
          <Button onClick={refetch} className="mt-4">
            Qayta yuklash
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col bg-white">
      {/* Header */}
      <div className="flex-shrink-0 border-b bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Folder className="text-blue-600" size={28} />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Объектлар</h1>
              <p className="text-sm text-gray-500 mt-0.5">
                {metadata.total} та лойиҳа
              </p>
            </div>
          </div>

          <Button
            onClick={handleAddNew}
            className="flex items-center gap-2 bg-[#635bff] hover:bg-[#5548e6] text-white h-9"
          >
            <Plus size={16} />
            Янги объект
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {/* Search */}
        <div className="mb-6">
          <Input
            placeholder="Қидириш..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="max-w-md"
          />
        </div>

        {/* Projects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {buildings.map((building) => {
            const sectionsCount = sectionsCounts[building.id] || 0;
            const remaining = building.difference || 0;
            const completionPercent = building.completionPercent || 0;

            return (
              <div
                key={building.id}
                onClick={() => handleCardClick(building.id)}
                className="bg-white border border-gray-200 rounded-lg p-5 cursor-pointer hover:shadow-md transition-shadow relative group"
              >
                {/* Action Buttons */}
                <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => handleEdit(building, e)}
                    className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                    title="Tahrirlash"
                  >
                    <Edit size={16} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => handleDelete(building, e)}
                    className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                    title="O'chirish"
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>

                {/* Top Section: Icon and Text */}
                <div className="flex items-start gap-4 mb-4">
                  <div className="flex-shrink-0 w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Folder
                      className="text-blue-600"
                      size={24}
                      strokeWidth={2}
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 text-base mb-1 leading-tight">
                      {building.name || "-"}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {sectionsCount} бўлим •{" "}
                      {formatCurrency(
                        remaining,
                        building.totalAmountMoney || "UZS",
                      )}{" "}
                      қолган
                    </p>
                  </div>
                </div>

                {/* Bottom Section: Completion Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-600 font-medium">
                      Completion
                    </span>
                    <span className="text-xs font-semibold text-orange-600">
                      {completionPercent}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-orange-500 h-2 rounded-full transition-all"
                      style={{ width: `${completionPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Empty State */}
        {buildings.length === 0 && !loading && (
          <div className="text-center py-12">
            <Folder className="text-gray-400 mx-auto mb-4" size={48} />
            <p className="text-gray-500">Объектлар топилмади</p>
          </div>
        )}
      </div>

      {/* Building Dialog */}
      <BuildingDialog
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false);
          setEditingBuilding(null);
        }}
        onSubmit={async (data) => {
          if (editingBuilding) {
            const result = await buildingUpdate(editingBuilding.id, data);
            if (result) {
              toast.success("Muvaffaqiyatli", "Obyekt yangilandi");
              await refetch();
              return { success: true };
            }
            return { success: false, error: "Yangilashda xatolik" };
          } else {
            const result = await buildingCreate(data);
            if (result) {
              toast.success("Muvaffaqiyatli", "Obyekt qo'shildi");
              await refetch();
              return { success: true };
            }
            return { success: false, error: "Qo'shishda xatolik" };
          }
        }}
        building={editingBuilding}
        moneyTypes={moneyTypes}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDeleteConfirm}
        title={`"${deletingBuilding?.name}" объектини ўчириш`}
        description="Бу амални ортга қайтариб бўлмайди. Объектни ўчиришни тасдиқлайсизми?"
        confirmText="Тасдиқлаш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />
    </div>
  );
};

export default ObjectsPage;
