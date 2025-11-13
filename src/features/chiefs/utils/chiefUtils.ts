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

