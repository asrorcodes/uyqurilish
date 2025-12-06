import React from "react";
import { Input } from "@/components/ui/input";

type FormattedNumberInputProps = {
  value: number | null | undefined;
  onChange: (value: number) => void;
  placeholder?: string;
  className?: string;
  allowDecimals?: boolean;
  emptyWhenZero?: boolean;
  disabled?: boolean;
  maxDigits?: number; // Maximum number of digits (integer part)
  onKeyDown?: (e: React.KeyboardEvent) => void;
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
};

const groupInt = (s: string) => s.replace(/\B(?=(\d{3})+(?!\d))/g, " ");

const formatDisplay = (raw: string, allowDecimals: boolean, maxDigits?: number) => {
  // Faqat raqamlar, minus, nuqta, vergul va bo'shliqlarni qoldirish
  const cleaned = raw.replace(/[^0-9.,\s-]/g, "").replace(/\s+/g, "");
  const norm = cleaned.replace(/,/g, ".");
  const isNegative = norm.trim().startsWith("-");
  const unsigned = norm.replace(/-/g, "");
  
  if (!allowDecimals) {
    let digitsOnly = unsigned.replace(/\D/g, "");
    // MaxDigits cheklovini qo'llash
    if (maxDigits && digitsOnly.length > maxDigits) {
      digitsOnly = digitsOnly.slice(0, maxDigits);
    }
    const formatted = groupInt(digitsOnly);
    if (!formatted) {
      return isNegative ? "-" : "";
    }
    return isNegative ? `-${formatted}` : formatted;
  }
  
  // Agar nuqta bilan tugasa, uni saqlab qolish
  const endsWithDot = unsigned.endsWith(".");
  
  // Birinchi nuqtagacha bo'lgan qismni ajratish
  const parts = unsigned.split(".");
  let integerPart = parts[0].replace(/\D/g, "");
  const decimalPart = parts.slice(1).join("").replace(/\D/g, "");
  
  // MaxDigits cheklovini faqat integer qismiga qo'llash
  if (maxDigits && integerPart.length > maxDigits) {
    integerPart = integerPart.slice(0, maxDigits);
  }
  
  const formattedInt = integerPart ? groupInt(integerPart) : "";
  
  if (endsWithDot && !decimalPart) {
    const base = formattedInt || "0";
    return isNegative ? `-${base}.` : `${base}.`;
  }
  
  if (decimalPart) {
    const base = formattedInt || "0";
    // Limit decimal part to 2 digits
    const limitedDecimal = decimalPart.slice(0, 2);
    return isNegative ? `-${base}.${limitedDecimal}` : `${base}.${limitedDecimal}`;
  }
  
  if (!formattedInt) {
    return isNegative ? "-" : "";
  }

  return isNegative ? `-${formattedInt}` : formattedInt;
};

const parseNumber = (raw: string) => {
  if (!raw) return 0;
  const norm = raw.replace(/\s+/g, "").replace(/,/g, ".");
  const n = parseFloat(norm);
  return isNaN(n) ? 0 : n;
};

export const FormattedNumberInput: React.FC<FormattedNumberInputProps> = ({
  value,
  onChange,
  placeholder,
  className,
  allowDecimals = true,
  emptyWhenZero = true,
  disabled = false,
  maxDigits,
  onKeyDown,
  inputProps,
}) => {
  const [display, setDisplay] = React.useState<string>("");

  React.useEffect(() => {
    const num = Number(value || 0);
    if (emptyWhenZero && (!num || num === 0)) {
      setDisplay("");
    } else {
      // Format number to 2 decimal places if allowDecimals is true
      const formattedNum = allowDecimals ? Number(num.toFixed(2)) : num;
      setDisplay(formatDisplay(String(formattedNum), allowDecimals, maxDigits));
    }
  }, [value, allowDecimals, emptyWhenZero, maxDigits]);

  return (
    <Input
      type="text"
      inputMode={allowDecimals ? "decimal" : "numeric"}
      value={display}
      onChange={(e) => {
        if (disabled) return;
        const nextDisplay = formatDisplay(e.target.value, allowDecimals, maxDigits);
        setDisplay(nextDisplay);
        const parsed = parseNumber(nextDisplay);
        // Format to 2 decimal places if allowDecimals is true
        const formatted = allowDecimals ? Number(parsed.toFixed(2)) : parsed;
        onChange(formatted);
      }}
      onBlur={() => {
        // Agar nuqta bilan tugasa, uni saqlab qolish
        if (allowDecimals && display.endsWith(".")) {
          return;
        }
        const num = Number(value || 0);
        if (emptyWhenZero && (!num || num === 0)) {
          setDisplay("");
        } else {
          setDisplay(formatDisplay(String(num), allowDecimals, maxDigits));
        }
      }}
      onKeyDown={onKeyDown}
      placeholder={placeholder}
      className={className}
      disabled={disabled}
      {...inputProps}
    />
  );
};

export default FormattedNumberInput;