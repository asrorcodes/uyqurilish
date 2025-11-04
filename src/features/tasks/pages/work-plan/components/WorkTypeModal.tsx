import ResourcePooling from "@/components/common/ResourcePooling/components/ResourcePooling";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Eye, EyeOff, Upload } from "lucide-react";
import { useState, useEffect } from "react";
import { useBrigadirs } from "../hooks/useWorkPlan";
import { api } from "@/shared/lib/axios";
import { useAppToast } from "@/components/common/Toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PhoneNumberInput } from "@/components/common/inputs/PhoneNumberInput";
import { MultiSelectEditableCombobox } from "@/components/common/MultiSelectEditableCombobox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useBuildings } from "@/hooks/common/useBuildings";
import { useRoles } from "@/features/chiefs/hooks/useChiefs";
import { chiefCreate } from "@/features/chiefs/api/chiefApi";
import type { ChiefCreateRequest } from "@/features/chiefs/types/index";

interface WorkTypeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categoriesAll: any[];
  unitOptions: { label: string; value: string }[];
  // Required context to create requisition
  requiredWorkId?: number; // Asosiy ish ID
  workTypeId?: number; // Ish turi ID
  moneyTypeId?: number; // Default 1 (UZS)
  additionalTitle?: string; // Qo'shimcha title
  initialAmount?: number; // Dastlabki ish miqdori (SALARY dan olingan)
  initialUnitPrice?: number; // Dastlabki birlik narx (SALARY dan olingan)
}

export const WorkTypeModal = ({
  open,
  onOpenChange,
  requiredWorkId,
  workTypeId,
  moneyTypeId = 1,
  additionalTitle,
  initialAmount = 0,
  initialUnitPrice = 0,
}: WorkTypeModalProps) => {
  const toast = useAppToast();
  const [openResourseModal, setOpenResourseModal] = useState(false);
  const { brigadirs, refetch: refetchBrigadirs } = useBrigadirs();
  
  // Brigadir qo'shish dialog state
  const [isBrigadirModalOpen, setIsBrigadirModalOpen] = useState(false);
  const [brigadirModalData, setBrigadirModalData] = useState<ChiefCreateRequest>({
    fullName: "",
    phoneNumber: "",
    password: "",
    buildingIds: [],
    salary: null,
    moneyTypeId: 1,
    jobTitle: "",
    roles: [],
    comment: null,
  });
  const [showPassword, setShowPassword] = useState(false);
  
  // Hooks for brigadir creation
  const { buildings } = useBuildings();
  const { chiefRole } = useRoles();

  // State: search and pagination
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showAllBrigadirs, setShowAllBrigadirs] = useState<boolean>(false);

  // State: selected brigadir and table inputs
  const [selectedBrigadirId, setSelectedBrigadirId] = useState<number | null>(
    null
  );
  const [amount, setAmount] = useState<number>(initialAmount);
  const [unitPrice, setUnitPrice] = useState<number>(initialUnitPrice);
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  // State: selected resources from ResourcePooling
  const [materials, setMaterials] = useState<any[]>([]);
  const [instruments, setInstruments] = useState<any[]>([]);

  // Locale helpers for numeric inputs
  const numberLocale = "uz-UZ";
  const formatNumber = (value: number) => {
    try {
      return Number(value || 0).toLocaleString(numberLocale);
    } catch {
      return String(value || 0);
    }
  };
  const parseNumber = (value: string) => {
    if (!value) return 0;
    // Remove spaces and non-numeric except dot/comma, then normalize comma to dot
    const normalized = value
      .toString()
      .replace(/\s+/g, "")
      .replace(/,/g, ".")
      .replace(/[^0-9.]/g, "");
    const num = Number(normalized);
    return isNaN(num) ? 0 : num;
  };

  // Display strings for inputs to allow grouping separators during typing
  const [amountInput, setAmountInput] = useState<string>("");
  const [unitPriceInput, setUnitPriceInput] = useState<string>("");

  const groupInteger = (intPart: string) => intPart.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const formatDisplayFromString = (input: string) => {
    if (!input) return "";
    // keep only digits, spaces, comma and dot for user convenience
    const cleaned = input.replace(/[^0-9.,\s]/g, "").replace(/\s+/g, "");
    const normalized = cleaned.replace(/,/g, ".");
    const [intPartRaw, decPartRaw = ""] = normalized.split(".");
    const intPart = intPartRaw.replace(/[^0-9]/g, "");
    const groupedInt = groupInteger(intPart);
    return decPartRaw.length > 0 ? `${groupedInt}.${decPartRaw}` : groupedInt;
  };

  // Filter brigadirs by search query
  const filteredBrigadirs = brigadirs.filter((brigadir: any) =>
    brigadir.fullName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Display brigadirs based on pagination
  const displayedBrigadirs = showAllBrigadirs 
    ? filteredBrigadirs 
    : filteredBrigadirs.slice(0, 4);
  
  const remainingCount = filteredBrigadirs.length - 4;

  // Get today's date in YYYY-MM-DD format
  const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Keep input displays in sync when modal opens/closes
  useEffect(() => {
    if (open) {
      // Modal ochilganda initial qiymatlardan foydalanish
      setAmount(initialAmount);
      setUnitPrice(initialUnitPrice);
      setAmountInput(initialAmount > 0 ? formatDisplayFromString(String(initialAmount)) : "");
      setUnitPriceInput(initialUnitPrice > 0 ? formatDisplayFromString(String(initialUnitPrice)) : "");
      setStartDate(getTodayDate()); // Bugungi sanani o'rnatish
    } else {
      setAmountInput("");
      setUnitPriceInput("");
      setSearchQuery("");
      setShowAllBrigadirs(false);
      setAmount(0);
      setUnitPrice(0);
      setStartDate("");
      setEndDate("");
    }
  }, [open, initialAmount, initialUnitPrice]);

  const handleSubmit = async () => {
    // Validation
    if (!requiredWorkId) {
      toast.error("Хатолик", "Асосий иш танланмаган");
      return;
    }

    if (!workTypeId) {
      toast.error("Хатолик", "Иш тури мажбурий");
      return;
    }

    if (!selectedBrigadirId) {
      toast.error("Хатолик", "Бригадирни танланг");
      return;
    }

    if (!amount || amount <= 0) {
      toast.error("Хатолик", "Иш миқдори мусбат сон бўлиши керак");
      return;
    }

    if (!startDate) {
      toast.error("Хатолик", "Бошланиш санасини киритинг");
      return;
    }

    if (!endDate) {
      toast.error("Хатолик", "Тугаш санасини киритинг");
      return;
    }

    const resources = [...materials, ...instruments].map((r) => ({
      resourceTypeId: r.resourceTypeId,
      amount: Number(r.amount) || 0,
      price: Number(r.price) || 0,
      moneyTypeId: Number(r.moneyTypeId) || 1,
    }));

    const payload = {
      type: "WORK" as const,
      sub: {
        requiredWorkId: requiredWorkId!,
        items: [
          {
            bossId: selectedBrigadirId!,
            workTypeId: workTypeId!,
            startDate,
            endDate,
            amount,
            moneyTypeId: moneyTypeId || 1,
            unitPrice: unitPrice || 0,
            resources,
          },
        ],
      },
    };

    try {
      await api.post("/requisitions", payload);
      toast.success("Муваффақиятли", "Иш сўрови қўшилди");
      onOpenChange(false);
      
      // Reset states
      setSelectedBrigadirId(null);
      setAmount(0);
      setUnitPrice(0);
      setStartDate("");
      setEndDate("");
      setMaterials([]);
      setInstruments([]);
    } catch (e: any) {
      console.error("Requisition create error", e);
      const errorMessage = e?.response?.data?.message || e.message || "Хатолик юз берди";
      toast.error("Хатолик", errorMessage);
    }
  };

  const handleCancel = () => {
    setSelectedBrigadirId(null);
    setAmount(0);
    setUnitPrice(0);
    setStartDate("");
    setEndDate("");
    setMaterials([]);
    setInstruments([]);
    setAmountInput("");
    setUnitPriceInput("");
    onOpenChange(false);
  };

  // Brigadir qo'shish funksiyalari
  const handleOpenBrigadirModal = () => {
    setBrigadirModalData({
      fullName: "",
      phoneNumber: "",
      password: "",
      buildingIds: [],
      salary: null,
      moneyTypeId: 1,
      jobTitle: "",
      roles: chiefRole ? [chiefRole] : [],
      comment: null,
    });
    setIsBrigadirModalOpen(true);
  };

  const handleCloseBrigadirModal = () => {
    setIsBrigadirModalOpen(false);
    setBrigadirModalData({
      fullName: "",
      phoneNumber: "",
      password: "",
      buildingIds: [],
      salary: null,
      moneyTypeId: 1,
      jobTitle: "",
      roles: [],
      comment: null,
    });
  };

  const handleCreateBrigadir = async () => {
    // Validatsiya
    if (!brigadirModalData.fullName?.trim()) {
      toast.error("Хатолик", "Ф.И.Ш мажбурий");
      return;
    }

    if (!brigadirModalData.phoneNumber?.trim()) {
      toast.error("Хатолик", "Телефон рақам мажбурий");
      return;
    }

    if (!/^\+998\d{9}$/.test(brigadirModalData.phoneNumber)) {
      toast.error("Хатолик", "Телефон рақам формати: +998XXXXXXXXX");
      return;
    }

    if (!brigadirModalData.jobTitle?.trim()) {
      toast.error("Хатолик", "Касби мажбурий");
      return;
    }

    if (!brigadirModalData.password?.trim()) {
      toast.error("Хатолик", "Парол мажбурий");
      return;
    }

    if (!chiefRole) {
      toast.error("Хатолик", "Бригадир роли топилмади");
      return;
    }

    // Yaratish
    try {
      await chiefCreate({
        ...brigadirModalData,
        roles: [chiefRole],
      });
      toast.success("Муваффақиятли", "Бригадир қўшилди");
      handleCloseBrigadirModal();
      // Brigadirlarni yangilash
      await refetchBrigadirs();
    } catch (err: any) {
      const errorMessage =
        err?.response?.data?.message || err.message || "Қўшишда хатолик";
      toast.error("Хатолик", errorMessage);
    }
  };
  return (
    <>
      <AlertDialog
        open={open}
        onOpenChange={(o) => {
          if (o) {
            (document.activeElement as HTMLElement | null)?.blur();
          }
          onOpenChange(o);
        }}
      >
        <AlertDialogContent className="max-w-6xl max-h-[70vh] flex flex-col">
          <AlertDialogHeader>
            <AlertDialogTitle>
              Иш тури қўшиш
              {additionalTitle && <span className="ml-2">- {additionalTitle}</span>}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Керакли бригадирни танланг ва маълумотларни тўлдиринг.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-4 overflow-y-auto flex-1">
            <div className="flex gap-2">
              <Input 
                type="search" 
                placeholder="Бригадирни қидиринг..." 
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowAllBrigadirs(false); // Reset pagination when searching
                }}
                className="flex-1"
              />
              <Button
                type="button"
                onClick={handleOpenBrigadirModal}
                className="bg-[#635bff] hover:bg-[#7200e0] text-white"
              >
                <Plus size={16} className="mr-2" />
                Бригадир қўшиш
              </Button>
            </div>
            <div className="max-h-[130px] overflow-y-auto grid grid-cols-5 gap-4">
              {displayedBrigadirs.map((brigadir: any) => (
                <button
                  key={brigadir.id}
                  onClick={() => setSelectedBrigadirId(brigadir.id)}
                  className={`flex flex-col items-center justify-center rounded-md border py-2 px-2 transition-colors ${
                    selectedBrigadirId === brigadir.id
                      ? "border-blue-600 bg-blue-50"
                      : "border-blue-200 hover:bg-gray-50"
                  }`}
                  title={brigadir.fullName}
                >
                  <span className="font-bold text-sm text-center truncate w-full">
                    {brigadir.fullName} <span className="text-xs text-gray-500">
                    ({brigadir.jobTitle})
                  </span>
                  </span>
                </button>
              ))}
              {!showAllBrigadirs && remainingCount > 0 && (
                <button
                  onClick={() => setShowAllBrigadirs(true)}
                  className="flex flex-col items-center justify-center rounded-md border border-blue-200 hover:bg-gray-50 py-2 px-2 transition-colors"
                >
                  <span className="font-bold text-sm text-blue-600">
                    Яна +{remainingCount}
                  </span>
                </button>
              )}
            </div>
          </div>
          <div className="rounded-lg border bg-white flex-shrink-0">
            <table className="min-w-full table-auto">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Иш миқдори</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Бирлик нарх</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Умумий нарх</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Бошланиш санаси</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Тугаш санаси</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Ресурслар</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                <tr>
                  <td className="px-4 py-3 align-top">
                    <div className="space-y-1">
                      <Input
                        type="text"
                        inputMode="decimal"
                        value={amountInput}
                        onChange={(e) => {
                          const display = formatDisplayFromString(e.target.value);
                          setAmountInput(display);
                          setAmount(parseNumber(display));
                        }}
                        onBlur={() => {
                          // Normalize display from numeric value; keep empty if zero
                          if (!amount || amount === 0) {
                            setAmountInput("");
                          } else {
                            const normalized = formatDisplayFromString(String(amount));
                            setAmountInput(normalized);
                          }
                        }}
                        placeholder="Миқдор"
                        className="h-9"
                      />
                      <p className="text-[11px] text-gray-400">Мажбурий майдон</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="space-y-1">
                      <Input
                        type="text"
                        inputMode="decimal"
                        value={unitPriceInput}
                        onChange={(e) => {
                          const display = formatDisplayFromString(e.target.value);
                          setUnitPriceInput(display);
                          setUnitPrice(parseNumber(display));
                        }}
                        onBlur={() => {
                          if (!unitPrice || unitPrice === 0) {
                            setUnitPriceInput("");
                          } else {
                            const normalized = formatDisplayFromString(String(unitPrice));
                            setUnitPriceInput(normalized);
                          }
                        }}
                        placeholder="Бирлик нарх"
                        className="h-9"
                      />
                      <p className="text-[11px] text-gray-400">Мажбурий майдон</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="space-y-1">
                      <Input
                        value={formatNumber((amount || 0) * (unitPrice || 0))}
                        readOnly
                        className="h-9 bg-gray-50"
                      />
                      <p className="text-[11px] text-gray-400">Ҳисобланган</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="space-y-1">
                      <Input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="h-9"
                      />
                      <p className="text-[11px] text-gray-400">Мажбурий</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="space-y-1">
                      <Input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="h-9"
                      />
                      <p className="text-[11px] text-gray-400">Мажбурий</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <Button
                      variant="outline"
                      className="h-9 gap-2"
                      onClick={() => {
                        (document.activeElement as HTMLElement | null)?.blur();
                        setOpenResourseModal(true);
                      }}
                    >
                      <Plus className="size-4" /> Ресурс қўшиш
                    </Button>
                    <p className="mt-1 text-[11px] text-gray-400">Материал ва асбоблар</p>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <h1 className="text-center text-sm text-gray-500">
            Илтимос, юқоридан бригадирни танланг
          </h1>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleCancel}>Бекор қилиш</AlertDialogCancel>
            <Button onClick={handleSubmit} className="bg-[#635bff] text-white">Сақлаш</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ResourcePooling
        open={openResourseModal}
        onOpenChange={setOpenResourseModal}
        requiredWorkId={requiredWorkId}
        onSave={({ materials, instruments }) => {
          setMaterials(materials || []);
          setInstruments(instruments || []);
        }}
      />

      {/* Brigadir qo'shish dialog */}
      <Dialog open={isBrigadirModalOpen} onOpenChange={setIsBrigadirModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Янги биргадир қўшиш</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Rasm yuklash (Optional) */}
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center opacity-50 pointer-events-none cursor-not-allowed">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center">
                  <span className="text-3xl">👤</span>
                </div>
                <div className="flex-1">
                  <Button variant="outline" className="w-full">
                    <Upload className="mr-2" size={16} />
                    Расм юклаш
                  </Button>
                  <p className="text-xs text-gray-500 mt-1">Макс: 5МВ</p>
                </div>
              </div>
            </div>

            {/* Row 1: Ф.И.Ш va Телефон рақами */}
            <div className="grid grid-cols-2 gap-4">
              {/* Ф.И.Ш */}
              <div>
                <Label htmlFor="fullName">
                  Ф.И.Ш <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="fullName"
                  value={brigadirModalData.fullName}
                  onChange={(e) =>
                    setBrigadirModalData({ ...brigadirModalData, fullName: e.target.value })
                  }
                  placeholder="Тўлиқ исм"
                  className="mt-1"
                />
              </div>

              {/* Телефон рақами */}
              <div>
                <Label htmlFor="phoneNumber">
                  Телефон рақами <span className="text-red-500">*</span>
                </Label>
                <PhoneNumberInput
                  value={brigadirModalData.phoneNumber}
                  onChange={(val) =>
                    setBrigadirModalData({ ...brigadirModalData, phoneNumber: val })
                  }
                  placeholder="+998 (XX) XXX-XX-XX"
                  className="mt-1"
                />
              </div>
            </div>

            {/* Row 2: Касби va Парол */}
            <div className="grid grid-cols-2 gap-4">
              {/* Касби */}
              <div>
                <Label htmlFor="jobTitle">
                  Касби <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="jobTitle"
                  type="text"
                  value={brigadirModalData.jobTitle}
                  onChange={(e) =>
                    setBrigadirModalData({ ...brigadirModalData, jobTitle: e.target.value })
                  }
                  placeholder="Касби"
                  className="mt-1"
                />
              </div>

              {/* Парол */}
              <div>
                <Label htmlFor="password">
                  Парол <span className="text-red-500">*</span>
                </Label>
                <div className="relative mt-1">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={brigadirModalData.password}
                    onChange={(e) =>
                      setBrigadirModalData({ ...brigadirModalData, password: e.target.value })
                    }
                    placeholder="Парол"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </div>

            {/* Row 3: Статус va Объектлар */}
            <div className="grid grid-cols-2 gap-4">
              {/* Статус */}
              <div>
                <Label htmlFor="status">Статус</Label>
                <Select value="ACTIVE">
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Фаол</SelectItem>
                    <SelectItem value="INACTIVE">Фаол эмас</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Объектлар */}
              <div>
                <Label htmlFor="buildings">Объектлар</Label>
                <div className="mt-1">
                  <MultiSelectEditableCombobox
                    values={brigadirModalData.buildingIds.map((id) => String(id))}
                    options={buildings.map((b) => ({
                      label: b.name,
                      value: String(b.id),
                    }))}
                    onChange={(vals) =>
                      setBrigadirModalData({
                        ...brigadirModalData,
                        buildingIds: vals.map((v) => Number(v)),
                      })
                    }
                    placeholder="Объектлар (вергул билан ажра"
                    searchPlaceholder="Қидириш..."
                    allowCustomValue={false}
                  />
                </div>
              </div>
            </div>

            {/* Изоҳ - full width */}
            <div>
              <Label htmlFor="comment">Изоҳ</Label>
              <Textarea
                id="comment"
                value={brigadirModalData.comment || ""}
                onChange={(e) =>
                  setBrigadirModalData({ ...brigadirModalData, comment: e.target.value })
                }
                placeholder="Қўшимча маълумот"
                className="mt-1 resize-none"
                rows={4}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={handleCloseBrigadirModal}>
              Бекор қилиш
            </Button>
            <Button onClick={handleCreateBrigadir} className="bg-[#635bff] hover:bg-[#7200e0]">
              Қўшиш
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
