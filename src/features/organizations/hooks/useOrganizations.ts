import { useEffect, useState } from 'react';
import {
  getTariffs,
  organizationCreate,
  organizationDelete,
  organizationsGet,
  organizationsUpdate,
  type OrganizationsParams,
} from '../api/organizationsApi';
import type {
  OrganizationCreateRequest,
  OrganizationItem,
  TariffItem,
} from '../types';

export const useOrganizations = (params: OrganizationsParams) => {
  const [organizations, setOrganizations] = useState<OrganizationItem[]>([]);
  const [tariffs, setTariffs] = useState<TariffItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({
    page: 0,
    size: 10,
    total: 0,
  });

  const fetchOrganizations = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await organizationsGet(params);
      setOrganizations(res.data || []);
      setMetadata(res.metadata);
    } catch (err: any) {
      console.error('API Error:', err);
      setError(err.message || "Ma'lumot yuklashda xatolik yuz berdi");
      setOrganizations([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrganizations();
    fetchTarrifs();
  }, [params.page, params.size, params.sorts]);

  const createOrganization = async (data: OrganizationCreateRequest) => {
    try {
      await organizationCreate(data);
      await fetchOrganizations();
      return { success: true };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  };

  const updateOrganization = async (
    id: number,
    data: OrganizationCreateRequest
  ) => {
    try {
      await organizationsUpdate(id, data);
      await fetchOrganizations();
      return { success: true };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  };

  const deleteOrganization = async (id: number) => {
    try {
      await organizationDelete(id);
      await fetchOrganizations();
      return { success: true };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  };

  const fetchTarrifs = async () => {
    try {
      const res = await getTariffs();
      setTariffs(res.data || []);
      return { success: true, data: res };
    } catch (error: any) {
      setTariffs([]);
      return { success: false, message: error.message };
    }
  };

  return {
    organizations,
    loading,
    error,
    metadata,
    createOrganization,
    updateOrganization,
    deleteOrganization,
    tariffs,
    refetch: () => {
      fetchOrganizations();
      fetchTarrifs();
    },
  };
};
