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

/** API dan permissions olish (localStorage'siz — usePermissions hook ishlatadi) */
export const fetchRequisitionsPermissions = async (): Promise<PermissionItem[]> => {
  const res = await api.get("/requisitions/permissions");
  const data = res.data;
  if (Array.isArray(data)) return data;
  if (data?.data != null && Array.isArray(data.data)) return data.data;
  return [];
};

/** Bir vaqtning o'zida bir necha chaqirilganda faqat bitta so'rov ketishi uchun (force bo'lmaganda) */
let permissionsFetchPromise: Promise<unknown> | null = null;

export interface FetchPermissionsOptions {
  /** true bo'lsa, localStorage'dagi eski ruxsatlarni hisobga olmay yangilab oladi (role almashganda zarur) */
  force?: boolean;
}

/**
 * API dan permissions olish va localStorage ga saqlash.
 * - force: true — har doim API dan olib ustiga yozadi (login da boshqa role uchun eski ruxsatlar qolmasin).
 * - force: false/default — faqat localStorage bo'sh bo'lsa so'rov yuboradi (sahifa yangilanganda).
 */
export const fetchAndSavePermissions = async (
  options?: FetchPermissionsOptions
): Promise<{ data: PermissionItem[] }> => {
  const force = options?.force === true;
  const stored = getPermissionsFromStorage();

  if (!force && stored.data.length > 0) return stored;

  if (!force && permissionsFetchPromise) return permissionsFetchPromise as Promise<{ data: PermissionItem[] }>;

  const doFetch = async () => {
    try {
      const data = await fetchRequisitionsPermissions();
      const normalized = { data };
      try {
        localStorage.setItem(PERMISSIONS_STORAGE_KEY, JSON.stringify(normalized));
      } catch (e) {
        console.warn("Failed to save permissions to localStorage", e);
      }
      return normalized as { data: PermissionItem[] };
    } finally {
      permissionsFetchPromise = null;
    }
  };

  permissionsFetchPromise = doFetch();
  return permissionsFetchPromise as Promise<{ data: PermissionItem[] }>;
};

/**
 * Login/refresh response dan kelgan permission ro'yxatini localStorage ga yozish.
 * Permission endpoint ga alohida so'rov yuborish shart emas.
 */
export const savePermissionsToStorage = (permission: PermissionItem[]): void => {
  try {
    const normalized = { data: Array.isArray(permission) ? permission : [] };
    localStorage.setItem(PERMISSIONS_STORAGE_KEY, JSON.stringify(normalized));
  } catch (e) {
    console.warn("Failed to save permissions to localStorage", e);
  }
};

/**
 * localStorage'dagi ruxsatlarni tozalash (logout da boshqa role ruxsatlari qolmasin).
 */
export const clearPermissions = () => {
  try {
    localStorage.removeItem(PERMISSIONS_STORAGE_KEY);
  } catch {
    // ignore
  }
  permissionsFetchPromise = null;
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
