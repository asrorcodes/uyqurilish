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

// Guruhlash: 10000 -> "10,000"
const groupInt = (s: string) => s.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

const formatDisplay = (
  raw: string,
  allowDecimals: boolean,
  maxDigits?: number,
) => {
  // Minus belgisini tekshirish
  const isNegative = raw.trim().startsWith("-");
  // Faqat raqamlar va nuqtani qoldirish (vergul va bo'sh joy = minglik ajratuvchi, olib tashlanadi)
  const cleaned = raw.replace(/[^0-9.]/g, "");

  if (!allowDecimals) {
    let digitsOnly = cleaned.replace(/\D/g, "");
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

  // allowDecimals=true: nuqta kasr ajratuvchi, vergul minglik ajratuvchi emas (olib tashlanadi)
  // Agar nuqta bilan tugasa, saqlab qolish
  const endsWithDot = cleaned.endsWith(".");

  // Birinchi nuqtagacha integer, qolgan qism decimal
  const dotIndex = cleaned.indexOf(".");
  let integerPart: string;
  let decimalPart: string;
  if (dotIndex === -1) {
    integerPart = cleaned.replace(/\D/g, "");
    decimalPart = "";
  } else {
    integerPart = cleaned.slice(0, dotIndex).replace(/\D/g, "");
    decimalPart = cleaned.slice(dotIndex + 1).replace(/\D/g, "");
  }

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
    return isNegative
      ? `-${base}.${limitedDecimal}`
      : `${base}.${limitedDecimal}`;
  }

  if (!formattedInt) {
    return isNegative ? "-" : "";
  }

  return isNegative ? `-${formattedInt}` : formattedInt;
};

const parseNumber = (raw: string) => {
  if (!raw) return 0;
  // Vergullar minglik ajratuvchi sifatida ishlatiladi, ularni olib tashlaymiz
  // Nuqta esa kasr ajratuvchi sifatida qoladi
  const norm = raw.replace(/\s+/g, "").replace(/,/g, "");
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
      // When allowDecimals=false, round to integer first to avoid decimal digits in String()
      const formattedNum = allowDecimals
        ? Number(num.toFixed(2))
        : Math.round(num);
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
        const nextDisplay = formatDisplay(
          e.target.value,
          allowDecimals,
          maxDigits,
        );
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
          const displayNum = allowDecimals
            ? Number(num.toFixed(2))
            : Math.round(num);
          setDisplay(
            formatDisplay(String(displayNum), allowDecimals, maxDigits),
          );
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
