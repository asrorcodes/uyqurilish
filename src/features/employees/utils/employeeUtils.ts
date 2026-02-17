import type { RoleItem } from "../types/index";

/**
 * Role nomini Cyrillic formatga o'giradi
 */
export const getRoleNameCyrillic = (role: RoleItem): string => {
  // Agar role object bo'lsa, name'ni olish
  const roleName = typeof role === 'object' && role?.name 
    ? (typeof role.name === 'string' ? role.name : String(role.name))
    : (typeof role === 'string' ? role : String(role || ''));
  
  const roleKey = roleName?.toLowerCase() || String(role?.id || '').toLowerCase();
  
  const roleMap: Record<string, string> = {
    app_admin: "Админ",
    app_pto: "ПТО инжинер",
    app_accountant: "Бугалтер",
    app_foreman: "Прораб",
    app_chief: "Биргадир",
    app_supplier: "Таминотчи",
    app_warehouseman: "Омборчи",
  };

  return roleMap[roleKey] || roleName || String(role?.id || '');
};

/**
 * Role nomi (string) bo'yicha Cyrillic label.
 * Filter dropdown va boshqa joylarda ishlatiladi.
 */
export const getRoleLabelByRoleName = (roleName: string): string => {
  const roleMap: Record<string, string> = {
    app_admin: 'Админ',
    app_chief: 'Бригадир',
    app_foreman: 'Прораб',
    app_accountant: 'Бухгалтер',
    app_warehouseman: 'Омборчи',
    app_pto: 'ПТО',
    app_supplier: 'Таъминотчи',
  };
  return roleMap[roleName?.toLowerCase() ?? ''] ?? roleName ?? '';
};

/**
 * Telefon raqamini ko'rsatish formati: +998XXXXXXXXX -> +998 (XX) XXX-XX-XX
 */
export const formatPhoneDisplay = (phone: string): string => {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return phone;
  
  let digitsAfter998 = digits;
  if (digits.startsWith("998")) {
    digitsAfter998 = digits.slice(3);
  }
  
  if (digitsAfter998.length === 0) return "+998 ";
  
  let formatted = "+998 ";
  
  if (digitsAfter998.length > 0) {
    formatted += "(" + digitsAfter998.slice(0, 2);
  }
  if (digitsAfter998.length >= 2) {
    formatted += ") ";
  }
  if (digitsAfter998.length > 2) {
    formatted += digitsAfter998.slice(2, 5);
  }
  if (digitsAfter998.length >= 5) {
    formatted += "-";
  }
  if (digitsAfter998.length > 5) {
    formatted += digitsAfter998.slice(5, 7);
  }
  if (digitsAfter998.length >= 7) {
    formatted += "-";
  }
  if (digitsAfter998.length > 7) {
    formatted += digitsAfter998.slice(7, 9);
  }
  
  return formatted;
};

/**
 * Sanani formatlash: DD.MM.YYYY
 */
export const formatDate = (dateString: string): string => {
  if (!dateString) return "-";
  const date = new Date(dateString);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
};

