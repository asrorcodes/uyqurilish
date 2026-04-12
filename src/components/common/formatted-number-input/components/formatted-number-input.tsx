import React, { useRef } from "react";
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
  /** Kasr raqamlar soni (default: 4) */
  fractionDigits?: number;
  allowNegative?: boolean;
  onKeyDown?: (e: React.KeyboardEvent) => void;
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
};

// Guruhlash: 10000 -> "10,000"
const groupInt = (s: string) => s.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

const formatDisplay = (
  raw: string,
  allowDecimals: boolean,
  maxDigits: number | undefined,
  fractionDigits: number,
  allowNegative: boolean = true,
): string => {
  const isNegative = allowNegative && raw.trim().startsWith("-");
  // Vergul va bo'shliqlarni olib tashlash (minglik ajratuvchilar), nuqtani saqlash
  const cleaned = raw.replace(/[^0-9.]/g, "");

  if (!allowDecimals) {
    let digitsOnly = cleaned.replace(/\D/g, "");
    if (maxDigits && digitsOnly.length > maxDigits) {
      digitsOnly = digitsOnly.slice(0, maxDigits);
    }
    const formatted = groupInt(digitsOnly);
    if (!formatted) return isNegative ? "-" : "";
    return isNegative ? `-${formatted}` : formatted;
  }

  const endsWithDot = cleaned.endsWith(".");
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
    const limitedDecimal = decimalPart.slice(0, fractionDigits);
    return isNegative
      ? `-${base}.${limitedDecimal}`
      : `${base}.${limitedDecimal}`;
  }

  if (!formattedInt) return isNegative ? "-" : "";

  return isNegative ? `-${formattedInt}` : formattedInt;
};

const parseNumber = (raw: string): number => {
  if (!raw || raw === "-") return 0;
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
  fractionDigits = 4,
  allowNegative = true,
  onKeyDown,
  inputProps,
}) => {
  const [display, setDisplay] = React.useState<string>("");
  const inputRef = useRef<HTMLInputElement>(null);
  // Foydalanuvchi o'zi yozayotganda useEffect display'ni override qilmasin
  const isInternalChange = useRef(false);

  React.useEffect(() => {
    // Agar o'zgarish foydalanuvchidan kelgan bo'lsa, skip qilamiz
    if (isInternalChange.current) {
      isInternalChange.current = false;
      return;
    }
    const num = Number(value || 0);
    if (emptyWhenZero && (!num || num === 0)) {
      setDisplay("");
    } else {
      const formattedNum = allowDecimals
        ? Number(num.toFixed(fractionDigits))
        : Math.round(num);
      setDisplay(
        formatDisplay(
          String(formattedNum),
          allowDecimals,
          maxDigits,
          fractionDigits,
          allowNegative,
        ),
      );
    }
  }, [
    value,
    allowDecimals,
    emptyWhenZero,
    maxDigits,
    fractionDigits,
    allowNegative,
  ]);

  return (
    <Input
      ref={inputRef}
      type="text"
      inputMode={allowDecimals ? "decimal" : "numeric"}
      value={display}
      onChange={(e) => {
        if (disabled) return;

        // cursor pozitsiyasi e.target.value da (yangi kiritilgan string)
        const cursorInInput = e.target.selectionStart ?? e.target.value.length;
        const inputValue = e.target.value;

        const nextDisplay = formatDisplay(
          inputValue,
          allowDecimals,
          maxDigits,
          fractionDigits,
          allowNegative,
        );
        setDisplay(nextDisplay);

        const parsed = parseNumber(nextDisplay);
        const formatted = allowDecimals
          ? Number(parsed.toFixed(fractionDigits))
          : parsed;

        // useEffect'ga value o'zgarishidan display'ni override qilmasligini bildirish
        isInternalChange.current = true;
        onChange(formatted);

        // inputValue ichida cursor oldidagi "muhim" belgilar (vergulsiz)
        const sigBeforeCursor = inputValue
          .slice(0, cursorInInput)
          .replace(/,/g, "");
        const sigCount = sigBeforeCursor.length;

        // nextDisplay ichida o'sha sigCount-chi belgidan keyingi pozitsiyani topamiz
        setTimeout(() => {
          // Kursor boshqacha holat: kursor eng boshida edi
          if (sigCount === 0) {
            inputRef.current?.setSelectionRange(0, 0);
            return;
          }
          let count = 0;
          let newCursor = nextDisplay.length;
          for (let i = 0; i < nextDisplay.length; i++) {
            if (nextDisplay[i] !== ",") {
              count++;
            }
            if (count === sigCount) {
              newCursor = i + 1;
              break;
            }
          }
          inputRef.current?.setSelectionRange(newCursor, newCursor);
        }, 0);
      }}
      onBlur={() => {
        if (allowDecimals && display.endsWith(".")) {
          // Trailing dot'ni olib tashlash
          const trimmed = display.slice(0, -1);
          setDisplay(trimmed || "");
          return;
        }
        const num = Number(value || 0);
        if (emptyWhenZero && (!num || num === 0)) {
          setDisplay("");
        } else {
          const displayNum = allowDecimals
            ? Number(num.toFixed(fractionDigits))
            : Math.round(num);
          setDisplay(
            formatDisplay(
              String(displayNum),
              allowDecimals,
              maxDigits,
              fractionDigits,
              allowNegative,
            ),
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
