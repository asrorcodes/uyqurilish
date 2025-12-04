import type { RoleItem } from "@/features/employees/types";
import { roles } from "@/shared/common/rolesApi";
import { useEffect, useState } from "react";

export const useRoles = () => {
  const [rolesAll, setRolesAll] = useState<RoleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRoles = async () => {
      try {
        const res = await roles();
        setRolesAll(res.data);
      } catch (err: any) {
        setError(err.message || "Xatolik yuz berdi");
      } finally {
        setLoading(false);
      }
    };

    fetchRoles();
  }, []);

  return { roles: rolesAll, loading, error };
};
