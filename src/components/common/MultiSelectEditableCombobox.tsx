import { useState, useEffect, useRef } from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Input } from "@/components/ui/input";

interface MultiSelectEditableComboboxProps {
  values: string[];
  options: { label: string; value: string }[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  allowCustomValue?: boolean;
  badgeColors?: Array<{ bg: string; text: string }>;
}

export function MultiSelectEditableCombobox({
  values = [],
  options,
  onChange,
  placeholder = "Tanlang...",
  searchPlaceholder = "Qidirish...",
  emptyMessage = "Natija topilmadi",
  allowCustomValue = true,
  badgeColors = [
    { bg: "bg-orange-100", text: "text-orange-700" },
    { bg: "bg-yellow-100", text: "text-yellow-700" },
    { bg: "bg-pink-100", text: "text-pink-700" },
    { bg: "bg-purple-100", text: "text-purple-700" },
    { bg: "bg-blue-100", text: "text-blue-700" },
  ],
}: MultiSelectEditableComboboxProps) {
  const [open, setOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Reset search when closing
  useEffect(() => {
    if (!open) {
      setSearchValue("");
    } else if (searchInputRef.current) {
      // Focus search input when opening
      setTimeout(() => searchInputRef.current?.focus(), 0);
    }
  }, [open]);

  const handleToggle = (selectedValue: string) => {
    const isSelected = values.includes(selectedValue);
    if (isSelected) {
      // Remove value
      onChange(values.filter(v => v !== selectedValue));
    } else {
      // Add value
      onChange([...values, selectedValue]);
    }
    // Don't close popover, allow multiple selections
  };

  const handleRemoveBadge = (valueToRemove: string) => {
    onChange(values.filter(v => v !== valueToRemove));
  };

  const handleAddCustom = () => {
    if (searchValue.trim() && !values.includes(searchValue.trim())) {
      onChange([...values, searchValue.trim()]);
      setSearchValue("");
    }
  };

  // Display value in button
  const displayValue =
    values.length === 0
      ? placeholder
      : values.length === 1
      ? options.find((opt) => opt.value === values[0])?.label || values[0]
      : `${values.length} ta tanlangan`;

  // Filtered options (exclude already selected ones from suggestions, but keep them in list)
  const filteredOptions = options.filter((option) =>
    option.label.toLowerCase().includes(searchValue.toLowerCase())
  );

  // Get label for a value
  const getLabel = (value: string) => {
    return options.find((opt) => opt.value === value)?.label || value;
  };

  return (
    <div className="w-full">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between h-9 text-sm min-h-[2.25rem]"
          >
            <span className="truncate">{displayValue}</span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0" align="start">
          <div className="flex flex-col">
            {/* Search Input */}
            <div className="p-2 border-b">
              <Input
                ref={searchInputRef}
                placeholder={searchPlaceholder}
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                className="h-8"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && allowCustomValue && searchValue.trim()) {
                    e.preventDefault();
                    handleAddCustom();
                  }
                }}
              />
            </div>

            {/* Options List */}
            <div className="max-h-64 overflow-auto">
              {filteredOptions.length === 0 ? (
                <div className="p-4 text-sm text-center text-gray-500">
                  <div>{emptyMessage}</div>
                  {allowCustomValue && searchValue.trim() && !values.includes(searchValue.trim()) && (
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
                  {filteredOptions.map((option, index) => {
                    const isSelected = values.includes(option.value);
                    return (
                      <div
                        key={`${option.value}-${index}`}
                        onClick={() => {
                          handleToggle(option.value);
                        }}
                        className={cn(
                          "flex items-center px-2 py-1.5 cursor-pointer rounded-sm text-sm",
                          "hover:bg-gray-100 transition-colors",
                          isSelected && "bg-blue-50"
                        )}
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4 text-blue-600",
                            isSelected ? "opacity-100" : "opacity-0"
                          )}
                        />
                        <span className="truncate">{option.label}</span>
                      </div>
                    );
                  })}
                  {allowCustomValue && searchValue.trim() && !filteredOptions.some(opt => opt.value === searchValue.trim()) && !values.includes(searchValue.trim()) && (
                    <div className="p-1 border-t">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full text-blue-600 justify-start"
                        onClick={handleAddCustom}
                      >
                        <span className="mr-2">+</span>
                        "{searchValue}" ni qo'shish
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

