import { useEffect, useState } from "react";
import {
  permissionsGet,
  permissionCreate,
  permissionUpdate,
  permissionDelete,
} from "../api/permissionsApi";
import type {
  PermissionItem,
  PermissionCreateRequest,
  PermissionUpdateRequest,
} from "../types/index";

// ======================================
// PERMISSIONS HOOK
// ======================================

export const usePermissions = () => {
  const [permissions, setPermissions] = useState<PermissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({
    page: 0,
    size: 10,
    total: 0,
  });

  const fetchPermissions = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await permissionsGet();
      setPermissions(res.data || []);
      setMetadata(res.metadata || { page: 0, size: 10, total: 0 });
    } catch (err: any) {
      console.error("API Error:", err);
      const errorMessage = err?.response?.data?.message || err.message || "Ma'lumot yuklashda xatolik yuz berdi";
      setError(errorMessage);
      setPermissions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPermissions();
  }, []);

  // ======================================
  // CRUD OPERATIONS
  // ======================================

  const createPermission = async (data: PermissionCreateRequest) => {
    try {
      await permissionCreate(data);
      await fetchPermissions();
      return { success: true };
    } catch (err: any) {
      console.error("Create Error:", err);
      const errorMessage = err?.response?.data?.message || err.message || "Qo'shishda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  const updatePermission = async (id: number, data: PermissionUpdateRequest) => {
    try {
      await permissionUpdate(id, data);
      await fetchPermissions();
      return { success: true };
    } catch (err: any) {
      console.error("Update Error:", err);
      const errorMessage = err?.response?.data?.message || err.message || "Yangilashda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  const deletePermission = async (id: number) => {
    try {
      await permissionDelete(id);
      await fetchPermissions();
      return { success: true };
    } catch (err: any) {
      console.error("Delete Error:", err);
      const errorMessage = err?.response?.data?.message || err.message || "O'chirishda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  return {
    permissions,
    loading,
    error,
    metadata,
    createPermission,
    updatePermission,
    deletePermission,
    refetch: fetchPermissions,
  };
};

