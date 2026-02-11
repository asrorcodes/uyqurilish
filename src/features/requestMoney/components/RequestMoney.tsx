import { useState, useCallback, useEffect } from "react";
import { MoneyBoardFilters, type ViewMode } from "./MoneyBoardFilters";
import { MoneyKanbanBoard } from "./MoneyKanbanBoard";
import { MoneyRequisitionsTable } from "./MoneyRequisitionsTable";
import { useMoneyRequisitionsBoard } from "../hooks/useMoneyRequisitionsBoard";
import type {
  MoneyBoardFiltersType,
  MoneyRequisitionItem,
  MoneyRequisitionStatus,
} from "../types";
import { useAppToast } from "@/components/common/Toast";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { permissions } from "@/shared/common/permissionApi";
import { useQueryClient } from "@tanstack/react-query";
import { useMoneyTypes } from "@/features/employees/hooks/useEmployees";
import { MoneyReqCreateModal } from "@/features/requests/pages/requestMoney/components/MoneyReqCreateModal";
import { RequestMoneyDetailModal } from "@/features/requests/pages/requestMoney/components/RequestMoneyDetailModal";
import {
  createMoneyRequest,
  payRequisition,
  type PayRequestPayload,
} from "@/features/requests/pages/requestMoney/api/requestMoneyApi";
import type { MoneyRequestCreateRequest } from "@/features/requests/pages/requestMoney/types";
import { useBuildings } from "@/features/objects/hooks/useBuildings";

const STORAGE_KEY_FILTERS = "request-money-board-filters";
const PERMISSIONS_CACHE_KEY = "requestMoney:permissions";
const PERMISSIONS_CACHE_TTL = 5 * 60 * 1000;

const emptyModalData = {
  buildingId: null as number | null,
  moneyType: "",
  moneyTypeId: null as number | null,
  amount: 0,
  madeAmount: 0,
  comment: "",
};

const RequestMoney = () => {
  const toast = useAppToast();
  const queryClient = useQueryClient();
  const { moneyTypes } = useMoneyTypes();
  const [filters, setFilters] = useState<MoneyBoardFiltersType>({
    datePreset: 30,
  });
  const [viewMode, setViewMode] = useState<ViewMode>("board");
  const [showArchived, setShowArchived] = useState(true);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<MoneyRequisitionItem | null>(null);
  const [modalData, setModalData] = useState(emptyModalData);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailRequestId, setDetailRequestId] = useState<number | null>(null);
  const [detailStatus, setDetailStatus] =
    useState<MoneyRequisitionStatus | null>(null);
  const [canCreate, setCanCreate] = useState(false);
  const [canMadeMoney, setCanMadeMoney] = useState(false);
  const [canUpdate, setCanUpdate] = useState(false);

  const {
    pending,
    accepted,
    archived,
    loading,
    isFetching,
    pendingLoading,
    acceptedLoading,
    archivedLoading,
    error,
    refetch,
    handleStatusChange,
  } = useMoneyRequisitionsBoard(filters, showArchived);

  const { buildings } = useBuildings({});

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY_FILTERS);
      if (stored) {
        const parsed = JSON.parse(stored) as MoneyBoardFiltersType;
        setFilters({ ...parsed, datePreset: parsed.datePreset ?? 30 });
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      if (Object.keys(filters).length > 0) {
        window.localStorage.setItem(
          STORAGE_KEY_FILTERS,
          JSON.stringify(filters),
        );
      } else {
        window.localStorage.removeItem(STORAGE_KEY_FILTERS);
      }
    } catch {
      // ignore
    }
  }, [filters]);

  useEffect(() => {
    const loadPermissions = async () => {
      try {
        const cached = sessionStorage.getItem(PERMISSIONS_CACHE_KEY);
        if (cached) {
          const { data, timestamp } = JSON.parse(cached);
          if (Date.now() - timestamp < PERMISSIONS_CACHE_TTL) {
            setCanCreate(Boolean(data?.isCreate));
            setCanMadeMoney(Boolean(data?.isMadeMoney));
            setCanUpdate(Boolean(data?.isUpdate));
            return;
          }
        }
      } catch {
        // ignore
      }
      try {
        const res = await permissions();
        const list = res?.data || [];
        const item = list.find(
          (p: { name?: string }) => p?.name === "moneyrequest",
        );
        const data = {
          isCreate: Boolean(item?.permission?.isCreate),
          isDelete: Boolean(item?.permission?.isDelete),
          isMadeMoney: Boolean(item?.permission?.isMadeMoney),
          isUpdate: Boolean(item?.permission?.isUpdate),
        };
        setCanCreate(data.isCreate);
        setCanMadeMoney(data.isMadeMoney);
        setCanUpdate(data.isUpdate);
        sessionStorage.setItem(
          PERMISSIONS_CACHE_KEY,
          JSON.stringify({ data, timestamp: Date.now() }),
        );
      } catch {
        setCanCreate(false);
        setCanMadeMoney(false);
        setCanUpdate(false);
      }
    };
    loadPermissions();
  }, []);

  const invalidateAll = useCallback(() => {
    refetch();
    queryClient.invalidateQueries({ queryKey: ["money-requisitions"] });
    queryClient.invalidateQueries({ queryKey: ["money-requisitions-table"] });
  }, [refetch, queryClient]);

  const handleFiltersChange = useCallback(
    (nextFilters: MoneyBoardFiltersType) => {
      setFilters(nextFilters);
    },
    [],
  );

  const handleArchive = useCallback(
    async (item: MoneyRequisitionItem) => {
      try {
        await handleStatusChange(item, "ARCHIVED");
        toast.success("Муваффақиятли", "Пул сўрови архивга ўтказилди");
      } catch (e: unknown) {
        const msg =
          (
            e as {
              response?: { data?: { message?: string } };
              message?: string;
            }
          )?.response?.data?.message ||
          (e as { message?: string })?.message ||
          "Архивга ўтказишда хатолик";
        toast.error("Хатолик", msg);
      }
    },
    [handleStatusChange, toast],
  );

  const handleAddNewReq = useCallback(() => {
    setEditItem(null);
    setModalData(emptyModalData);
    setCreateModalOpen(true);
  }, []);

  const handleCloseCreateModal = useCallback(() => {
    setCreateModalOpen(false);
    setEditItem(null);
    setModalData(emptyModalData);
    invalidateAll();
  }, [invalidateAll]);

  const handleCreateModalOpenChange = useCallback((open: boolean) => {
    setCreateModalOpen(open);
    if (!open) {
      setEditItem(null);
      setModalData(emptyModalData);
    }
  }, []);

  const handleCreateSubmit = useCallback(async () => {
    if (!modalData.moneyTypeId) {
      toast.error("Хатолик", "Валюта мажбурий");
      return;
    }
    if (modalData.amount <= 0) {
      toast.error("Хатолик", "Сўралган суммани киритинг");
      return;
    }
    if (editItem) {
      const payload: PayRequestPayload = {
        amount: modalData.madeAmount,
        sourceId: editItem.sourceId,
        requestMoneyId: editItem.id,
        tagsRequest: [],
      };
      try {
        await payRequisition(editItem.requisitionId, payload);
        toast.success("Муваффақиятли", "Пул берилди");
        handleCloseCreateModal();
      } catch (e: unknown) {
        const msg =
          (
            e as {
              response?: { data?: { message?: string } };
              message?: string;
            }
          )?.response?.data?.message ||
          (e as { message?: string })?.message ||
          "";
        toast.error("Хатолик", `Пул беришда муаммо ${msg}`);
      }
      return;
    }
    const createData: MoneyRequestCreateRequest = {
      type: "REQUEST_MONEY",
      sub: {
        moneyTypeId: modalData.moneyTypeId!,
        amount: modalData.amount,
        comment: modalData.comment,
        sourceId: modalData.buildingId!!,
      },
    };
    try {
      await createMoneyRequest(createData);
      toast.success("Муваффақиятли", "Пул сўрови яратилди");
      handleCloseCreateModal();
    } catch (e: unknown) {
      toast.error("Хатолик", "Пул сўрашда муаммо");
    }
  }, [modalData, editItem, toast, handleCloseCreateModal]);

  const handleEdit = useCallback((row: MoneyRequisitionItem) => {
    if (row.hasDetail) {
      setDetailRequestId(row.id);
      setDetailStatus(row.status);
      setDetailModalOpen(true);
      return;
    }
    setEditItem(row);
    setModalData({
      buildingId: 0,
      moneyType: row.finance?.moneyType ?? "",
      moneyTypeId: row.finance?.moneyTypeId ?? null,
      amount: row.finance?.total ?? 0,
      madeAmount: row.finance?.made ?? 0,
      comment: row.comment ?? "",
    });
    setCreateModalOpen(true);
  }, []);

  const handleCardClick = useCallback(
    (item: MoneyRequisitionItem) => {
      handleEdit(item);
    },
    [handleEdit],
  );

  /** Board: Кутилмоқда → Тасдиқланди ga tashlaganda hasDetail boʻyicha mos modal ochiladi */
  const handleBoardStatusChange = useCallback(
    (item: MoneyRequisitionItem, newStatus: MoneyRequisitionStatus) => {
      if (newStatus === "ACCEPTED") {
        handleEdit(item);
        return;
      }
      handleStatusChange(item, newStatus);
    },
    [handleEdit, handleStatusChange],
  );

  const moneysOptions = moneyTypes.map((m) => ({
    label: m.code,
    value: m.code,
    id: m.id,
  }));

  return (
    <div className="h-full flex flex-col bg-slate-50">
      <div className="sticky top-0 z-20 bg-slate-50">
        <MoneyBoardFilters
          filters={filters}
          onFiltersChange={handleFiltersChange}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          isFetching={isFetching}
        />
      </div>

      <div className="flex-1 overflow-hidden px-4 pb-4 pt-3 relative">
        {viewMode === "table" ? (
          <div className="flex flex-col gap-3 h-full">
            <MoneyRequisitionsTable
              filters={filters}
              onRowClick={handleEdit}
              action={
                canCreate ? (
                  <Button
                    onClick={handleAddNewReq}
                    className="flex items-center gap-2 bg-[#635bff] hover:bg-[#5548d9] text-white h-9 rounded-lg shrink-0"
                  >
                    <Plus className="size-4" />
                    Пул сўраш
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : loading ? (
          <div className="h-full flex items-center justify-center">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 px-8 py-6 flex flex-col items-center gap-4 max-w-md w-full">
              <div className="flex items-center justify-center w-12 h-12 rounded-full bg-blue-50">
                <Loader2 className="h-6 w-6 animate-spin text-[#635bff]" />
              </div>
              <div className="space-y-1 text-center">
                <div className="text-sm font-medium text-gray-900">
                  Маълумот юкланмоқда...
                </div>
                <div className="text-xs text-gray-500">
                  Пул сўровлари юкланмоқда.
                </div>
              </div>
              <div className="w-full pt-2 space-y-2">
                <Skeleton className="h-2 w-full" />
                <Skeleton className="h-2 w-5/6" />
                <Skeleton className="h-2 w-4/6" />
              </div>
            </div>
          </div>
        ) : error ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center space-y-4">
              <div className="text-red-600 text-lg font-semibold">
                Хатолик юз берди
              </div>
              <div className="text-sm text-gray-600">{error}</div>
              <button
                type="button"
                onClick={() => refetch()}
                className="px-4 py-2 bg-[#635bff] text-white rounded-lg hover:bg-[#5548d9] transition-colors text-sm font-medium"
              >
                Қайта юклаш
              </button>
            </div>
          </div>
        ) : (
          <MoneyKanbanBoard
            pending={pending}
            accepted={accepted}
            archived={archived}
            pendingLoading={pendingLoading}
            acceptedLoading={acceptedLoading}
            archivedLoading={archivedLoading}
            onCardClick={handleCardClick}
            onStatusChange={handleBoardStatusChange}
            onArchive={handleArchive}
            showArchived={showArchived}
            onShowArchivedChange={setShowArchived}
          />
        )}
      </div>

      <MoneyReqCreateModal
        open={createModalOpen}
        onOpenChange={handleCreateModalOpenChange}
        modalData={modalData}
        buildings={buildings}
        onModalDataChange={setModalData}
        moneysOptions={moneysOptions}
        permissions={{
          isMadeMoney: canMadeMoney,
          isUpdate: canUpdate,
          isUpdateStatus: true,
        }}
        isEditing={editItem != null}
        onCreate={handleCreateSubmit}
        onClose={handleCloseCreateModal}
        disableSave={
          !!editItem &&
          (editItem.status === "ARCHIVED" || editItem.status === "ACCEPTED")
        }
      />

      <RequestMoneyDetailModal
        open={detailModalOpen}
        onOpenChange={(open) => {
          setDetailModalOpen(open);
          if (!open) setDetailStatus(null);
        }}
        requestMoneyId={detailRequestId}
        onSuccess={invalidateAll}
        disableSave={detailStatus === "ARCHIVED" || detailStatus === "ACCEPTED"}
      />
    </div>
  );
};

export default RequestMoney;
