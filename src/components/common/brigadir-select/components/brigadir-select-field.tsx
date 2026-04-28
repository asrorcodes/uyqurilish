import { useEffect, type UIEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Search, ChevronsUpDown, Check, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { PhoneNumberInput } from "@/components/common/phone-number-input";
import type { BrigadirSelectFieldProps } from "../types";
import { createEmptyChiefCreateForBrigadirSelect } from "../utils";

type BrigadirSelectFieldLazyProps = BrigadirSelectFieldProps & {
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
};

export function BrigadirSelectField({
  open,
  onOpenChange,
  search,
  onSearchChange,
  filteredBrigadirs,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  bossId,
  onBossIdChange,
  selectedBrigadir,
  showCreateBrigadir,
  onShowCreateBrigadirChange,
  newBrigadirData,
  onNewBrigadirDataChange,
  creatingBrigadir,
  onCreateBrigadir,
  buildingId,
  onAfterSelect,
}: BrigadirSelectFieldLazyProps) {
  const handleListScroll = (e: UIEvent<HTMLDivElement>) => {
    if (!hasMore || loadingMore || !onLoadMore) return;
    const el = e.currentTarget;
    const distanceToBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceToBottom < 80) onLoadMore();
  };

  useEffect(() => {
    const dialogContent = document.querySelector('[role="dialog"]');
    if (!dialogContent) return;

    if (open) {
      (dialogContent as HTMLElement).style.overflow = "hidden";
    } else {
      (dialogContent as HTMLElement).style.overflow = "";
    }

    return () => {
      const dlg = document.querySelector('[role="dialog"]');
      if (dlg) {
        (dlg as HTMLElement).style.overflow = "";
      }
    };
  }, [open]);

  const handleCloseCreate = () => {
    onShowCreateBrigadirChange(false);
    onNewBrigadirDataChange(createEmptyChiefCreateForBrigadirSelect(buildingId));
  };

  return (
    <div>
      <label className="block text-xs text-gray-600 mb-1">
        Биргадир <span className="text-red-500">*</span>
      </label>
      <Popover open={open} onOpenChange={onOpenChange}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn(
              "w-full justify-between h-9 text-sm",
              !bossId && "border-2 border-red-500",
            )}
          >
            {selectedBrigadir ? (
              <span className="truncate">
                {selectedBrigadir.fullName || selectedBrigadir.name}
              </span>
            ) : (
              <span className="text-gray-500">Танланг</span>
            )}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[400px] p-0 flex flex-col"
          style={{ maxHeight: "400px" }}
          align="start"
          onWheel={(e) => e.stopPropagation()}
        >
          <div className="flex flex-col" style={{ height: "400px" }}>
            <div className="px-3 py-2 border-b flex-shrink-0">
              <h3 className="font-semibold text-gray-900 mb-2">
                Биргадирни танланг
              </h3>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Қидириш..."
                  value={search}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="pl-9 h-9"
                />
              </div>
            </div>
            <div
              className="overflow-y-auto flex-1 min-h-0"
              onScroll={handleListScroll}
            >
              {!showCreateBrigadir ? (
                <>
                  {filteredBrigadirs.length > 0 ? (
                    <>
                      {filteredBrigadirs.map((chief) => {
                        const name = chief.fullName || chief.name || "";
                        const jobTitle = chief.jobTitle || "";
                        const phone = chief.phoneNumber || "";
                        const firstLetter = name.charAt(0).toUpperCase();
                        const isSelected = bossId === chief.id;

                        return (
                          <button
                            key={chief.id}
                            type="button"
                            onClick={() => {
                              onBossIdChange(chief.id);
                              onOpenChange(false);
                              onSearchChange("");
                              onAfterSelect?.();
                            }}
                            className={cn(
                              "w-full flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-gray-100 transition-colors text-left",
                              isSelected && "bg-blue-50",
                            )}
                          >
                            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold">
                              {firstLetter}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-gray-900 truncate">
                                  {name}
                                </span>
                                {jobTitle && (
                                  <span className="text-gray-500 text-sm whitespace-nowrap">
                                    ({jobTitle})
                                  </span>
                                )}
                              </div>
                              {phone && (
                                <div className="text-gray-500 text-sm mt-0.5">
                                  {phone}
                                </div>
                              )}
                            </div>
                            {isSelected && (
                              <Check className="h-4 w-4 text-blue-600 flex-shrink-0" />
                            )}
                          </button>
                        );
                      })}
                      {loadingMore && (
                        <div className="px-3 py-2 text-xs text-gray-500 text-center">
                          Юкланмоқда...
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="p-4 text-center space-y-3">
                      <div className="text-sm text-gray-500">
                        Натижа топилмади
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onShowCreateBrigadirChange(true)}
                        className="w-full"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Янги биргадир қўшиш
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-semibold text-sm text-gray-900">
                      Янги биргадир қўшиш
                    </h4>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={handleCloseCreate}
                      className="h-6 w-6 p-0"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="space-y-2">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Ф.И.Ш <span className="text-red-500">*</span>
                      </label>
                      <Input
                        value={newBrigadirData.fullName}
                        onChange={(e) =>
                          onNewBrigadirDataChange({
                            ...newBrigadirData,
                            fullName: e.target.value,
                          })
                        }
                        placeholder="Тўлиқ исм"
                        className="h-8 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Телефон рақами <span className="text-red-500">*</span>
                      </label>
                      <PhoneNumberInput
                        value={newBrigadirData.phoneNumber}
                        onChange={(val) =>
                          onNewBrigadirDataChange({
                            ...newBrigadirData,
                            phoneNumber: val,
                          })
                        }
                        placeholder="+998 (XX) XXX-XX-XX"
                        className="h-8 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Касби <span className="text-red-500">*</span>
                      </label>
                      <Input
                        value={newBrigadirData.jobTitle}
                        onChange={(e) =>
                          onNewBrigadirDataChange({
                            ...newBrigadirData,
                            jobTitle: e.target.value,
                          })
                        }
                        placeholder="Касби"
                        className="h-8 text-sm"
                      />
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={onCreateBrigadir}
                    disabled={creatingBrigadir}
                    className="w-full bg-[#635bff] hover:bg-[#5548e6] text-white"
                  >
                    {creatingBrigadir ? "Сакланилмоқда..." : "Қўшиш"}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
