import { memo, useMemo, useCallback } from 'react';
import { Plus, Wrench } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FormattedNumberInput } from '@/components/common/inputs/FormattedNumberInput';
import { utils } from '../utils';
import type { ResourceRequisitionItem } from '../types';
import type { CounterPartyItem } from '@/features/contractors/api/contractorsApi';

interface MoveToPendingModalProps {
  open: boolean;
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
  onClose: () => void;
  onConfirm: () => void;
  onVendorChange: (id: number | null) => void;
  onGivenAmountChange: (amount: number) => void;
  onUnitPriceChange: (price: number) => void;
}

export const MoveToPendingModal = memo(function MoveToPendingModal({
  open,
  selectedMoveItem,
  selectedVendorId,
  givenAmount,
  unitPrice,
  moving,
  vendors,
  vendorsLoading,
  onClose,
  onConfirm,
  onVendorChange,
  onGivenAmountChange,
  onUnitPriceChange,
}: MoveToPendingModalProps) {
  const totalPrice = useMemo(() => {
    if (!givenAmount || !unitPrice) return 0;
    return givenAmount * unitPrice;
  }, [givenAmount, unitPrice]);

  const formattedTotalPrice = useMemo(
    () => utils.formatCurrency(totalPrice),
    [totalPrice]
  );

  const isConfirmDisabled = useMemo(
    () => moving || !selectedVendorId || !givenAmount || !unitPrice,
    [moving, selectedVendorId, givenAmount, unitPrice]
  );

  const handleVendorChange = useCallback(
    (value: string) => {
      onVendorChange(Number(value));
    },
    [onVendorChange]
  );

  const handleGivenAmountChange = useCallback(
    (value: number | null) => {
      onGivenAmountChange(value || 0);
    },
    [onGivenAmountChange]
  );

  const handleUnitPriceChange = useCallback(
    (value: number | null) => {
      onUnitPriceChange(value || 0);
    },
    [onUnitPriceChange]
  );

  if (!selectedMoveItem) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md rounded-2xl shadow-xl">
        <DialogHeader className="pb-4 border-b border-gray-200">
          <DialogTitle className="text-xl font-bold text-gray-900">
            Assign to Vendor
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 pt-4">
          {/* Item Info */}
          <div className="flex items-center gap-4 p-4 bg-gradient-to-br from-blue-50 to-blue-100/50 border border-blue-200/50 rounded-xl">
            <div className="p-2.5 bg-blue-200/50 rounded-lg">
              <Wrench className="size-6 text-blue-600" />
            </div>
            <div className="flex-1">
              <div className="font-semibold text-gray-900 text-base">
                {selectedMoveItem.item.name}
              </div>
              <div className="text-sm text-gray-600 mt-1">
                Needed:{' '}
                <span className="font-medium">{selectedMoveItem.item.requestAmount}</span>{' '}
                {selectedMoveItem.item.unit}
              </div>
            </div>
          </div>

          {/* Vendor Selection */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2.5">
              Vendor
            </label>
            <div className="flex items-center gap-2">
              <Select
                value={selectedVendorId?.toString() || ''}
                onValueChange={handleVendorChange}
              >
                <SelectTrigger className="flex-1 h-10 border-gray-300 focus:border-blue-400 focus:ring-blue-400">
                  <SelectValue placeholder="Choose a vendor" />
                </SelectTrigger>
                <SelectContent>
                  {vendorsLoading ? (
                    <div className="p-4 text-center text-sm text-gray-500">
                      Loading vendors...
                    </div>
                  ) : vendors.length === 0 ? (
                    <div className="p-4 text-center text-sm text-gray-500">
                      No vendors available
                    </div>
                  ) : (
                    vendors.map((vendor) => (
                      <SelectItem key={vendor.id} value={vendor.id.toString()}>
                        {vendor.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              <Button
                size="sm"
                variant="outline"
                className="gap-2 border-gray-300 hover:bg-gray-50"
              >
                <Plus className="size-4" />
              </Button>
            </div>
          </div>

          {/* Quantity and Price */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2.5">
                Given Quantity
              </label>
              <FormattedNumberInput
                value={givenAmount}
                onChange={handleGivenAmountChange}
                placeholder="0"
                className="w-full h-10 border-gray-300 focus:border-blue-400 focus:ring-blue-400"
                allowDecimals={true}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2.5">
                Unit Price 
              </label>
              <FormattedNumberInput
                value={unitPrice}
                onChange={handleUnitPriceChange}
                placeholder="0"
                className="w-full h-10 border-gray-300 focus:border-blue-400 focus:ring-blue-400"
                allowDecimals={true}
              />
            </div>
          </div>

          {/* Total Price */}
          <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/50 rounded-xl">
            <span className="text-sm font-semibold text-gray-700">Total Price</span>
            <span className="text-xl font-bold text-blue-700">
              {formattedTotalPrice}
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-2 border-t border-gray-200">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={moving}
              className="px-6 border-gray-300 hover:bg-gray-50"
            >
              Cancel
            </Button>
            <Button
              onClick={onConfirm}
              disabled={isConfirmDisabled}
              className="px-6 bg-[#635bff] hover:bg-[#5548e6] text-white shadow-md hover:shadow-lg transition-all"
            >
              {moving ? 'Assigning...' : 'Confirm'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
});
