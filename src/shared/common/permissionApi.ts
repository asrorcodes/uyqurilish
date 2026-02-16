import { api } from "@/shared/lib/axios";

const PERMISSIONS_STORAGE_KEY = "app_permissions";

/** localStorage / API dan keladigan permission element tipi */
export interface PermissionItem {
  name?: string;
  permission?: {
    isCreate?: boolean;
    isUpdate?: boolean;
    isDelete?: boolean;
    isRequestMoney?: boolean;
    isUpdateStatus?: boolean;
    isUpdateChildStatus?: boolean;
    isMadeMoney?: boolean;
    [key: string]: unknown;
  };
}

/** API dan permissions olish (faqat login da ishlatiladi) */
const fetchPermissionsFromApi = async () => {
  const res = await api.get("/requisitions/permissions");
  return res.data;
};

/** Bir vaqtning o'zida bir necha chaqirilganda faqat bitta so'rov ketishi uchun */
let permissionsFetchPromise: Promise<unknown> | null = null;

/**
 * API dan permissions olish va localStorage ga saqlash.
 * Login dan keyin yoki MainLayout da (permissions bo'sh bo'lsa) chaqiriladi.
 * Agar localStorage da ma'lumot bo'lsa API chaqirilmaydi; bir necha chaqirilganda ham bitta so'rov.
 */
export const fetchAndSavePermissions = async () => {
  const stored = getPermissionsFromStorage();
  if (stored.data.length > 0) return stored;

  if (permissionsFetchPromise) return permissionsFetchPromise;

  permissionsFetchPromise = (async () => {
    try {
      const data = await fetchPermissionsFromApi();
      try {
        localStorage.setItem(PERMISSIONS_STORAGE_KEY, JSON.stringify(data));
      } catch (e) {
        console.warn("Failed to save permissions to localStorage", e);
      }
      return data;
    } finally {
      permissionsFetchPromise = null;
    }
  })();

  return permissionsFetchPromise;
};

/**
 * localStorage dan permissions olish (barcha komponentlar shundan foydalansin).
 * Login dan keyin bir marta fetchAndSavePermissions chaqiriladi, qolgan joyda faqat bu.
 */
export const getPermissionsFromStorage = (): { data: PermissionItem[] } => {
  try {
    const raw = localStorage.getItem(PERMISSIONS_STORAGE_KEY);
    if (!raw) return { data: [] };
    const parsed = JSON.parse(raw) as { data?: PermissionItem[] } | PermissionItem[];

    if (Array.isArray(parsed)) return { data: parsed };
    if (Array.isArray(parsed?.data)) return { data: parsed.data };
    return { data: [] };
  } catch {
    return { data: [] };
  }
};
