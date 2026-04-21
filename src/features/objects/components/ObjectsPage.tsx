/**
 * Obyektlar sahifasi – loyihalar (buildings) ro'yxati, qidiruv, kartochkalar.
 *
 * Struktura:
 * - Header: sarlavha, "Yangi obyekt" tugmasi
 * - Qidiruv input
 * - Kartochkalar grid: har biri ObjectCard (nomi, bo'limlar soni, qolgan summa, completion)
 * - BuildingDialog: yaratish/tahrirlash
 * - BuildingDeleteConfirmDialog: o'chirish tasdiqlash
 */
import { Plus, Folder, LogOut } from "lucide-react";
import { useState, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppToast } from "@/components/common/toast";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { useBuildings } from "../hooks/useBuildings";

import { BuildingDialog } from "./BuildingDialog";
import { ObjectCard } from "./ObjectCard";
import { ObjectsPageLoadingState } from "./ObjectsPageLoadingState";
import { ObjectsPageErrorState } from "./ObjectsPageErrorState";
import { BuildingDeleteConfirmDialog } from "./BuildingDeleteConfirmDialog";
import { useMoneyTypesQuery } from "@/features/employees/hooks/useEmployees";
import { NotificationBell } from "@/components/websocket/NotificationBell";
import {
  buildingCreate,
  buildingUpdate,
  buildingDelete,
} from "../api/buildingApi";
import type {
  BuildingItem,
  BuildingCreateRequest,
  BuildingUpdateRequest,
} from "../types/building";
import { useUserBuildings } from "@/hooks/common/useBuildings";

const ObjectsPage = () => {
  const toast = useAppToast();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const isPTO = user?.roles?.includes("PTO");
  const isAccountant = user?.roles?.includes("ACCOUNTANT");
  const [showPtoLogoutDialog, setShowPtoLogoutDialog] = useState(false);

  // ========== Qidiruv ==========
  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchText), 400);
    return () => clearTimeout(t);
  }, [searchText]);

  // ========== Dialog state ==========
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBuilding, setEditingBuilding] = useState<BuildingItem | null>(
    null,
  );
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingBuilding, setDeletingBuilding] = useState<BuildingItem | null>(
    null,
  );

  // ========== Ma'lumotlar ==========
  const [page] = useState(0);
  const [size] = useState(20);
  const { buildings, loading, error, metadata, refetch } = useBuildings({
    page,
    size,
    search: debouncedSearch.trim() || undefined,
  });
  const { refetch: refetchUserBuildings } = useUserBuildings();

  const { data: moneyTypes = [] } = useMoneyTypesQuery();

  // ========== Handlers ==========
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

  const handleDelete = useCallback(
    (building: BuildingItem, e: React.MouseEvent) => {
      e.stopPropagation();
      setDeletingBuilding(building);
      setDeleteDialogOpen(true);
    },
    [],
  );

  const handleDeleteConfirm = useCallback(async () => {
    if (!deletingBuilding) return;
    try {
      await buildingDelete(deletingBuilding.id);
      toast.success("Муваффақиятли", "Объект ўчирилди");
      await refetch();
      await refetchUserBuildings();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error("Хатолик", e?.response?.data?.message ?? "Ўчиришда хатолик");
    } finally {
      setDeletingBuilding(null);
    }
  }, [deletingBuilding, toast, refetch, refetchUserBuildings]);

  const handleCardClick = useCallback(
    (buildingId: number) => navigate(`/objects/${buildingId}`),
    [navigate],
  );

  const handleDialogClose = useCallback(() => {
    setDialogOpen(false);
    setEditingBuilding(null);
  }, []);

  const handleDialogSubmit = useCallback(
    async (data: BuildingCreateRequest | BuildingUpdateRequest) => {
      if (editingBuilding) {
        const result = await buildingUpdate(editingBuilding.id, data);
        if (result) {
          toast.success("Муваффақиятли", "Объект янгиланди");
          await refetch();
          await refetchUserBuildings();
          return { success: true };
        }
        return { success: false, error: "Янгилашда хатолик" };
      }
      const result = await buildingCreate(data);
      if (result) {
        toast.success("Муваффақиятли", "Объект қўшилди");
        await refetch();
        await refetchUserBuildings();
        return { success: true };
      }
      return { success: false, error: "Қўшишда хатолик" };
    },
    [editingBuilding, toast, refetch, refetchUserBuildings],
  );

  // ========== İlk yuklash state ==========
  const [isFirstLoad, setIsFirstLoad] = useState(true);
  useEffect(() => {
    if (!loading) setIsFirstLoad(false);
  }, [loading]);

  // ========== Early return: loading / error ==========
  if (isFirstLoad && loading && buildings.length === 0) {
    return <ObjectsPageLoadingState />;
  }

  if (error) {
    return <ObjectsPageErrorState error={error} onRetry={refetch} />;
  }

  // ========== Asosiy render ==========
  return (
    <div className="w-full h-full flex flex-col bg-white">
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
          <div className="flex items-center gap-3">
            {isPTO && <NotificationBell />}
            {!isAccountant && (
              <Button
                onClick={handleAddNew}
                className="flex items-center gap-2 bg-[#635bff] hover:bg-[#5548e6] text-white h-9"
              >
                <Plus size={16} />
                Янги объект
              </Button>
            )}
            {isPTO && (
              <Button
                variant="outline"
                size="sm"
                className="gap-2 border-gray-200 hover:bg-gray-50 hover:border-gray-300 h-9"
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

      <div className="flex-1 overflow-y-auto p-6">
        <div className="mb-6">
          <Input
            placeholder="Қидириш..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="max-w-md"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {buildings.map((building) => (
            <ObjectCard
              key={building.id}
              building={building}
              onCardClick={handleCardClick}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>

        {buildings.length === 0 && !loading && (
          <div className="text-center py-12">
            <Folder className="text-gray-400 mx-auto mb-4" size={48} />
            <p className="text-gray-500">Объектлар топилмади</p>
          </div>
        )}

        {loading && !isFirstLoad && (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mb-4" />
            <p className="text-gray-500">Юкланмоқда...</p>
          </div>
        )}
      </div>

      <BuildingDialog
        open={dialogOpen}
        onClose={handleDialogClose}
        onSubmit={handleDialogSubmit}
        building={editingBuilding}
        moneyTypes={moneyTypes}
      />

      <BuildingDeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={(open) => {
          setDeleteDialogOpen(open);
          if (!open) setDeletingBuilding(null);
        }}
        buildingName={deletingBuilding?.name}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
};

export default ObjectsPage;
