import { memo, useMemo, useCallback, useState } from "react";
import { Eye, Plus } from "lucide-react";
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
import { FormattedNumberInput } from "@/components/common/inputs/FormattedNumberInput";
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
import { useAppToast } from "@/components/common/Toast";

interface MoveToPendingModalProps {
  open: boolean;
  title?: string;
  selectedMoveItem: {
    requisitionId: number;
    item: ResourceRequisitionItem;
  } | null;
  selectedVendorId: number | null;
  givenAmount: number;
  unitPrice: number;
  moving: boolean;
  vendors: CounterPartyItem[];
  vendorsLoading: boolean;
  onRefreshVendors?: () => void | Promise<void>;
  onClose: () => void;
  onConfirm: () => void;
  onVendorChange: (id: number | null) => void;
  onGivenAmountChange: (amount: number) => void;
  onUnitPriceChange: (price: number) => void;
  onClickImage: (imageUrl: string) => void;
  isViewMode?: boolean;
}

export const MoveToPendingModal = memo(function MoveToPendingModal({
  open,
  title = "Контрагентга бириктириш",
  selectedMoveItem,
  selectedVendorId,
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
}: MoveToPendingModalProps) {
  const toast = useAppToast();
  const [createVendorOpen, setCreateVendorOpen] = useState(false);
  const [newVendorData, setNewVendorData] = useState<CreateContractorFormData>({
    name: "",
    responsiblePerson: "",
    phone: "",
    moneyTypeId: null,
  });

  const imageUrl = selectedMoveItem?.item.imageUrl;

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

  const handleSaveNewVendor = useCallback(
    async () => {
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
    },
    [newVendorData, toast, onVendorChange, onRefreshVendors],
  );

  const handleImageClick = () => {
    if (onClickImage && imageUrl) {
      onClickImage(imageUrl);
    }
  };

  const hasImage = useMemo(() => !!imageUrl, [imageUrl]);

  if (!selectedMoveItem) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-md rounded-2xl shadow-xl">
          <DialogHeader className="pb-4 border-b border-gray-200">
            <DialogTitle className="text-xl font-bold text-gray-900">
              {/* Agar ViewMode bo'lsa sarlavhani o'zgartiramiz */}
              {isViewMode ? "Ресурс маълумотлари" : title}
            </DialogTitle>
          </DialogHeader>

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
                Контрагент 
              </label>
              <div className="flex items-center gap-2">
                <Select
                  value={selectedVendorId?.toString() || ""}
                  onValueChange={handleVendorChange}
                  disabled={isViewMode} // ViewMode da o'chirilgan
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
                    ) : vendors.length === 0 ? (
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

            {/* Quantity and Price */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2.5">
                  Берилган миқдор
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
                  Нархи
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
            </div>

            {/* Total Price */}
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/50 rounded-xl">
              <span className="text-sm font-semibold text-gray-700">Жами</span>
              <span className="text-xl font-bold text-blue-700">
                {formattedTotalPrice.replace("$", "").trim()} сўм
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 pt-2 border-t border-gray-200">
              {isViewMode ? (
                // ViewMode bo'lsa faqat Yopish tugmasi
                <Button
                  onClick={onClose}
                  className="px-6 bg-gray-100 hover:bg-gray-200 text-gray-900 border border-gray-300"
                >
                  Ёпиш
                </Button>
              ) : (
                // Aks holda Bekor qilish va Tasdiqlash
                <>
                  <Button
                    variant="outline"
                    onClick={onClose}
                    disabled={moving}
                    className="px-6 border-gray-300 hover:bg-gray-50"
                  >
                    Бекор қилиш
                  </Button>
                  <Button
                    onClick={onConfirm}
                    disabled={isConfirmDisabled}
                    className="px-6 bg-[#635bff] hover:bg-[#5548e6] text-white shadow-md hover:shadow-lg transition-all"
                  >
                    {moving ? "Бириктирилмоқда..." : "Тасдиқлаш"}
                  </Button>
                </>
              )}
            </div>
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
