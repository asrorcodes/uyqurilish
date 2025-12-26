import { useState, useEffect, useRef } from 'react';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Input } from '@/components/ui/input';

interface EditableComboboxProps {
  value: string;
  options: { label: string; value: string }[];
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  allowCustomValue?: boolean;
  disabled?: boolean;
  searchEnabled?: boolean;
}

export function EditableCombobox({
  value,
  options,
  onChange,
  placeholder = 'Tanlang...',
  searchPlaceholder = 'Qidirish...',
  emptyMessage = 'Natija topilmadi',
  allowCustomValue = true,
  disabled = false,
  searchEnabled = true,
}: EditableComboboxProps) {
  const [open, setOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Reset search when closing
  useEffect(() => {
    if (!open) {
      setSearchValue('');
    } else if (searchInputRef.current) {
      // Focus search input when opening
      setTimeout(() => searchInputRef.current?.focus(), 0);
    }
  }, [open]);

  // NEW: Prevent parent scroll when popover is open
  useEffect(() => {
    if (open) {
      // Find the dialog content and disable its scroll
      const dialogContent = document.querySelector('[role="dialog"]');
      if (dialogContent) {
        (dialogContent as HTMLElement).style.overflow = 'hidden';
      }
    } else {
      // Re-enable scroll when popover closes
      const dialogContent = document.querySelector('[role="dialog"]');
      if (dialogContent) {
        (dialogContent as HTMLElement).style.overflow = '';
      }
    }

    // Cleanup on unmount
    return () => {
      const dialogContent = document.querySelector('[role="dialog"]');
      if (dialogContent) {
        (dialogContent as HTMLElement).style.overflow = '';
      }
    };
  }, [open]);

  const handleSelect = (selectedValue: string) => {
    onChange(selectedValue);
    setOpen(false);
    setSearchValue('');
  };

  const handleAddCustom = () => {
    if (searchValue.trim()) {
      onChange(searchValue.trim());
      setOpen(false);
      setSearchValue('');
    }
  };

  // Display value
  const displayValue =
    options.find((opt) => opt.value === value)?.label || value || placeholder;

  // Filtered options
  const filteredOptions = options.filter((option) =>
    option.label.toLowerCase().includes(searchValue.toLowerCase())
  );

  return (
    <Popover
      open={disabled ? false : open}
      onOpenChange={disabled ? undefined : setOpen}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between h-6 text-sm"
          disabled={disabled}
        >
          <span className="truncate">{displayValue}</span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[150px] p-0"
        align="start"
        // NEW: Prevent event bubbling to parent
        onWheel={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col max-h-[300px]">
          {/* Search Input */}
          <div
            className={`${
              !searchEnabled ? 'hidden' : ''
            } p-2 border-b flex-shrink-0 bg-white z-10`}
          >
            <Input
              ref={searchInputRef}
              placeholder={searchPlaceholder}
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              className="h-8"
            />
          </div>

          {/* Options List - Scrollable */}
          <div
            className="overflow-y-auto overflow-x-hidden"
            style={{
              maxHeight: '256px',
              minHeight: 0,
              WebkitOverflowScrolling: 'touch',
            }}
          >
            {filteredOptions.length === 0 ? (
              <div className="p-4 text-sm text-center text-gray-500">
                <div>{emptyMessage}</div>
                {allowCustomValue && searchValue.trim() && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full mt-2 text-blue-600"
                    onClick={handleAddCustom}
                  >
                    + "{searchValue}" ni qo'shish
                  </Button>
                )}
              </div>
            ) : (
              <div className="p-1">
                {filteredOptions.map((option, index) => (
                  <div
                    key={`${option.value}-${index}`}
                    onClick={() => {
                      handleSelect(option.value);
                    }}
                    className={cn(
                      'flex items-center px-2 py-1.5 cursor-pointer rounded-sm text-sm',
                      'hover:bg-gray-100 transition-colors',
                      value === option.value && 'bg-blue-50'
                    )}
                  >
                    <Check
                      className={cn(
                        'mr-2 h-4 w-4 text-blue-600 shrink-0',
                        value === option.value ? 'opacity-100' : 'opacity-0'
                      )}
                    />
                    <span className="truncate">{option.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

// import { useState, useEffect, useRef } from "react";
// import { Check, ChevronsUpDown } from "lucide-react";
// import { cn } from "@/lib/utils";
// import { Button } from "@/components/ui/button";
// import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
// import { Input } from "@/components/ui/input";

// interface EditableComboboxProps {
//   value: string;
//   options: { label: string; value: string }[];
//   onChange: (value: string) => void;
//   placeholder?: string;
//   searchPlaceholder?: string;
//   emptyMessage?: string;
//   allowCustomValue?: boolean;
//   disabled?: boolean;
// }

// export function EditableCombobox({
//   value,
//   options,
//   onChange,
//   placeholder = "Tanlang...",
//   searchPlaceholder = "Qidirish...",
//   emptyMessage = "Natija topilmadi",
//   allowCustomValue = true,
//   disabled = false,
// }: EditableComboboxProps) {
//   const [open, setOpen] = useState(false);
//   const [searchValue, setSearchValue] = useState("");
//   const searchInputRef = useRef<HTMLInputElement>(null);

//   // Reset search when closing
//   useEffect(() => {
//     if (!open) {
//       setSearchValue("");
//     } else if (searchInputRef.current) {
//       // Focus search input when opening
//       setTimeout(() => searchInputRef.current?.focus(), 0);
//     }
//   }, [open]);

//   const handleSelect = (selectedValue: string) => {
//     onChange(selectedValue);
//     setOpen(false);
//     setSearchValue("");
//   };

//   const handleAddCustom = () => {
//     if (searchValue.trim()) {
//       onChange(searchValue.trim());
//       setOpen(false);
//       setSearchValue("");
//     }
//   };

//   // Display value
//   const displayValue =
//     options.find((opt) => opt.value === value)?.label || value || placeholder;

//   // Filtered options
//   const filteredOptions = options.filter((option) =>
//     option.label.toLowerCase().includes(searchValue.toLowerCase())
//   );

//   return (
//     <Popover open={disabled ? false : open} onOpenChange={disabled ? undefined : setOpen}>
//       <PopoverTrigger asChild>
//         <Button
//           variant="outline"
//           role="combobox"
//           aria-expanded={open}
//           className="w-full justify-between h-9 text-sm"
//           disabled={disabled}
//         >
//           <span className="truncate">{displayValue}</span>
//           <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
//         </Button>
//       </PopoverTrigger>
//       <PopoverContent
//         className="w-[150px] p-0"
//         align="start"
//       >
//         <div className="flex flex-col max-h-[300px]">
//           {/* Search Input */}
//           <div className="p-2 border-b flex-shrink-0 bg-white z-10">
//             <Input
//               ref={searchInputRef}
//               placeholder={searchPlaceholder}
//               value={searchValue}
//               onChange={(e) => setSearchValue(e.target.value)}
//               className="h-8"
//             />
//           </div>

//           {/* Options List - Scrollable */}
//           <div
//             className="overflow-y-auto overflow-x-hidden"
//             style={{
//               maxHeight: '256px',
//               minHeight: 0,
//               WebkitOverflowScrolling: 'touch'
//             }}
//           >
//             {filteredOptions.length === 0 ? (
//               <div className="p-4 text-sm text-center text-gray-500">
//                 <div>{emptyMessage}</div>
//                 {allowCustomValue && searchValue.trim() && (
//                   <Button
//                     variant="ghost"
//                     size="sm"
//                     className="w-full mt-2 text-blue-600"
//                     onClick={handleAddCustom}
//                   >
//                     + "{searchValue}" ni qo'shish
//                   </Button>
//                 )}
//               </div>
//             ) : (
//               <div className="p-1">
//                 {filteredOptions.map((option, index) => (
//                   <div
//                     key={`${option.value}-${index}`}
//                     onClick={() => {
//                       handleSelect(option.value);
//                     }}
//                     className={cn(
//                       "flex items-center px-2 py-1.5 cursor-pointer rounded-sm text-sm",
//                       "hover:bg-gray-100 transition-colors",
//                       value === option.value && "bg-blue-50"
//                     )}
//                   >
//                     <Check
//                       className={cn(
//                         "mr-2 h-4 w-4 text-blue-600 shrink-0",
//                         value === option.value ? "opacity-100" : "opacity-0"
//                       )}
//                     />
//                     <span className="truncate">{option.label}</span>
//                   </div>
//                 ))}
//               </div>
//             )}
//           </div>
//         </div>
//       </PopoverContent>
//     </Popover>
//   );
// }
