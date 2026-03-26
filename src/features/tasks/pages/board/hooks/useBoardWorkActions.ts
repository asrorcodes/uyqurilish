import { useCallback } from "react";
import { useAppToast } from "@/components/common/toast";
import { updateWorkStatus, archiveCreatedWorks } from "../api/boardApi";
import type { BoardWorkItem } from "../types";

export interface UseBoardWorkActionsParams {
  refetch: (showLoading?: boolean) => Promise<void>;
  handleDeleteCreatedWork: (id: number) => Promise<void>;
  handleDeleteWorkOrder: (id: number) => Promise<void>;
  isForeman?: boolean;
  isWarehouseman?: boolean;
}

/**
 * Доскада битта иш учун амаллар: архивлаш тугмаси кўринадими, архивлаш, ўчириш.
 */
export function useBoardWorkActions({
  refetch,
  handleDeleteCreatedWork,
  handleDeleteWorkOrder,
  isForeman = false,
  isWarehouseman = false,
}: UseBoardWorkActionsParams) {
  const toast = useAppToast();

  const canArchive = useCallback(
    (work: BoardWorkItem) => {
      if (isForeman) return false;
      if (isWarehouseman && work.status === "IN_PROGRESS") return false;
      return true;
    },
    [isForeman, isWarehouseman],
  );

  const handleArchive = useCallback(
    async (work: BoardWorkItem) => {
      try {
        if (work.status === "IN_PROGRESS" || work.status === "FINISHED") {
          await updateWorkStatus(work.id, "ARCHIVED");
          toast.success("Муваффақиятли", "Иш архивланди");
          await refetch();
        } else {
          await archiveCreatedWorks([work.id]);
          toast.success("Муваффақиятли", "Иш архивланди");
          await refetch();
        }
      } catch (error: unknown) {
        const err = error as { response?: { data?: { message?: string } } };
        console.error("Error archiving work:", error);
        toast.error(
          "Хатолик",
          err?.response?.data?.message || "Архивлашда хатолик",
        );
      }
    },
    [refetch, toast],
  );

  const handleDelete = useCallback(
    async (work: BoardWorkItem) => {
      try {
        if (work.status === "CREATED") {
          await handleDeleteCreatedWork(work.id);
        } else {
          await handleDeleteWorkOrder(work.id);
        }
        await refetch();
      } catch (error) {
        console.error("Error deleting work:", error);
      }
    },
    [refetch, handleDeleteCreatedWork, handleDeleteWorkOrder],
  );

  return { canArchive, handleArchive, handleDelete };
}
