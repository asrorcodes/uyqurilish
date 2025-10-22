import { useEmployeeStore } from '../store/useEmployeeStore';
import { saveEmployee, deleteEmployee, deleteEmployees } from '../api/employeeApi';
import type { RowData } from '../types';

export const useEmployees = () => {
  const store = useEmployeeStore();

  // Qatorni saqlash
  const saveRow = async (id: number | string) => {
    const numId = typeof id === 'string' ? parseInt(id) : id;
    const emp = store.employees.find((row) => row.id === numId);
    if (!emp) return false;

    store.setSavingRow(numId, true);
    const success = await saveEmployee(emp);
    
    if (success) {
      store.setModifiedRow(numId, false);
      console.log(`✅ Xodim ${numId} saqlandi!`);
    } else {
      console.error(`❌ Xodim ${numId} saqlanmadi!`);
    }
    
    store.setSavingRow(numId, false);
    return success;
  };

  // Qatorni o'chirish
  const deleteRow = async (id: number | string) => {
    const numId = typeof id === 'string' ? parseInt(id) : id;
    const success = await deleteEmployee(numId);
    if (success) {
      store.deleteEmployee(numId);
      console.log(`✅ Xodim ${numId} o'chirildi!`);
    }
    return success;
  };

  // Tanlangan qatorlarni o'chirish
  const deleteSelectedRows = async () => {
    const ids = store.selectedRows;
    if (ids.length === 0) return false;
    
    const success = await deleteEmployees(ids);
    if (success) {
      store.deleteSelectedEmployees();
      console.log(`✅ ${ids.length} ta xodim o'chirildi!`);
    }
    return success;
  };

  // Yangi qator qo'shish
  const addNewRow = () => {
    const maxId = Math.max(...store.employees.map(r => r.id), 0);
    const newRow: RowData = {
      id: maxId + 1,
      name: '',
      company: '',
      role: '',
      country: '',
      isFavorite: false,
    };
    store.addEmployee(newRow);
    console.log('✅ Yangi xodim qo\'shildi:', newRow);
  };

  // Katakchani yangilash
  const updateCell = (id: number | string, accessor: keyof RowData, value: string | number | boolean) => {
    const numId = typeof id === 'string' ? parseInt(id) : id;
    
    // ID ni o'zgartirishni oldini olish
    if (accessor === 'id') {
      console.warn('⚠️ ID ni o\'zgartirib bo\'lmaydi!');
      return;
    }
    
    store.updateEmployee(numId, { [accessor]: value });
  };

  // Sevimliga qo'shish/olib tashlash
  const toggleFavorite = (id: number | string) => {
    const numId = typeof id === 'string' ? parseInt(id) : id;
    store.toggleFavorite(numId);
  };

  // Qatorni tanlash
  const selectRow = (id: number | string) => {
    const numId = typeof id === 'string' ? parseInt(id) : id;
    store.selectRow(numId);
  };

  // Barcha qatorlarni tanlash
  const selectAllRows = (select: boolean) => {
    store.selectAllRows(select);
  };

  return {
    // State
    employees: store.employees,
    modifiedRows: store.modifiedRows,
    savingRows: store.savingRows,
    selectedRows: store.selectedRows,
    selectAll: store.selectAll,
    favoriteCount: store.favoriteCount,
    
    // Actions
    saveRow,
    deleteRow,
    deleteSelectedRows,
    addNewRow,
    updateCell,
    toggleFavorite,
    selectRow,
    selectAllRows,
  };
};