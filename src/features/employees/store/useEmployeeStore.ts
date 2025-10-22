import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { EmployeeState, RowData } from '../types';

// Dastlabki ma'lumotlar
export const initialData: RowData[] = Array.from({ length: 20 }).map((_, i) => ({
  id: i + 1,
  name: ["Alice", "Bob", "Charlie", "Diana"][i % 4] + ` ${i + 1}`,
  company: ["Acme", "Globex", "Umbrella", "Hooli"][i % 4],
  role: ["Engineer", "Designer", "PM", "HR"][i % 4],
  country: ["USA", "UK", "Germany", "Uzbekistan"][i % 4],
  isFavorite: i % 5 === 0,
}));

export const useEmployeeStore = create<EmployeeState & {
  setEmployees: (employees: RowData[]) => void;
  addEmployee: (employee: RowData) => void;
  updateEmployee: (id: number, updates: Partial<RowData>) => void;
  deleteEmployee: (id: number) => void;
  deleteSelectedEmployees: () => void;
  toggleFavorite: (id: number) => void;
  setModifiedRow: (id: number, isModified: boolean) => void;
  setSavingRow: (id: number, isSaving: boolean) => void;
  selectRow: (id: number) => void;
  selectAllRows: (select: boolean) => void;
  clearSelection: () => void;
}>()(
  persist(
    (set) => ({
      // State
      employees: initialData,
      modifiedRows: [],
      savingRows: [],
      selectedRows: [],
      selectAll: false,
      favoriteCount: initialData.filter(row => row.isFavorite).length,

      // Employees ni set qilish
      setEmployees: (employees) => 
        set({ employees }),

      // Yangi employee qo'shish
      addEmployee: (employee) =>
        set((state) => ({
          employees: [...state.employees, employee],
          modifiedRows: [...state.modifiedRows, employee.id],
          favoriteCount: state.favoriteCount + (employee.isFavorite ? 1 : 0),
        })),

      // Employee yangilash
      updateEmployee: (id, updates) =>
        set((state) => {
          const empIndex = state.employees.findIndex((row) => row.id === id);
          if (empIndex === -1) return state;

          const oldEmp = state.employees[empIndex];
          const newEmp = { ...oldEmp, ...updates };
          
          const updatedEmps = [...state.employees];
          updatedEmps[empIndex] = newEmp;
          
          const wasFavorite = oldEmp.isFavorite;
          const isFavorite = newEmp.isFavorite;
          let favoriteChange = 0;
          if (!wasFavorite && isFavorite) favoriteChange = 1;
          if (wasFavorite && !isFavorite) favoriteChange = -1;

          return {
            employees: updatedEmps,
            modifiedRows: state.modifiedRows.includes(id) 
              ? state.modifiedRows 
              : [...state.modifiedRows, id],
            favoriteCount: state.favoriteCount + favoriteChange,
          };
        }),

      // Bitta employee o'chirish
      deleteEmployee: (id) =>
        set((state) => {
          const empToDelete = state.employees.find(row => row.id === id);
          if (!empToDelete) return state;
          
          return {
            employees: state.employees.filter((row) => row.id !== id),
            modifiedRows: state.modifiedRows.filter(mid => mid !== id),
            savingRows: state.savingRows.filter(sid => sid !== id),
            selectedRows: state.selectedRows.filter(sid => sid !== id),
            favoriteCount: state.favoriteCount - (empToDelete.isFavorite ? 1 : 0),
            selectAll: false,
          };
        }),

      // Tanlangan employeelarni o'chirish
      deleteSelectedEmployees: () =>
        set((state) => {
          const selectedIds = state.selectedRows;
          if (selectedIds.length === 0) return state;
          
          const deletedFavorites = state.employees.filter(row => 
            selectedIds.includes(row.id) && row.isFavorite
          ).length;
          
          return {
            employees: state.employees.filter((row) => !selectedIds.includes(row.id)),
            modifiedRows: state.modifiedRows.filter(mid => !selectedIds.includes(mid)),
            savingRows: state.savingRows.filter(sid => !selectedIds.includes(sid)),
            selectedRows: [],
            selectAll: false,
            favoriteCount: state.favoriteCount - deletedFavorites,
          };
        }),

      // Sevimliga qo'shish/olib tashlash
      toggleFavorite: (id) =>
        set((state) => {
          const empIndex = state.employees.findIndex((row) => row.id === id);
          if (empIndex === -1) return state;
          
          const emp = state.employees[empIndex];
          const newIsFavorite = !emp.isFavorite;
          
          const updatedEmps = [...state.employees];
          updatedEmps[empIndex] = { ...emp, isFavorite: newIsFavorite };
          
          return {
            employees: updatedEmps,
            modifiedRows: state.modifiedRows.includes(id) 
              ? state.modifiedRows 
              : [...state.modifiedRows, id],
            favoriteCount: newIsFavorite 
              ? state.favoriteCount + 1 
              : state.favoriteCount - 1,
          };
        }),

      // O'zgartirilgan qatorni belgilash
      setModifiedRow: (id, isModified) =>
        set((state) => {
          const newModified = isModified
            ? state.modifiedRows.includes(id)
              ? state.modifiedRows
              : [...state.modifiedRows, id]
            : state.modifiedRows.filter(m => m !== id);
          
          return { modifiedRows: newModified };
        }),

      // Saqlanayotgan qatorni belgilash
      setSavingRow: (id, isSaving) =>
        set((state) => {
          const newSaving = isSaving
            ? state.savingRows.includes(id)
              ? state.savingRows
              : [...state.savingRows, id]
            : state.savingRows.filter(s => s !== id);
          
          return { savingRows: newSaving };
        }),

      // Qatorni tanlash/olib tashlash
      selectRow: (id) =>
        set((state) => {
          const isSelected = state.selectedRows.includes(id);
          const newSelected = isSelected
            ? state.selectedRows.filter(s => s !== id)
            : [...state.selectedRows, id];
          
          return {
            selectedRows: newSelected,
            selectAll: newSelected.length === state.employees.length && state.employees.length > 0,
          };
        }),

      // Barcha qatorlarni tanlash/olib tashlash
      selectAllRows: (select) =>
        set((state) => ({
          selectAll: select,
          selectedRows: select 
            ? state.employees.map(row => row.id) 
            : [],
        })),

      // Tanlovni tozalash
      clearSelection: () => 
        set({ selectedRows: [], selectAll: false }),
    }),
    { 
      name: 'employees-storage',
      version: 1,
    }
  )
);