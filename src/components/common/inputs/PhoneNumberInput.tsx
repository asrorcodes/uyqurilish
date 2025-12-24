import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';

type PhoneNumberInputProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
};

// Format: +998 (##) ###-##-##
const formatPhoneNumber = (value: string): string => {
  const digits = value.replace(/\D/g, '');

  if (digits.length === 0) {
    return '+998 ';
  }

  let phoneDigits = digits;
  if (digits.startsWith('998')) {
    phoneDigits = digits.slice(3);
  }

  phoneDigits = phoneDigits.slice(0, 9);

  if (phoneDigits.length === 0) {
    return '+998 ';
  }

  let formatted = '+998 ';

  if (phoneDigits.length > 0) {
    formatted += '(';
    formatted += phoneDigits.slice(0, 2);

    if (phoneDigits.length >= 2) {
      formatted += ') ';

      if (phoneDigits.length > 2) {
        formatted += phoneDigits.slice(2, 5);

        if (phoneDigits.length >= 5) {
          formatted += '-';

          if (phoneDigits.length > 5) {
            formatted += phoneDigits.slice(5, 7);

            if (phoneDigits.length >= 7) {
              formatted += '-';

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
  const digits = formatted.replace(/\D/g, '');

  if (!digits || digits.length < 4) {
    return '';
  }

  if (digits.startsWith('998')) {
    const phoneDigits = digits.slice(3);
    if (phoneDigits.length >= 1) {
      return `+998${phoneDigits}`;
    }
  }

  if (digits.length >= 1) {
    return `+998${digits}`;
  }

  return '';
};

export const PhoneNumberInput: React.FC<PhoneNumberInputProps> = ({
  value,
  onChange,
  placeholder = '+998 (XX) XXX-XX-XX',
  className,
  inputProps,
}) => {
  const [displayValue, setDisplayValue] = useState<string>('+998 ');
  const [cursorPosition, setCursorPosition] = useState<number | null>(null);

  useEffect(() => {
    if (!value || value === '' || value === '+998') {
      setDisplayValue('+998 ');
    } else {
      setDisplayValue(formatPhoneNumber(value));
    }
  }, [value]);

  useEffect(() => {
    if (cursorPosition !== null) {
      const input = document.querySelector(
        'input[type="text"]'
      ) as HTMLInputElement;
      if (input) {
        input.setSelectionRange(cursorPosition, cursorPosition);
        setCursorPosition(null);
      }
    }
  }, [displayValue, cursorPosition]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;

    if (!inputValue.startsWith('+998')) {
      setDisplayValue('+998 ');
      onChange('');
      return;
    }

    if (inputValue === '+998' || inputValue === '+998 ') {
      setDisplayValue('+998 ');
      onChange('');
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
    const selectionEnd = input.selectionEnd || 0;
    const currentValue = input.value;
    const hasSelection = cursor !== selectionEnd;

    if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();

      // Agar matn tanlangan bo'lsa
      if (hasSelection) {
        const start = Math.max(5, cursor);
        const end = selectionEnd;

        const beforeSelection = currentValue.slice(0, start);
        const selectedPart = currentValue.slice(start, end);

        const digitsOnly = currentValue.replace(/\D/g, '');
        let phoneDigits = digitsOnly.startsWith('998')
          ? digitsOnly.slice(3)
          : digitsOnly;

        const digitsBeforeSelection = beforeSelection.replace(/\D/g, '');
        const phoneDigitsBeforeSelection = digitsBeforeSelection.startsWith(
          '998'
        )
          ? digitsBeforeSelection.slice(3).length
          : digitsBeforeSelection.length;

        const selectedDigitsCount = selectedPart.replace(/\D/g, '').length;

        phoneDigits =
          phoneDigits.slice(0, phoneDigitsBeforeSelection) +
          phoneDigits.slice(phoneDigitsBeforeSelection + selectedDigitsCount);

        const newValue = phoneDigits ? `998${phoneDigits}` : '';
        const formatted = formatPhoneNumber(newValue);

        setDisplayValue(formatted);
        onChange(getRawPhoneNumber(formatted));

        setTimeout(() => {
          if (formatted === '+998' || formatted === '+998 ') {
            input.setSelectionRange(5, 5);
            return;
          }

          const targetDigitCount = phoneDigitsBeforeSelection + 3;
          let newCursor = 5;
          let digitCount = 3;

          for (let i = 5; i < formatted.length; i++) {
            if (digitCount === targetDigitCount) {
              newCursor = i;
              break;
            }
            if (/\d/.test(formatted[i])) {
              digitCount++;
            }
          }

          if (newCursor === 5 && digitCount < targetDigitCount) {
            newCursor = formatted.length;
          }

          input.setSelectionRange(newCursor, newCursor);
        }, 0);

        return;
      }

      // Oddiy backspace (tanlash bo'lmaganda)
      if (e.key === 'Backspace') {
        if (cursor <= 5) {
          input.setSelectionRange(5, 5);
          return;
        }

        const beforeCursor = currentValue.slice(0, cursor);
        const digitsBeforeCursor = beforeCursor.replace(/\D/g, '');

        const digitIndexToDelete = digitsBeforeCursor.startsWith('998')
          ? digitsBeforeCursor.slice(3).length - 1
          : digitsBeforeCursor.length - 1;

        if (digitIndexToDelete < 0) {
          input.setSelectionRange(5, 5);
          return;
        }

        const digitsOnly = currentValue.replace(/\D/g, '');
        let phoneDigits = digitsOnly.startsWith('998')
          ? digitsOnly.slice(3)
          : digitsOnly;

        phoneDigits =
          phoneDigits.slice(0, digitIndexToDelete) +
          phoneDigits.slice(digitIndexToDelete + 1);

        const newValue = phoneDigits ? `998${phoneDigits}` : '';
        const formatted = formatPhoneNumber(newValue);

        setDisplayValue(formatted);
        onChange(getRawPhoneNumber(formatted));

        setTimeout(() => {
          if (formatted === '+998' || formatted === '+998 ') {
            input.setSelectionRange(5, 5);
            return;
          }

          const targetDigitCount = digitIndexToDelete + 3;
          let newCursor = 0;
          let digitCount = 0;

          for (let i = 0; i < formatted.length; i++) {
            if (/\d/.test(formatted[i])) {
              digitCount++;
            }
            if (digitCount === targetDigitCount) {
              newCursor = i + 1;
              break;
            }
          }

          if (newCursor === 0) newCursor = formatted.length;

          input.setSelectionRange(newCursor, newCursor);
        }, 0);

        return;
      }

      // Oddiy delete (tanlash bo'lmaganda)
      if (e.key === 'Delete') {
        if (cursor < 5) {
          input.setSelectionRange(5, 5);
          return;
        }

        const afterCursor = currentValue.slice(cursor);
        if (!/\d/.test(afterCursor)) {
          return;
        }

        const beforeCursor = currentValue.slice(0, cursor).replace(/\D/g, '');
        const digitsBeforeCursor = beforeCursor.startsWith('998')
          ? beforeCursor.slice(3).length
          : beforeCursor.length;

        const digitsOnly = currentValue.replace(/\D/g, '');
        let phoneDigits = digitsOnly.startsWith('998')
          ? digitsOnly.slice(3)
          : digitsOnly;

        phoneDigits =
          phoneDigits.slice(0, digitsBeforeCursor) +
          phoneDigits.slice(digitsBeforeCursor + 1);

        const newValue = phoneDigits ? `998${phoneDigits}` : '';
        const formatted = formatPhoneNumber(newValue);

        setDisplayValue(formatted);
        onChange(getRawPhoneNumber(formatted));

        setTimeout(() => {
          if (formatted === '+998' || formatted === '+998 ') {
            input.setSelectionRange(5, 5);
            return;
          }

          const targetDigitCount = digitsBeforeCursor + 3;
          let newCursor = 5;
          let digitCount = 3;

          for (let i = 5; i < formatted.length; i++) {
            if (digitCount === targetDigitCount) {
              newCursor = i;
              break;
            }
            if (/\d/.test(formatted[i])) {
              digitCount++;
            }
          }

          if (newCursor === 5 && digitCount < targetDigitCount) {
            newCursor = formatted.length;
          }

          input.setSelectionRange(newCursor, newCursor);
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

{
  /*
import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';

type PhoneNumberInputProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
};

// Format: +998 (##) ###-##-##
const formatPhoneNumber = (value: string): string => {
  const digits = value.replace(/\D/g, '');

  if (digits.length === 0) {
    return '+998 ';
  }

  let phoneDigits = digits;
  if (digits.startsWith('998')) {
    phoneDigits = digits.slice(3);
  }

  phoneDigits = phoneDigits.slice(0, 9);

  if (phoneDigits.length === 0) {
    return '+998 ';
  }

  let formatted = '+998 ';

  if (phoneDigits.length > 0) {
    formatted += '(';
    formatted += phoneDigits.slice(0, 2);

    if (phoneDigits.length >= 2) {
      formatted += ') ';

      if (phoneDigits.length > 2) {
        formatted += phoneDigits.slice(2, 5);

        if (phoneDigits.length >= 5) {
          formatted += '-';

          if (phoneDigits.length > 5) {
            formatted += phoneDigits.slice(5, 7);

            if (phoneDigits.length >= 7) {
              formatted += '-';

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
  const digits = formatted.replace(/\D/g, '');

  if (!digits || digits.length < 4) {
    // ← Kamida 998X bo'lsin
    return '';
  }

  // Agar 998 bilan boshlansa
  if (digits.startsWith('998')) {
    const phoneDigits = digits.slice(3);
    // To'liq 9 ta raqam bo'lsa yoki kamida 1 ta raqam bo'lsa ham qaytarish
    if (phoneDigits.length >= 1) {
      // ← Kamida 1 ta raqam bo'lsa ham qaytarish
      return `+998${phoneDigits}`;
    }
  }

  // Agar faqat raqamlar bo'lsa (998 siz)
  if (digits.length >= 1) {
    return `+998${digits}`;
  }

  return '';
};
export const PhoneNumberInput: React.FC<PhoneNumberInputProps> = ({
  value,
  onChange,
  placeholder = '+998 (XX) XXX-XX-XX',
  className,
  inputProps,
}) => {
  const [displayValue, setDisplayValue] = useState<string>('+998 ');
  const [cursorPosition, setCursorPosition] = useState<number | null>(null);

  useEffect(() => {
    if (!value || value === '' || value === '+998') {
      setDisplayValue('+998 ');
    } else {
      setDisplayValue(formatPhoneNumber(value));
    }
  }, [value]);

  // Kursorni to'g'ri joyga qo'yish
  useEffect(() => {
    if (cursorPosition !== null) {
      const input = document.querySelector(
        'input[type="text"]'
      ) as HTMLInputElement;
      if (input) {
        input.setSelectionRange(cursorPosition, cursorPosition);
        setCursorPosition(null);
      }
    }
  }, [displayValue, cursorPosition]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;

    if (!inputValue.startsWith('+998')) {
      setDisplayValue('+998 ');
      onChange('');
      return;
    }

    if (inputValue === '+998' || inputValue === '+998 ') {
      setDisplayValue('+998 ');
      onChange('');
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

    if (e.key === 'Backspace') {
      e.preventDefault();

      if (cursor <= 5) {
        input.setSelectionRange(5, 5);
        return;
      }

      const beforeCursor = currentValue.slice(0, cursor);
      const digitsBeforeCursor = beforeCursor.replace(/\D/g, '');

      const digitIndexToDelete = digitsBeforeCursor.startsWith('998')
        ? digitsBeforeCursor.slice(3).length - 1
        : digitsBeforeCursor.length - 1;

      if (digitIndexToDelete < 0) {
        input.setSelectionRange(5, 5);
        return;
      }

      const digitsOnly = currentValue.replace(/\D/g, '');
      let phoneDigits = digitsOnly.startsWith('998')
        ? digitsOnly.slice(3)
        : digitsOnly;

      phoneDigits =
        phoneDigits.slice(0, digitIndexToDelete) +
        phoneDigits.slice(digitIndexToDelete + 1);

      const newValue = phoneDigits ? `998${phoneDigits}` : '';
      const formatted = formatPhoneNumber(newValue);

      setDisplayValue(formatted);
      onChange(getRawPhoneNumber(formatted));

      setTimeout(() => {
        if (formatted === '+998' || formatted === '+998 ') {
          input.setSelectionRange(5, 5);
          return;
        }

        const targetDigitCount = digitIndexToDelete + 3;
        let newCursor = 0;
        let digitCount = 0;

        for (let i = 0; i < formatted.length; i++) {
          if (/\d/.test(formatted[i])) {
            digitCount++;
          }
          if (digitCount === targetDigitCount) {
            newCursor = i + 1;
            break;
          }
        }

        if (newCursor === 0) newCursor = formatted.length;

        input.setSelectionRange(newCursor, newCursor);
      }, 0);

      return;
    }

    if (e.key === 'Delete') {
      e.preventDefault();

      if (cursor < 5) {
        input.setSelectionRange(5, 5);
        return;
      }

      const afterCursor = currentValue.slice(cursor);
      if (!/\d/.test(afterCursor)) {
        return;
      }

      const beforeCursor = currentValue.slice(0, cursor).replace(/\D/g, '');
      const digitsBeforeCursor = beforeCursor.startsWith('998')
        ? beforeCursor.slice(3).length
        : beforeCursor.length;

      const digitsOnly = currentValue.replace(/\D/g, '');
      let phoneDigits = digitsOnly.startsWith('998')
        ? digitsOnly.slice(3)
        : digitsOnly;

      phoneDigits =
        phoneDigits.slice(0, digitsBeforeCursor) +
        phoneDigits.slice(digitsBeforeCursor + 1);

      const newValue = phoneDigits ? `998${phoneDigits}` : '';
      const formatted = formatPhoneNumber(newValue);

      setDisplayValue(formatted);
      onChange(getRawPhoneNumber(formatted));

      setTimeout(() => {
        if (formatted === '+998' || formatted === '+998 ') {
          input.setSelectionRange(5, 5);
          return;
        }

        // Delete da: kursor digitsBeforeCursor pozitsiyasida qolishi kerak
        const targetDigitCount = digitsBeforeCursor + 3; // 998 + telefon raqamlari
        let newCursor = 5; // +998 dan boshlaymiz
        let digitCount = 3; // 998 ni hisobladik

        for (let i = 5; i < formatted.length; i++) {
          if (digitCount === targetDigitCount) {
            newCursor = i;
            break;
          }
          if (/\d/.test(formatted[i])) {
            digitCount++;
          }
        }

        // Agar oxiriga yetgan bo'lsak
        if (newCursor === 5 && digitCount < targetDigitCount) {
          newCursor = formatted.length;
        }

        input.setSelectionRange(newCursor, newCursor);
      }, 0);

      return;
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
    
    */
}
