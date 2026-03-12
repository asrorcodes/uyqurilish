import { useState, useCallback, useEffect, useMemo } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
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
import { useStoredPermissions } from "@/shared/common/usePermissions";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { useQueryClient } from "@tanstack/react-query";
import { useMoneyTypesQuery } from "@/features/employees/hooks/useEmployees";
import { MoneyReqCreateModal } from "./MoneyReqCreateModal";
import { RequestMoneyDetailModal } from "./RequestMoneyDetailModal";
import {
  createMoneyRequest,
  payRequisition,
  type PayRequestPayload,
} from "../api/requestMoneyApi";
import type { MoneyRequestCreateRequest } from "../api/requestMoneyApi";
import { useUserBuildings } from "@/hooks/common/useBuildings";

/**
 * Пул сўровлари (RequestMoney) борди.
 *
 * Асосий вазифалар:
 * - фильтрлар (объект, ходим, сана ва ҳ.к.) билан пул сўровларини кўриш;
 * - борд (канбан) ва жадвал режими ўртасида алмашиш;
 * - янги пул сўрови яратиш ва мавжудини таҳрирлаш/тўлаш;
 * - статусларни (PENDING → ACCEPTED → ARCHIVED) ўзгартириш.
 *
 * Бу компонент фақат UI / eventларни бошқаради, маълумотларни олиш логикаси
 * `useMoneyRequisitionsBoard` ва `useMoneyRequisitionsTableInfinite` ҳукларига бериб юборилган.
 */

const STORAGE_KEY_FILTERS = "request-money-board-filters";

const emptyModalData = {
  buildingId: null as number | null,
  moneyType: "",
  moneyTypeId: null as number | null,
  amount: 0,
  madeAmount: 0,
  comment: "",
  madeComment: "",
};

const RequestMoney = () => {
  const toast = useAppToast();
  const queryClient = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();
  const { data: moneyTypes = [] } = useMoneyTypesQuery();
  // Доскa / жадвал учун умумий фильтрлар (localStorage орқали сақланади)
  const [filters, setFilters] = useState<MoneyBoardFiltersType>({
    datePreset: 30,
  });
  // Канбан (board) ёки жадвал (table) режими
  const [viewMode, setViewMode] = useState<ViewMode>("board");
  // Канбанда архивланган сўровларни кўрсатиш/йошириш
  const [showArchived, setShowArchived] = useState(true);

  // Яратиш / таҳрирлаш модали ҳолати
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<MoneyRequisitionItem | null>(null);
  const [modalData, setModalData] = useState(emptyModalData);

  // Деталлар модали (бир сўров ичидаги itemлар бўйича тўловлар)
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailRequestId, setDetailRequestId] = useState<number | null>(null);
  const [detailStatus, setDetailStatus] =
    useState<MoneyRequisitionStatus | null>(null);

  // Жадвал учун қайта юклаш триггери (react-query hook ичида ишлатилади)
  const [tableRefreshTrigger, setTableRefreshTrigger] = useState(0);
  const [searchParams] = useSearchParams();
  // URL dagi `?type=WORK_ORDER|COUNTER_PARTY` accountant учун фильтрлашга хизмат қилади
  const rawType = searchParams.get("type");
  const requestType =
    rawType === "WORK_ORDER" || rawType === "COUNTER_PARTY"
      ? rawType
      : undefined;
  // moneyrequest бўйича permissions (созламалар / login пайтида ёзилган)
  const storedPermissions = useStoredPermissions();
  const moneyRequestPerm = useMemo(
    () => storedPermissions.find((p) => p?.name === "moneyrequest"),
    [storedPermissions],
  );
  const user = useAuthStore((s) => s.user);
  const isSupplier =
    user?.roles?.some((r) => String(r).toUpperCase() === "SUPPLIER") ?? false;
  const isAccountant =
    user?.roles?.some((r) => String(r).toUpperCase() === "ACCOUNTANT") ?? false;
  const isForeman =
    user?.roles?.some((r) => String(r).toUpperCase() === "FOREMAN") ?? false;

  // Notification орқали келган WORK_ORDER PENDING сўровнинг деталини очиш учун
  const [notificationPendingId, setNotificationPendingId] = useState<
    number | null
  >(null);

  // Location state дан notification Pending ID ни олиб, локал state'га ёзиш
  useEffect(() => {
    const state = (location.state || {}) as {
      openPendingFromNotificationId?: number;
    };

    if (state.openPendingFromNotificationId) {
      setNotificationPendingId(state.openPendingFromNotificationId);
      navigate(location.pathname + location.search, {
        replace: true,
        state: {},
      });
    }
  }, [location.state, location.pathname, location.search, navigate]);

  /**
   * Ролга қараб сўров турини аниқлаш:
   * - ACCOUNTANT: URL'dan келган `type` ни олади;
   * - SUPPLIER: фақат контрагентлар бўйича (COUNTER_PARTY);
   * - FOREMAN: фақат иш буйруқлари бўйича (WORK_ORDER).
   */
  let computedType: "WORK_ORDER" | "COUNTER_PARTY" | undefined = undefined;
  if (isAccountant) {
    computedType = requestType;
  } else if (isSupplier) {
    computedType = "COUNTER_PARTY";
  } else if (isForeman) {
    computedType = "WORK_ORDER";
  }

  // Рухсатлар: таъминотчи (SUPPLIER) учун барча CRUD блокланади
  const canCreate =
    Boolean(moneyRequestPerm?.permission?.isCreate) && !isSupplier;
  const canMadeMoney =
    Boolean(moneyRequestPerm?.permission?.isMadeMoney) && !isSupplier;
  const canUpdate =
    Boolean(moneyRequestPerm?.permission?.isUpdate) && !isSupplier;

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
  } = useMoneyRequisitionsBoard(
    { ...filters, type: computedType },
    showArchived,
  );

  // const { data: buildings = [] } = useRequestMoneyBuildings();
  // Фойдаланувчига тегишли объектлар (FOREMAN/ACCOUNTANT учун чекланган рўйхат)
  const { buildings } = useUserBuildings();

  // Фильтрларни localStorage дан ўқиб олиш (refresh / қайта кирганда сақлаш)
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

  // Фильтрлар ўзгарганда localStorage'га ёзиш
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

  /**
   * Борд ва жадвал учун умумий қайта юклаш:
   * - борд hook'ини refetch қилади;
   * - react-query кешларини (борд+жадвал) invalidate қилади.
   */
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

  /**
   * Картани "Архивланди" статусига ўтказиш.
   * Ҳам борддаги drag&drop орқали, ҳам контекст меню орқали чақирилиши мумкин.
   */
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

  // "Пул сўраш" – янги сўров яратиш модали
  const handleAddNewReq = useCallback(() => {
    setEditItem(null);
    setModalData(emptyModalData);
    setCreateModalOpen(true);
  }, []);

  /**
   * Яратиш / таҳрирлаш модалини тўлиқ ёпиш:
   * - локал ҳолатни тозалайди;
   * - борд ва жадвални қайта юклайди.
   */
  const handleCloseCreateModal = useCallback(() => {
    setCreateModalOpen(false);
    setEditItem(null);
    setModalData(emptyModalData);
    invalidateAll();
    setTableRefreshTrigger((t) => t + 1);
  }, [invalidateAll]);

  // Модалнинг onOpenChange колбэки – фақат UI toggle, API чақирилмайди
  const handleCreateModalOpenChange = useCallback((open: boolean) => {
    setCreateModalOpen(open);
    if (!open) {
      setEditItem(null);
      setModalData(emptyModalData);
    }
  }, []);

  /**
   * "Сақлаш" тугмаси:
   * - агар editItem бор бўлса → бухгалтер пул тўлаётган сценарий;
   * - акс ҳолда → янги пул сўрови яратиш.
   */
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
        comment: modalData.madeComment,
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

  /**
   * Жадвал/борддаги қаторга клик:
   * - агар `hasDetail = true` бўлса → деталлар модали (RequestMoneyDetailModal);
   * - акс ҳолда → MoneyReqCreateModal орқали "оддий" сўровни таҳрирлаш.
   */
  const handleEdit = useCallback((row: MoneyRequisitionItem) => {
    if (row.hasDetail) {
      setDetailRequestId(row.id);
      setDetailStatus(row.status);
      setDetailModalOpen(true);
      return;
    }
    setEditItem(row);
    setModalData({
      buildingId: row.buildingId,
      moneyType: row.finance?.moneyType ?? "",
      moneyTypeId: row.finance?.moneyTypeId ?? null,
      amount: row.finance?.total ?? 0,
      madeAmount: row.finance?.made ?? 0,
      comment: row.comment ?? "",
      madeComment: row.madeComment ?? "",
    });
    setCreateModalOpen(true);
  }, []);

  // Канбан картаси устига клик → худди жадвалдаги қатор кеби қайта ишлатилади
  const handleCardClick = useCallback(
    (item: MoneyRequisitionItem) => {
      handleEdit(item);
    },
    [handleEdit],
  );

  /** Board: Кутилмоқда → Тасдиқланди га ташланганда `hasDetail` бўйича мос модални очиш */
  const handleBoardStatusChange = useCallback(
    (item: MoneyRequisitionItem, newStatus: MoneyRequisitionStatus) => {
      if (isSupplier) return;
      if (newStatus === "ACCEPTED") {
        handleEdit(item);
        return;
      }
      handleStatusChange(item, newStatus);
    },
    [handleEdit, handleStatusChange, isSupplier],
  );

  // Notification Pending ID келганда, pending рўйхатидан топиб, детал модални очиш
  useEffect(() => {
    if (!notificationPendingId) return;
    const item = pending.find((p) => p.id === notificationPendingId);
    if (!item) return;
    handleEdit(item);
    setNotificationPendingId(null);
  }, [notificationPendingId, pending, handleEdit]);

  const moneysOptions = moneyTypes.map((m) => ({
    label: m.code,
    value: m.code,
    id: m.id,
  }));

  return (
    <div className="h-full flex flex-col bg-slate-50">
      <div className="sticky top-0 z-20 bg-slate-50">
        <MoneyBoardFilters
          filters={{ ...filters, type: computedType }}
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
              filters={{ ...filters, type: computedType }}
              refreshTrigger={tableRefreshTrigger}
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
          isSupplier ||
          (!!editItem &&
            (editItem.status === "ARCHIVED" || editItem.status === "ACCEPTED"))
        }
        readOnlyComment={
          isSupplier ||
          (!!editItem &&
            (editItem.status === "ARCHIVED" || editItem.status === "ACCEPTED"))
        }
      />

      <RequestMoneyDetailModal
        open={detailModalOpen}
        onOpenChange={(open) => {
          setDetailModalOpen(open);
          if (!open) setDetailStatus(null);
        }}
        requestMoneyId={detailRequestId}
        onSuccess={() => {
          invalidateAll();
          setTableRefreshTrigger((t) => t + 1);
        }}
        disableSave={
          isSupplier ||
          (isForeman &&
            (detailStatus === "PENDING" ||
              detailStatus === "ACCEPTED" ||
              detailStatus === "ARCHIVED")) ||
          detailStatus === "ARCHIVED" ||
          detailStatus === "ACCEPTED"
        }
        readOnlyComment={
          isSupplier ||
          (isForeman &&
            (detailStatus === "PENDING" ||
              detailStatus === "ACCEPTED" ||
              detailStatus === "ARCHIVED")) ||
          detailStatus === "ARCHIVED" ||
          detailStatus === "ACCEPTED"
        }
        hidePayments={
          detailStatus === "ACCEPTED" || detailStatus === "ARCHIVED"
        }
      />
    </div>
  );
};

export default RequestMoney;
