import { useEffect, useState } from "react";
import {
  transactionsGet,
  transactionCreate,
  transactionUpdate,
  transactionDelete,
  tagsGet,
  type TransactionsParams,
} from "../api/financeApi";
import type { 
  TransactionItem, 
  TransactionMetadata,
  TransactionCreateRequest,
  TransactionUpdateRequest,
  TagItem 
} from "../types/index";

// ======================================
// TRANSACTIONS HOOK
// ======================================

export const useTransactions = (params: TransactionsParams) => {
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<TransactionMetadata>({
    page: 0,
    size: 20,
    total: 0,
    other: [],
  });

  const fetchTransactions = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await transactionsGet(params);
      setTransactions(res.data || []);
      setMetadata(res.metadata);
    } catch (err: any) {
      console.error("API Error:", err);
      const errorMessage = err?.response?.data?.message || err.message || "Ma'lumot yuklashda xatolik yuz berdi";
      setError(errorMessage);
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params.page,
    params.size,
    params.search,
    params.type,
    params.moneyTypeId,
    params.buildingId,
    params.userId,
    params.status,
    params.from,
    params.to,
    params.sorts,
  ]);

  // ======================================
  // CRUD OPERATIONS
  // ======================================

  const createTransaction = async (data: TransactionCreateRequest) => {
    try {
      await transactionCreate(data);
      await fetchTransactions();
      return { success: true };
    } catch (err: any) {
      console.error("Create Error:", err);
      const errorMessage = err?.response?.data?.message || err.message || "Transaction qo'shishda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  const updateTransaction = async (id: number, data: TransactionUpdateRequest) => {
    try {
      await transactionUpdate(id, data);
      await fetchTransactions();
      return { success: true };
    } catch (err: any) {
      console.error("Update Error:", err);
      const errorMessage = err?.response?.data?.message || err.message || "Transaction yangilashda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  const deleteTransaction = async (id: number) => {
    try {
      await transactionDelete(id);
      await fetchTransactions();
      return { success: true };
    } catch (err: any) {
      console.error("Delete Error:", err);
      const errorMessage = err?.response?.data?.message || err.message || "Transaction o'chirishda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  return {
    transactions,
    loading,
    error,
    metadata,
    // CRUD
    createTransaction,
    updateTransaction,
    deleteTransaction,
    refetch: fetchTransactions,
  };
};

// ======================================
// TAGS HOOK
// ======================================

export const useTags = () => {
  const [tags, setTags] = useState<TagItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTags = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await tagsGet();
      setTags(res.data || []);
    } catch (err: any) {
      console.error("Tags API Error:", err);
      const errorMessage = err?.response?.data?.message || err.message || "Taglar yuklashda xatolik";
      setError(errorMessage);
      setTags([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTags();
  }, []);

  return { tags, loading, error, refetch: fetchTags };
};

