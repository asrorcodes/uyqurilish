import { useState, useEffect } from "react";
import { usePermissions } from "@/shared/common/usePermissions";
import type { MoveToProgressPermissions } from "../types";

export interface UseMoveToProgressPermissionsParams {
  permissions: MoveToProgressPermissions | null;
  open: boolean;
}

/**
 * MoveToProgressModal рухсатлари: props дан ёки usePermissions (workrequest) дан.
 */
export function useMoveToProgressPermissions({
  permissions,
  open,
}: UseMoveToProgressPermissionsParams) {
  const [effectivePermissions, setEffectivePermissions] =
    useState<MoveToProgressPermissions | null>(permissions ?? null);
  const { data: permissionsList } = usePermissions();

  useEffect(() => {
    setEffectivePermissions(permissions ?? null);
  }, [permissions]);

  useEffect(() => {
    if (!open) return;
    if (permissions?.isCreate && permissions?.isUpdateStatus) return;
    const item = permissionsList?.find((p) => p?.name === "workrequest");
    const perm = item?.permission;
    if (perm) {
      setEffectivePermissions({
        isRequestMoney: Boolean(perm.isRequestMoney),
        isCreate: Boolean(perm.isCreate),
        isUpdateStatus: Boolean(perm.isUpdateStatus),
        isUpdateChildStatus: Boolean(perm.isUpdateChildStatus),
        isUpdate: Boolean(perm.isUpdate),
        isDelete: Boolean(perm.isDelete),
      });
    }
  }, [open, permissions?.isCreate, permissions?.isUpdateStatus, permissionsList]);

  return { effectivePermissions };
}
