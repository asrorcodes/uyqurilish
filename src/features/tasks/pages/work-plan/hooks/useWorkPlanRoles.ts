import { useMemo, useCallback } from "react";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { useAppToast } from "@/components/common/Toast";

export function useWorkPlanRoles() {
  const { user } = useAuthStore();
  const toast = useAppToast();

  const normalizedRoles = useMemo(
    () =>
      (user?.roles ?? []).map((role) =>
        typeof role === "string" ? role.toUpperCase() : String(role ?? "")
      ),
    [user?.roles]
  );

  const isPtoUser = useMemo(
    () => normalizedRoles.includes("PTO"),
    [normalizedRoles]
  );

  const isForemanUser = useMemo(
    () => normalizedRoles.includes("FOREMAN"),
    [normalizedRoles]
  );

  const isReadOnly = isForemanUser;

  const ensureCanModify = useCallback(() => {
    if (isReadOnly) {
      toast.warning("Рухсат берилмаган", "Сизга бу амални бажаришга рухсат йўқ");
      return false;
    }
    return true;
  }, [isReadOnly, toast]);

  return {
    isPtoUser,
    isForemanUser,
    isReadOnly,
    ensureCanModify,
  };
}

