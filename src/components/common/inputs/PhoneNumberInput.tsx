import React, { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";

type PhoneNumberInputProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
};

// Format: +998 (##) ###-##-##
const formatPhoneNumber = (value: string): string => {
  const digits = value.replace(/\D/g, "");
  
  if (digits.length === 0) {
    return "+998 ";
  }
  
  let phoneDigits = digits;
  if (digits.startsWith("998")) {
    phoneDigits = digits.slice(3);
  }
  
  phoneDigits = phoneDigits.slice(0, 9);
  
  if (phoneDigits.length === 0) {
    return "+998 ";
  }
  
  let formatted = "+998 ";
  
  if (phoneDigits.length > 0) {
    formatted += "(";
    formatted += phoneDigits.slice(0, 2);
    
    if (phoneDigits.length >= 2) {
      formatted += ") ";
      
      if (phoneDigits.length > 2) {
        formatted += phoneDigits.slice(2, 5);
        
        if (phoneDigits.length >= 5) {
          formatted += "-";
          
          if (phoneDigits.length > 5) {
            formatted += phoneDigits.slice(5, 7);
            
            if (phoneDigits.length >= 7) {
              formatted += "-";
              
              if (phoneDigits.length > 7) {
                formatted += phoneDigits.slice(7, 9);
              }
            }
          }
        }
      }
    }
  }
  
  return formatted;
};

const getRawPhoneNumber = (formatted: string): string => {
  // Barcha raqam bo'lmagan belgilarni olib tashlash
  const digits = formatted.replace(/\D/g, "");
  
  if (!digits || digits.length < 9) {
    return "";
  }
  
  // Agar 998 bilan boshlansa (12 ta raqam: 998XXXXXXXXX)
  if (digits.startsWith("998") && digits.length >= 12) {
    const phoneDigits = digits.slice(3, 12); // 9 ta raqam olish
    return phoneDigits.length === 9 ? `+998${phoneDigits}` : "";
  }
  
  // Agar 998 bilan boshlansa lekin 12 ta raqam bo'lmasa
  if (digits.startsWith("998")) {
    const phoneDigits = digits.slice(3);
    return phoneDigits.length === 9 ? `+998${phoneDigits}` : "";
  }
  
  // Agar faqat 9 ta raqam bo'lsa
  if (digits.length === 9) {
    return `+998${digits}`;
  }
  
  // Boshqa holatlar uchun bo'sh qaytarish
  return "";
};

export const PhoneNumberInput: React.FC<PhoneNumberInputProps> = ({
  value,
  onChange,
  placeholder = "+998 (XX) XXX-XX-XX",
  className,
  inputProps,
}) => {
  const [displayValue, setDisplayValue] = useState<string>("+998 ");
  const [cursorPosition, setCursorPosition] = useState<number | null>(null);

  useEffect(() => {
    if (!value || value === "" || value === "+998") {
      setDisplayValue("+998 ");
    } else {
      setDisplayValue(formatPhoneNumber(value));
    }
  }, [value]);

  // Kursorni to'g'ri joyga qo'yish
  useEffect(() => {
    if (cursorPosition !== null) {
      const input = document.querySelector('input[type="text"]') as HTMLInputElement;
      if (input) {
        input.setSelectionRange(cursorPosition, cursorPosition);
        setCursorPosition(null);
      }
    }
  }, [displayValue, cursorPosition]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;
    
    if (!inputValue.startsWith("+998")) {
      setDisplayValue("+998 ");
      onChange("");
      return;
    }
    
    if (inputValue === "+998" || inputValue === "+998 ") {
      setDisplayValue("+998 ");
      onChange("");
      return;
    }
    
    const formatted = formatPhoneNumber(inputValue);
    setDisplayValue(formatted);
    
    const raw = getRawPhoneNumber(formatted);
    onChange(raw);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const cursor = input.selectionStart || 0;
    const currentValue = input.value;
    
    if (e.key === "Backspace") {
      // +998 dan oldin backspace bo'lmasligi
      if (cursor <= 5) {
        e.preventDefault();
        input.setSelectionRange(5, 5);
        return;
      }
      
      // Agar kursor maxsus belgi ustida bo'lsa (qavs, tire, bo'shliq)
      const charBeforeCursor = currentValue[cursor - 1];
      if (charBeforeCursor && /[^\d]/.test(charBeforeCursor)) {
        e.preventDefault();
        
        // Maxsus belgini va undan oldingi raqamni o'chirish
        const digitsOnly = currentValue.replace(/\D/g, "");
        let phoneDigits = digitsOnly.startsWith("998") ? digitsOnly.slice(3) : digitsOnly;
        
        // Oxirgi raqamni o'chirish
        phoneDigits = phoneDigits.slice(0, -1);
        
        const newValue = phoneDigits ? `998${phoneDigits}` : "";
        const formatted = formatPhoneNumber(newValue);
        
        setDisplayValue(formatted);
        onChange(getRawPhoneNumber(formatted));
        
        // Kursorni yangi joyga qo'yish
        setTimeout(() => {
          const newCursor = Math.min(cursor - 1, formatted.length);
          input.setSelectionRange(newCursor, newCursor);
        }, 0);
        
        return;
      }
    }
    
    if (e.key === "Delete") {
      // +998 dan oldin delete bo'lmasligi
      if (cursor < 5) {
        e.preventDefault();
        input.setSelectionRange(5, 5);
        return;
      }
      
      // Agar kursor maxsus belgi ustida bo'lsa
      const charAtCursor = currentValue[cursor];
      if (charAtCursor && /[^\d]/.test(charAtCursor)) {
        e.preventDefault();
        
        // Maxsus belgidan keyingi raqamni o'chirish
        const digitsOnly = currentValue.replace(/\D/g, "");
        let phoneDigits = digitsOnly.startsWith("998") ? digitsOnly.slice(3) : digitsOnly;
        
        // Kursordan keyingi birinchi raqamni topish va o'chirish
        const beforeCursor = currentValue.slice(0, cursor).replace(/\D/g, "");
        const digitsBeforeCursor = beforeCursor.startsWith("998") ? beforeCursor.slice(3).length : beforeCursor.length;
        
        phoneDigits = phoneDigits.slice(0, digitsBeforeCursor) + phoneDigits.slice(digitsBeforeCursor + 1);
        
        const newValue = phoneDigits ? `998${phoneDigits}` : "";
        const formatted = formatPhoneNumber(newValue);
        
        setDisplayValue(formatted);
        onChange(getRawPhoneNumber(formatted));
        
        // Kursorni bir xil joyda ushlab turish
        setTimeout(() => {
          input.setSelectionRange(cursor, cursor);
        }, 0);
        
        return;
      }
    }
    
    // Boshqa tugmalar uchun
    if (cursor < 5 && e.key.length === 1) {
      e.preventDefault();
      input.setSelectionRange(5, 5);
    }
  };

  const handleClick = (e: React.MouseEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const cursorPosition = input.selectionStart || 0;
    
    if (cursorPosition < 5) {
      setTimeout(() => {
        input.setSelectionRange(5, 5);
      }, 0);
    }
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    setTimeout(() => {
      const length = input.value.length;
      input.setSelectionRange(length, length);
    }, 0);
  };

  return (
    <Input
      type="text"
      value={displayValue}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      onClick={handleClick}
      onFocus={handleFocus}
      placeholder={placeholder}
      className={className}
      maxLength={20}
      {...inputProps}
    />
  );
};

export default PhoneNumberInput;