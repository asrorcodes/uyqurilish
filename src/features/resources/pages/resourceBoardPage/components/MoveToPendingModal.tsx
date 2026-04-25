import { memo, useMemo, useCallback, useState, useEffect, useRef } from "react";
import { Eye, Plus, ArrowLeftRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FormattedNumberInput } from "@/components/common/formatted-number-input";
import { utils } from "../utils";
import type { ResourceRequisitionItem } from "../types";
import type {
  CounterPartyItem,
  CounterPartyCreateRequest,
} from "@/features/contractors/api/contractorsApi";
import { createCounterParty } from "@/features/contractors/api/contractorsApi";
import {
  CreateContractorModal,
  type CreateContractorFormData,
} from "@/features/contractors/components/CreateContractorModal";
import { useAppToast } from "@/components/common/toast";
import { useUnits } from "@/hooks/common/useUnits";
import { EditableCombobox } from "@/components/common/editable-combobox";

interface MoveToPendingModalProps {
  open: boolean;
  title?: string;
  selectedMoveItem: {
    requisitionId: number;
    item: ResourceRequisitionItem;
  } | null;
  selectedVendorId: number | null;
  selectedVendorName?: string | null;
  givenAmount: number;
  unitPrice: number;
  moving: boolean;
  vendors: CounterPartyItem[];
  vendorsLoading: boolean;
  onRefreshVendors?: () => void | Promise<void>;
  onClose: () => void;
  onConfirm: (conversionData?: {
    convertUnit: string;
    convertType: "PLAN_TO_SUPPLIER" | "SUPPLIER_TO_PLAN";
    convertAmount: number;
  }) => void;
  onVendorChange: (id: number | null) => void;
  onGivenAmountChange: (amount: number) => void;
  onUnitPriceChange: (price: number) => void;
  onClickImage: (imageUrl: string) => void;
  isViewMode?: boolean;
  showConversion?: boolean;
}

export const MoveToPendingModal = memo(function MoveToPendingModal({
  open,
  title = "Контрагентга бириктириш",
  selectedMoveItem,
  selectedVendorId,
  selectedVendorName,
  givenAmount,
  unitPrice,
  moving,
  vendors,
  vendorsLoading,
  onRefreshVendors,
  onClose,
  onConfirm,
  onVendorChange,
  onGivenAmountChange,
  onUnitPriceChange,
  onClickImage,
  isViewMode = false,
  showConversion = false,
}: MoveToPendingModalProps) {
  const toast = useAppToast();
  const [createVendorOpen, setCreateVendorOpen] = useState(false);
  const [newVendorData, setNewVendorData] = useState<CreateContractorFormData>({
    name: "",
    responsiblePerson: "",
    phone: "",
    moneyTypeId: null,
  });

  const [isConversionEnabled, setIsConversionEnabled] = useState(false);
  const [convertUnit, setConvertUnit] = useState<string | null>(null);
  const [convertType, setConvertType] = useState<
    "PLAN_TO_SUPPLIER" | "SUPPLIER_TO_PLAN"
  >("PLAN_TO_SUPPLIER");
  const [convertAmount, setConvertAmount] = useState<number | "">("");

  // Modal har safar yopilgan yoki ochilganda (open o'zgarganda) qiymatlarni tozalash
  useEffect(() => {
    if (!open) {
      setIsConversionEnabled(false);
      setConvertUnit(null);
      setConvertType("PLAN_TO_SUPPLIER");
      setConvertAmount("");
    }
  }, [open]);

  const onGivenAmountChangeRef = useRef(onGivenAmountChange);
  onGivenAmountChangeRef.current = onGivenAmountChange;
  const selectedMoveItemRef = useRef(selectedMoveItem);
  selectedMoveItemRef.current = selectedMoveItem;

  useEffect(() => {
    if (!isConversionEnabled || !convertAmount || !selectedMoveItemRef.current)
      return;
    const rate = Number(convertAmount);
    if (!rate || rate <= 0) return;
    const requestAmount = selectedMoveItemRef.current.item.requestAmount;
    const newAmount =
      convertType === "PLAN_TO_SUPPLIER"
        ? requestAmount * rate
        : requestAmount / rate;
    onGivenAmountChangeRef.current(Math.round(newAmount * 1000) / 1000);
  }, [isConversionEnabled, convertAmount, convertType]);

  const handleClose = useCallback(() => {
    setIsConversionEnabled(false);
    setConvertUnit(null);
    setConvertType("PLAN_TO_SUPPLIER");
    setConvertAmount("");
    onClose();
  }, [onClose]);

  const handleConfirm = useCallback(() => {
    if (isConversionEnabled) {
      if (!convertUnit || !convertAmount) return;
      onConfirm({
        convertUnit,
        convertType,
        convertAmount: Number(convertAmount),
      });
    } else {
      onConfirm();
    }
  }, [isConversionEnabled, convertUnit, convertType, convertAmount, onConfirm]);

  const imageUrl = selectedMoveItem?.item.imageUrl;
  const { unit } = useUnits();

  const totalPrice = useMemo(() => {
    if (!givenAmount || !unitPrice) return 0;
    return givenAmount * unitPrice;
  }, [givenAmount, unitPrice]);

  const formattedTotalPrice = useMemo(
    () => utils.formatCurrency(totalPrice),
    [totalPrice],
  );

  const isConfirmDisabled = useMemo(
    () => moving || !selectedVendorId || givenAmount <= 0 || unitPrice <= 0,
    [moving, selectedVendorId, givenAmount, unitPrice],
  );

  const handleVendorChange = useCallback(
    (value: string) => {
      if (isViewMode) return;
      onVendorChange(Number(value));
    },
    [onVendorChange, isViewMode],
  );

  const handleGivenAmountChange = useCallback(
    (value: number | null) => {
      if (isViewMode) return;
      onGivenAmountChange(value || 0);
    },
    [onGivenAmountChange, isViewMode],
  );

  const handleUnitPriceChange = useCallback(
    (value: number | null) => {
      if (isViewMode) return;
      onUnitPriceChange(value || 0);
    },
    [onUnitPriceChange, isViewMode],
  );

  const handleOpenCreateVendor = useCallback(() => {
    if (isViewMode) return;
    setNewVendorData({
      name: "",
      responsiblePerson: "",
      phone: "",
      moneyTypeId: null,
    });
    setCreateVendorOpen(true);
  }, [isViewMode]);

  const handleSaveNewVendor = useCallback(async () => {
    if (
      !newVendorData.name.trim() ||
      !newVendorData.responsiblePerson.trim() ||
      !newVendorData.phone.trim()
    ) {
      toast.error("Хатолик", "Барча майдонларни тўлдиринг");
      return;
    }
    if (newVendorData.moneyTypeId == null) {
      toast.error("Хатолик", "Пул тури танланиши керак");
      return;
    }

    const payload = {
      name: newVendorData.name.trim(),
      responsiblePerson: newVendorData.responsiblePerson.trim(),
      phone: newVendorData.phone.trim(),
      moneyTypeId: newVendorData.moneyTypeId,
    } as CounterPartyCreateRequest;

    try {
      const created = await createCounterParty(payload);
      toast.success("Муваффақиятли", "Контрагент яратилди");
      const newId =
        (created as { data?: { id: number } })?.data?.id ?? created?.id;
      if (onRefreshVendors) {
        await onRefreshVendors();
      }
      if (newId != null) {
        onVendorChange(newId);
      }
      setCreateVendorOpen(false);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      console.error("Error creating contractor:", error);
      const message =
        err?.response?.data?.message || "Контрагент яратишда хатолик";
      toast.error("Хатолик", message);
    }
  }, [newVendorData, toast, onVendorChange, onRefreshVendors]);

  const handleImageClick = () => {
    if (onClickImage && imageUrl) {
      onClickImage(imageUrl);
    }
  };

  const hasImage = useMemo(() => !!imageUrl, [imageUrl]);

  if (!selectedMoveItem) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-md rounded-2xl shadow-xl flex flex-col max-h-[90vh]">
          <DialogHeader className="pb-4 border-b border-gray-200 shrink-0">
            <DialogTitle className="text-xl font-bold text-gray-900">
              {/* Agar ViewMode bo'lsa sarlavhani o'zgartiramiz */}
              {isViewMode ? "Ресурс маълумотлари" : title}
            </DialogTitle>
          </DialogHeader>

          {/* Scrollable body */}
          <div className="overflow-y-auto flex-1 pr-1">
            <div className="space-y-5 pt-4">
              {/* Item Info */}
              <div className="flex items-center gap-4 p-4 bg-gradient-to-br from-blue-50 to-blue-100/50 border border-blue-200/50 rounded-xl">
                {hasImage ? (
                  <button
                    onClick={handleImageClick}
                    className="p-2.5 bg-blue-200/50 rounded-lg hover:bg-blue-300/50 transition-colors"
                    title="Расмни кўриш"
                    type="button"
                  >
                    <Eye className="size-6 text-blue-600" />
                  </button>
                ) : (
                  <div className="p-2.5 bg-blue-200/50 rounded-lg opacity-40">
                    <Eye className="size-6 text-blue-600" />
                  </div>
                )}
                <div className="flex-1">
                  <div className="font-semibold text-gray-900 text-base">
                    {selectedMoveItem.item.name}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    Керакли миқдор:{" "}
                    <span className="font-medium">
                      {selectedMoveItem.item.requestAmount.toLocaleString(
                        "en-US",
                        {
                          minimumFractionDigits: 0,
                          maximumFractionDigits: 3,
                        },
                      )}
                    </span>{" "}
                    {selectedMoveItem.item.unit}
                  </div>
                </div>
              </div>

              {/* Vendor Selection */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2.5">
                  Контрагент <label className="text-red-500">*</label>
                </label>
                <div className="flex items-center gap-2">
                  <Select
                    value={selectedVendorId?.toString() || ""}
                    onValueChange={handleVendorChange}
                    disabled={isViewMode}
                  >
                    <SelectTrigger
                      className={`flex-1 h-10 border-gray-300 focus:border-blue-400 focus:ring-blue-400 ${
                        isViewMode ? "bg-gray-50 opacity-100" : ""
                      }`}
                    >
                      <SelectValue placeholder="Контрагентни танланг" />
                    </SelectTrigger>
                    <SelectContent>
                      {vendorsLoading ? (
                        <div className="p-4 text-center text-sm text-gray-500">
                          Контрагентлар юкланмоқда...
                        </div>
                      ) : (
                        <>
                          {Boolean(selectedVendorId) &&
                            Boolean(selectedVendorName) &&
                            !vendors.some((v) => v.id === selectedVendorId) && (
                              <SelectItem
                                key={`fallback-${selectedVendorId}`}
                                value={selectedVendorId!.toString()}
                              >
                                {selectedVendorName}
                              </SelectItem>
                            )}
                          {vendors.length === 0 && !selectedVendorId ? (
                            <div className="p-4 text-center text-sm text-gray-500">
                              Контрагентлар топилмади
                            </div>
                          ) : (
                            vendors.map((vendor) => (
                              <SelectItem
                                key={vendor.id}
                                value={vendor.id.toString()}
                              >
                                {vendor.name}
                              </SelectItem>
                            ))
                          )}
                        </>
                      )}
                    </SelectContent>
                  </Select>
                  {/* ViewMode da yangi yaratish tugmasini yashiramiz */}
                  {!isViewMode && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-2 border-gray-300 hover:bg-gray-50"
                      type="button"
                      onClick={handleOpenCreateVendor}
                    >
                      <Plus className="size-4" />
                    </Button>
                  )}
                </div>
              </div>

              {/* Unit Conversion Toggle — faqat ta'minotchi uchun */}
              {!isViewMode && showConversion && (
                <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-xl">
                  <div className="flex items-center gap-2">
                    <ArrowLeftRight className="size-5 text-gray-500" />
                    <span className="font-semibold text-gray-700">
                      Бирлик конвертацияси
                    </span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={isConversionEnabled}
                      onChange={(e) => setIsConversionEnabled(e.target.checked)}
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
              )}

              {/* Unit Conversion Box */}
              {isConversionEnabled && !isViewMode && showConversion && (
                <div className="p-4 border border-dashed border-blue-300 bg-blue-50/50 rounded-xl mt-3 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2.5">
                        Таъминотчи бирлиги
                      </label>
                      <EditableCombobox
                        value={convertUnit || ""}
                        options={unit.map((u) => ({
                          label: u.code,
                          value: u.code,
                        }))}
                        onChange={(val) => setConvertUnit(val || null)}
                        placeholder="Танланг"
                        searchPlaceholder="Qidirish..."
                        allowCustomValue={true}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2.5">
                        Конвертация ставкаси
                      </label>
                      <FormattedNumberInput
                        value={convertAmount === "" ? null : convertAmount}
                        onChange={(val) => setConvertAmount(val || "")}
                        placeholder="0"
                        className="w-full h-10 bg-white border-gray-300 focus:border-blue-400 focus:ring-blue-400"
                        allowDecimals={true}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg">
                    <button
                      type="button"
                      onClick={() =>
                        setConvertType((prev) =>
                          prev === "PLAN_TO_SUPPLIER"
                            ? "SUPPLIER_TO_PLAN"
                            : "PLAN_TO_SUPPLIER",
                        )
                      }
                      className="p-2 bg-gray-50 border border-gray-200 rounded-full hover:bg-gray-100 transition-colors"
                    >
                      <ArrowLeftRight className="size-4 text-gray-600" />
                    </button>
                    <div className="text-right flex flex-col items-end">
                      <div className="text-sm font-medium text-gray-600">
                        {convertType === "PLAN_TO_SUPPLIER"
                          ? `1 ${selectedMoveItem.item.unit} = ${convertAmount || 0} ${convertUnit || "?"}`
                          : `1 ${convertUnit || "?"} = ${convertAmount || 0} ${selectedMoveItem.item.unit}`}
                      </div>
                      <div className="text-sm font-bold text-blue-700 mt-1">
                        {convertType === "PLAN_TO_SUPPLIER"
                          ? `${selectedMoveItem.item.requestAmount} ${selectedMoveItem.item.unit} = ${(selectedMoveItem.item.requestAmount * (Number(convertAmount) || 0)).toLocaleString("ru-RU", { maximumFractionDigits: 3 })} ${convertUnit || "?"}`
                          : `${selectedMoveItem.item.requestAmount} ${selectedMoveItem.item.unit} = ${(selectedMoveItem.item.requestAmount / (Number(convertAmount) || 1)).toLocaleString("ru-RU", { maximumFractionDigits: 3 })} ${convertUnit || "?"}`}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Quantity and Price */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2.5">
                    Миқдори (
                    {isConversionEnabled && convertUnit
                      ? convertUnit
                      : selectedMoveItem.item.unit}
                    ) <label className="text-red-500">*</label>
                  </label>
                  <FormattedNumberInput
                    value={givenAmount}
                    onChange={handleGivenAmountChange}
                    placeholder="0"
                    className={`w-full h-10 border-gray-300 focus:border-blue-400 focus:ring-blue-400 ${
                      isViewMode ? "bg-gray-50 text-gray-700" : ""
                    }`}
                    allowDecimals={true}
                    disabled={isViewMode} // ViewMode da o'chirilgan
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2.5">
                    Нархи <label className="text-red-500">*</label>
                  </label>
                  <FormattedNumberInput
                    value={unitPrice}
                    onChange={handleUnitPriceChange}
                    placeholder="0"
                    className={`w-full h-10 border-gray-300 focus:border-blue-400 focus:ring-blue-400 ${
                      isViewMode ? "bg-gray-50 text-gray-700" : ""
                    }`}
                    allowDecimals={true}
                    disabled={isViewMode} // ViewMode da o'chirilgan
                  />
                </div>

                {isConversionEnabled && !isViewMode && (
                  <div className="col-span-2 p-3 bg-gray-50 rounded-lg text-sm text-gray-600 flex justify-between">
                    <span>Сўралган миқдор тенг:</span>
                    <span className="font-medium text-gray-900">
                      {convertType === "PLAN_TO_SUPPLIER"
                        ? `${(givenAmount / (Number(convertAmount) || 1)).toLocaleString("ru-RU", { maximumFractionDigits: 3 })} ${selectedMoveItem.item.unit}`
                        : `${(givenAmount * (Number(convertAmount) || 0)).toLocaleString("ru-RU", { maximumFractionDigits: 3 })} ${selectedMoveItem.item.unit}`}{" "}
                      / {selectedMoveItem.item.requestAmount}{" "}
                      {selectedMoveItem.item.unit} сўралган
                    </span>
                  </div>
                )}
              </div>

              {/* Total Price */}
              <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/50 rounded-xl">
                <span className="text-sm font-semibold text-gray-700">
                  Жами
                </span>
                <span className="text-xl font-bold text-blue-700">
                  {formattedTotalPrice.replace("$", "").trim()}{" "}
                  {vendors.find((v) => v.id === selectedVendorId)?.moneyType ||
                    selectedMoveItem?.item.moneyType ||
                    "сўм"}
                </span>
              </div>
            </div>
          </div>
          {/* end scrollable body */}

          {/* Action Buttons — doim ko’rinib turadi */}
          <div className="flex justify-end gap-3 pt-2 border-t border-gray-200 shrink-0">
            {isViewMode ? (
              // ViewMode bo'lsa faqat Yopish tugmasi
              <Button
                onClick={handleClose}
                className="px-6 bg-gray-100 hover:bg-gray-200 text-gray-900 border border-gray-300"
              >
                Ёпиш
              </Button>
            ) : (
              // Aks holda Bekor qilish va Tasdiqlash
              <>
                <Button
                  variant="outline"
                  onClick={handleClose}
                  disabled={moving}
                  className="px-6 border-gray-300 hover:bg-gray-50"
                >
                  Бекор қилиш
                </Button>
                <Button
                  onClick={handleConfirm}
                  disabled={isConfirmDisabled}
                  className="px-6 bg-[#635bff] hover:bg-[#5548e6] text-white shadow-md hover:shadow-lg transition-all"
                >
                  {moving ? "Бириктирилмоқда..." : "Тасдиқлаш"}
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <CreateContractorModal
        open={createVendorOpen}
        onOpenChange={setCreateVendorOpen}
        formData={newVendorData}
        onFormDataChange={setNewVendorData}
        onSave={handleSaveNewVendor}
      />
    </>
  );
});
