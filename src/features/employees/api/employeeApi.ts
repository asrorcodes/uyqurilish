import type { RowData } from '../types';

// Bitta xodimni saqlash
export const saveEmployee = async (employee: RowData): Promise<boolean> => {
  try {
    // TODO: Keyinchalik real API endpoint qo'shiladi
    // const response = await fetch('/api/employees', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(employee),
    // });
    // return response.ok;

    // Hozircha mock
    console.log('✅ Xodim saqlandi:', employee);
    await new Promise(resolve => setTimeout(resolve, 500));
    return true;
  } catch (error) {
    console.error('❌ Saqlashda xatolik:', error);
    return false;
  }
};

// Bitta xodimni o'chirish
export const deleteEmployee = async (id: number): Promise<boolean> => {
  try {
    // TODO: Keyinchalik real API endpoint qo'shiladi
    // const response = await fetch(`/api/employees/${id}`, {
    //   method: 'DELETE',
    // });
    // return response.ok;

    // Hozircha mock
    console.log('✅ Xodim o\'chirildi, ID:', id);
    await new Promise(resolve => setTimeout(resolve, 300));
    return true;
  } catch (error) {
    console.error('❌ O\'chirishda xatolik:', error);
    return false;
  }
};

// Bir nechta xodimni o'chirish
export const deleteEmployees = async (ids: number[]): Promise<boolean> => {
  try {
    // TODO: Keyinchalik real API endpoint qo'shiladi
    // const response = await fetch('/api/employees/bulk-delete', {
    //   method: 'DELETE',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ ids }),
    // });
    // return response.ok;

    // Hozircha mock
    console.log('✅ Xodimlar o\'chirildi, IDs:', ids);
    await new Promise(resolve => setTimeout(resolve, 500));
    return true;
  } catch (error) {
    console.error('❌ O\'chirishda xatolik:', error);
    return false;
  }
};