import { roles } from "@/shared/common/rolesApi";
import type { Categories } from "@/types/categories";
import { useEffect, useState } from "react";

export const useRoles = () => {
  const [rolesAll, useRolesAll] = useState<Categories[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBuildings = async () => {
      try {
        const res = await roles();
        useRolesAll(res.data);
      } catch (err: any) {
        setError(err.message || "Xatolik yuz berdi");
      } finally {
        setLoading(false);
      }
    };

    fetchBuildings();
  }, []);

  return { roles:rolesAll, loading, error };
};
