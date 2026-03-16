import { useMemo, useCallback } from "react";
import { usePermissions } from "@/shared/common/usePermissions";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

/**
 * Доска ва иш сўровлари учун барча рухсатлар ва ролларни бир жойда бошқариш.
 * - usePermissions() орқали workrequest рухсатлари (пул сўраш, яратиш, статус ўзгартириш ва ҳ.к.)
 * - useAuthStore() орқали фойдаланувчи роллари (WAREHOUSEMAN, FOREMAN, ACCOUNTANT)
 * Модаллар, handleStatusChange, columnTitleOverrides ва бошқа UI да ишлатилади.
 */

export interface BoardWorkRequestPermissions {
  isRequestMoney: boolean;
  isCreate: boolean;
  isUpdateStatus: boolean;
  isUpdateChildStatus: boolean;
  isUpdate: boolean;
  isDelete: boolean;
}

const EMPTY_WORK_REQUEST_PERMISSIONS: BoardWorkRequestPermissions = {
  isRequestMoney: false,
  isCreate: false,
  isUpdateStatus: false,
  isUpdateChildStatus: false,
  isUpdate: false,
  isDelete: false,
};

/**
 * Барча доска рухсатлари ва роллар: workrequest permission + user roles.
 */
export function useBoardPermissions() {
  const { data: permissionsList } = usePermissions();
  const { user } = useAuthStore();

  const workRequestPermissions = useMemo((): BoardWorkRequestPermissions => {
    const item = permissionsList?.find((p) => p?.name === "workrequest");
    const perm = item?.permission;
    if (!perm) return EMPTY_WORK_REQUEST_PERMISSIONS;
    return {
      isRequestMoney: Boolean(perm.isRequestMoney),
      isCreate: Boolean(perm.isCreate),
      isUpdateStatus: Boolean(perm.isUpdateStatus),
      isUpdateChildStatus: Boolean(perm.isUpdateChildStatus),
      isUpdate: Boolean(perm.isUpdate),
      isDelete: Boolean(perm.isDelete),
    };
  }, [permissionsList]);

  /** handleStatusChange да рухсат текшириш учун: isCreate, isUpdateStatus, isUpdateChildStatus */
  const getWorkRequestPermissions = useCallback(
    () => ({
      isCreate: workRequestPermissions.isCreate,
      isUpdateStatus: workRequestPermissions.isUpdateStatus,
      isUpdateChildStatus: workRequestPermissions.isUpdateChildStatus,
    }),
    [workRequestPermissions],
  );

  const isWarehouseman = Boolean(user?.roles?.includes("WAREHOUSEMAN"));
  const isForeman = Boolean(user?.roles?.includes("FOREMAN"));
  const isAccountant = Boolean(user?.roles?.includes("ACCOUNTANT"));
  const isAdmin = Boolean(user?.roles?.includes("ADMIN"));

  return {
    workRequestPermissions,
    getWorkRequestPermissions,
    isWarehouseman,
    isForeman,
    isAccountant,
    isAdmin,
  };
}
