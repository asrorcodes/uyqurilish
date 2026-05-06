/**
 * ISO string ni datetime-local input uchun format qilish
 * Backenddan kelgan vaqtni o'zgartirmasdan, boricha ko'rsatamiz
 */
export const toLocalInputValue = (iso?: string): string => {
  if (!iso || iso.length < 16) return "";
  // "YYYY-MM-DDTHH:mm" qismini qirqib olamiz
  return iso.substring(0, 16);
};

/**
 * ISO string ni lokal vaqtga o'girmasdan, matn qanday kelsa shunday formatlangan string qaytarish
 */
export const formatDateTime = (iso?: string): string => {
  if (!iso || iso.length < 16) return "-";
  
  // iso misoli: "2025-11-15T08:42:00.000Z" yoki "2025-11-15T08:42:00+05:00"
  const year = iso.substring(0, 4);
  const monthNum = parseInt(iso.substring(5, 7), 10);
  const day = iso.substring(8, 10);
  const hours = iso.substring(11, 13);
  const minutes = iso.substring(14, 16);
  
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[monthNum - 1];
  
  return `${parseInt(day, 10)} ${month} ${year} ${hours}:${minutes}`;
};

/**
 * Yangi transaction uchun joriy vaqtni offset bilan yaratish
 */
export const getDefaultTransactionDate = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  
  const offset = -now.getTimezoneOffset();
  const sign = offset >= 0 ? "+" : "-";
  const pad = (num: number) => String(num).padStart(2, "0");
  const offsetStr = `${sign}${pad(Math.floor(Math.abs(offset) / 60))}:${pad(Math.abs(offset) % 60)}`;
  
  return `${year}-${month}-${day}T${hours}:${minutes}:00${offsetStr}`;
};

