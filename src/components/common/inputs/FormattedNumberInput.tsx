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
  onKeyDown?: (e: React.KeyboardEvent) => void;
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
};

const groupInt = (s: string) => s.replace(/\B(?=(\d{3})+(?!\d))/g, " ");

const formatDisplay = (raw: string, allowDecimals: boolean) => {
  // Faqat raqamlar, minus, nuqta, vergul va bo'shliqlarni qoldirish
  const cleaned = raw.replace(/[^0-9.,\s-]/g, "").replace(/\s+/g, "");
  const norm = cleaned.replace(/,/g, ".");
  const isNegative = norm.trim().startsWith("-");
  const unsigned = norm.replace(/-/g, "");
  
  if (!allowDecimals) {
    const digitsOnly = unsigned.replace(/\D/g, "");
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
  const integerPart = parts[0].replace(/\D/g, "");
  const decimalPart = parts.slice(1).join("").replace(/\D/g, "");
  
  const formattedInt = integerPart ? groupInt(integerPart) : "";
  
  if (endsWithDot && !decimalPart) {
    const base = formattedInt || "0";
    return isNegative ? `-${base}.` : `${base}.`;
  }
  
  if (decimalPart) {
    const base = formattedInt || "0";
    return isNegative ? `-${base}.${decimalPart}` : `${base}.${decimalPart}`;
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
  onKeyDown,
  inputProps,
}) => {
  const [display, setDisplay] = React.useState<string>("");

  React.useEffect(() => {
    const num = Number(value || 0);
    if (emptyWhenZero && (!num || num === 0)) {
      setDisplay("");
    } else {
      setDisplay(formatDisplay(String(num), allowDecimals));
    }
  }, [value, allowDecimals, emptyWhenZero]);

  return (
    <Input
      type="text"
      inputMode={allowDecimals ? "decimal" : "numeric"}
      value={display}
      onChange={(e) => {
        if (disabled) return;
        const nextDisplay = formatDisplay(e.target.value, allowDecimals);
        setDisplay(nextDisplay);
        onChange(parseNumber(nextDisplay));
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
          setDisplay(formatDisplay(String(num), allowDecimals));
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