/**
 * Location state (notification) orqali kelgan ID lar bo‘yicha ish modalini ochish.
 * TasksBoardPage dan ajratilgan — effektlar va refetch/API mantiq bir joyda.
 */
import { useState, useEffect, useRef } from "react";
import type { NavigateFunction, Location } from "react-router-dom";
import { getWorkOrder } from "../api/boardApi";
import type { WorkOrderDetail } from "../api/boardApi";
import type { BoardWorkItem, BoardStatus } from "../types";
import type { WorkModalMode } from "../components/modals/WorkModal";

function workOrderDetailToBoardItem(d: WorkOrderDetail): BoardWorkItem {
  const status: BoardStatus =
    d.status === "COMPLETED" || d.status === "PENDING"
      ? "FINISHED"
      : "IN_PROGRESS";
  return {
    id: d.id,
    workType: d.workType,
    workTypeId: 0,
    workCode: d.workCode,
    categoryName: d.workCategory ?? "",
    bossName: d.bossName,
    boosId: d.bossId,
    unit: d.unit,
    unitId: 0,
    amount: d.amount,
    moneyType: "",
    moneyTypeId: 0,
    unitPrice: d.unitPrice,
    status,
    buildingName: d.buildingName ?? "",
    buildingId: 0,
    buildingSectionName: d.buildingSection ?? "",
    buildingSectionId: 0,
    requiredWorkId: d.requiredWorkId,
    start: d.start ?? "",
    end: d.end ?? "",
    comment: d.comment ?? null,
    totalPrice: d.unitPrice * d.amount,
    buildingColor: null,
    originalStatus: d.status,
    files: d.files ?? [],
    images: d.images ?? [],
  };
}

interface UseBoardNotificationDeepLinksParams {
  location: Location;
  navigate: NavigateFunction;
  created: BoardWorkItem[];
  inProgress: BoardWorkItem[];
  finished: BoardWorkItem[];
  refetch: (showLoading?: boolean) => Promise<void>;
  openWorkModal: (work: BoardWorkItem, mode: WorkModalMode) => void;
  toastError: (title: string, message: string) => void;
}

/**
 * `location.state` dan notification ID larni o‘qiydi, keyin mos modalni ochadi.
 */
export function useBoardNotificationDeepLinks({
  location,
  navigate,
  created,
  inProgress,
  finished,
  refetch,
  openWorkModal,
  toastError,
}: UseBoardNotificationDeepLinksParams) {
  const [notificationCreatedId, setNotificationCreatedId] = useState<
    number | null
  >(null);
  const [notificationEditId, setNotificationEditId] = useState<number | null>(
    null,
  );

  const notificationEditRefetchedRef = useRef(false);
  const notificationEditFetchByApiRef = useRef(false);

  // Location state dan ID lar
  useEffect(() => {
    const state = (location.state || {}) as {
      openCreatedFromNotificationId?: number;
      openEditFromNotificationId?: number;
    };

    let shouldClearState = false;

    if (state.openCreatedFromNotificationId) {
      setNotificationCreatedId(state.openCreatedFromNotificationId);
      shouldClearState = true;
    }

    if (state.openEditFromNotificationId) {
      setNotificationEditId(state.openEditFromNotificationId);
      shouldClearState = true;
    }

    if (shouldClearState) {
      const path = location.pathname + location.search;
      const timer = setTimeout(() => {
        navigate(path, { replace: true, state: {} });
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [location.state, location.pathname, location.search, navigate]);

  // CREATED notification → viewCreated modal
  useEffect(() => {
    if (!notificationCreatedId) return;
    const work = created.find((w) => w.id === notificationCreatedId);
    if (!work) return;

    openWorkModal(work, "viewCreated");
    setNotificationCreatedId(null);
  }, [notificationCreatedId, created, openWorkModal]);

  // IN_PROGRESS / edit notification — ro‘yxatda yo‘q bo‘lsa refetch yoki GET
  useEffect(() => {
    if (!notificationEditId) return;

    const byId = (w: { id: number; requiredWorkId?: number }) =>
      w.id === notificationEditId || w.requiredWorkId === notificationEditId;

    const workInProgress = inProgress.find(byId) || finished.find(byId);

    if (workInProgress) {
      openWorkModal(workInProgress, "edit");
      setNotificationEditId(null);
      notificationEditRefetchedRef.current = false;
      notificationEditFetchByApiRef.current = false;
      return;
    }

    if (!notificationEditRefetchedRef.current) {
      notificationEditRefetchedRef.current = true;
      refetch();
      return;
    }

    if (!notificationEditFetchByApiRef.current) {
      notificationEditFetchByApiRef.current = true;
      const idToFetch = notificationEditId;
      getWorkOrder(idToFetch)
        .then((detail) => {
          const syntheticWork = workOrderDetailToBoardItem(detail);
          openWorkModal(syntheticWork, "edit");
          setNotificationEditId(null);
          notificationEditRefetchedRef.current = false;
          notificationEditFetchByApiRef.current = false;
        })
        .catch(() => {
          toastError("Хатолик", "Иш маълумотлари юкланмади");
          setNotificationEditId(null);
          notificationEditRefetchedRef.current = false;
          notificationEditFetchByApiRef.current = false;
        });
    }
  }, [
    notificationEditId,
    inProgress,
    finished,
    openWorkModal,
    refetch,
    toastError,
  ]);
}
