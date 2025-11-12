/**
 * ISO string ni datetime-local input uchun format qilish
 */
export const toLocalInputValue = (iso?: string): string => {
  if (!iso) return "";
  const d = new Date(iso);
  const tzOffset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - tzOffset * 60_000);
  return local.toISOString().slice(0, 16);
};

/**
 * ISO string ni lokal vaqtga o'girib, formatlangan string qaytarish
 */
export const formatDateTime = (iso?: string): string => {
  if (!iso) return "-";
  
  const utcDate = new Date(iso);
  const tzOffsetMin = utcDate.getTimezoneOffset();
  const localDate = new Date(utcDate.getTime() - tzOffsetMin * 60_000);
  
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const year = localDate.getFullYear();
  const month = months[localDate.getMonth()];
  const day = localDate.getDate();
  const hours = String(localDate.getHours()).padStart(2, '0');
  const minutes = String(localDate.getMinutes()).padStart(2, '0');
  
  return `${day} ${month} ${year} ${hours}:${minutes}`;
};

/**
 * Yangi transaction uchun default date yaratish
 */
export const getDefaultTransactionDate = (): string => {
  const now = new Date();
  now.setSeconds(0, 0);
  const localForInput = new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
  return new Date(localForInput).toISOString();
};

