import { useState, useCallback, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ArrowUpDown, Loader2 } from 'lucide-react';
import { currencyExchange } from '../api/financeApi';
import type { CurrencyExchangeRequest } from '../api/financeApi';
import { useAppToast } from '@/components/common/Toast';
import { FormattedNumberInput } from '@/components/common/inputs/FormattedNumberInput';

interface CurrencyConversionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  moneyTypes: Array<{ id: number; code: string }>;
  buildings: Array<{ id: number; name: string }>;
  onSuccess?: () => void;
}

export const CurrencyConversionDialog = ({
  open,
  onOpenChange,
  moneyTypes,
  buildings,
  onSuccess,
}: CurrencyConversionDialogProps) => {
  const toast = useAppToast();
  const [loading, setLoading] = useState(false);
  const [currentRate, setCurrentRate] = useState<number>(12500);
  const [fromMoneyTypeId, setFromMoneyTypeId] = useState<number | null>(null);
  const [toMoneyTypeId, setToMoneyTypeId] = useState<number | null>(null);
  const [fromAmount, setFromAmount] = useState<number | null>(null);
  const [toAmount, setToAmount] = useState<string>('');
  const [buildingId, setBuildingId] = useState<number | null>(null);

  // USD va UZS money type'larini topish
  const usdMoneyType = moneyTypes.find((m) => m.code.toUpperCase() === 'USD');
  const uzsMoneyType = moneyTypes.find(
    (m) =>
      m.code.toUpperCase() === 'UZS' ||
      m.code.toUpperCase() === "SO'M" ||
      m.code.toUpperCase() === 'SUM'
  );

  // Dialog ochilganda default qiymatlarni o'rnatish
  useEffect(() => {
    if (open) {
      if (usdMoneyType) {
        setFromMoneyTypeId(usdMoneyType.id);
      }
      if (uzsMoneyType) {
        setToMoneyTypeId(uzsMoneyType.id);
      }
      setFromAmount(null);
      setToAmount('');
      setBuildingId(null);
    }
  }, [open, usdMoneyType, uzsMoneyType]);

  // Switch button bosilganda pul turlarini almashtirish
  const handleSwitch = useCallback(() => {
    const tempFromId = fromMoneyTypeId;
    const tempToAmount = parseFloat(toAmount.replace(/[,\s]/g, '')) || 0;

    setFromMoneyTypeId(toMoneyTypeId);
    setToMoneyTypeId(tempFromId);
    setFromAmount(tempToAmount > 0 ? tempToAmount : null);
    setToAmount(
      fromAmount
        ? fromAmount.toLocaleString('uz-UZ', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })
        : '0'
    );
  }, [fromMoneyTypeId, toMoneyTypeId, fromAmount, toAmount]);

  // From miqdorini o'zgartirganda To miqdorini hisoblash
  useEffect(() => {
    if (fromMoneyTypeId && toMoneyTypeId && fromAmount && fromAmount > 0) {
      const amount = fromAmount;
      if (amount > 0) {
        // Agar fromMoneyTypeId USD va toMoneyTypeId UZS bo'lsa
        const isUsdToUzs =
          moneyTypes
            .find((m) => m.id === fromMoneyTypeId)
            ?.code.toUpperCase() === 'USD' &&
          (moneyTypes
            .find((m) => m.id === toMoneyTypeId)
            ?.code.toUpperCase() === 'UZS' ||
            moneyTypes
              .find((m) => m.id === toMoneyTypeId)
              ?.code.toUpperCase() === "SO'M" ||
            moneyTypes
              .find((m) => m.id === toMoneyTypeId)
              ?.code.toUpperCase() === 'SUM');

        // Agar toMoneyTypeId USD va fromMoneyTypeId UZS bo'lsa
        const isUzsToUsd =
          (moneyTypes
            .find((m) => m.id === fromMoneyTypeId)
            ?.code.toUpperCase() === 'UZS' ||
            moneyTypes
              .find((m) => m.id === fromMoneyTypeId)
              ?.code.toUpperCase() === "SO'M" ||
            moneyTypes
              .find((m) => m.id === fromMoneyTypeId)
              ?.code.toUpperCase() === 'SUM') &&
          moneyTypes.find((m) => m.id === toMoneyTypeId)?.code.toUpperCase() ===
            'USD';

        let calculated = 0;
        if (isUsdToUzs) {
          calculated = amount * currentRate;
        } else if (isUzsToUsd) {
          calculated = amount / currentRate;
        } else {
          // Boshqa valyutalar uchun 1:1 (yoki keyinroq kurs qo'shiladi)
          calculated = amount;
        }

        setToAmount(
          calculated.toLocaleString('uz-UZ', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })
        );
      } else {
        setToAmount('0');
      }
    } else {
      setToAmount('0');
    }
  }, [fromAmount, currentRate, fromMoneyTypeId, toMoneyTypeId, moneyTypes]);

  const handleConvert = useCallback(async () => {
    if (!fromMoneyTypeId || !toMoneyTypeId || !buildingId) {
      toast.error('Хатолик', 'Барча майдонларни тўлдиринг');
      return;
    }

    const amount = fromAmount || 0;
    const exchangeAmount = parseFloat(toAmount.replace(/[,\s]/g, '')) || 0;

    if (amount <= 0) {
      const fromMoneyType = moneyTypes.find((m) => m.id === fromMoneyTypeId);
      toast.error(
        'Хатолик',
        `${fromMoneyType?.code || 'From'} миқдори 0 дан катта бўлиши керак`
      );
      return;
    }

    if (exchangeAmount <= 0) {
      const toMoneyType = moneyTypes.find((m) => m.id === toMoneyTypeId);
      toast.error(
        'Хатолик',
        `${toMoneyType?.code || 'To'} миқдори 0 дан катта бўлиши керак`
      );
      return;
    }

    setLoading(true);
    try {
      const requestData: CurrencyExchangeRequest = {
        fromMoneyTypeId,
        toMoneyTypeId,
        amount,
        exchangeAmount: currentRate,
        buildingId,
      };

      await currencyExchange(requestData);
      toast.success(
        'Муваффақиятли',
        'Валюта конвертацияси муваффақиятли амалга оширилди'
      );
      onOpenChange(false);
      if (onSuccess) {
        onSuccess();
      }
    } catch (error: any) {
      const errorMessage =
        error?.response?.data?.message ||
        error.message ||
        'Конвертацияда хатолик юз берди';
      toast.error('Хатолик', errorMessage);
    } finally {
      setLoading(false);
    }
  }, [
    fromMoneyTypeId,
    toMoneyTypeId,
    buildingId,
    fromAmount,
    toAmount,
    moneyTypes,
    toast,
    onOpenChange,
    onSuccess,
  ]);

  const handleClose = useCallback(() => {
    if (!loading) {
      onOpenChange(false);
    }
  }, [loading, onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Валюта конвертацияси</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Building Selection - Eng yuqorida */}
          <div className="space-y-2">
            <Label htmlFor="building">
              Объект <span className="text-red-500">*</span>
            </Label>
            <Select
              value={buildingId?.toString() || ''}
              onValueChange={(value) => setBuildingId(Number(value))}
            >
              <SelectTrigger id="building">
                <SelectValue placeholder="Объектни танланг" />
              </SelectTrigger>
              <SelectContent>
                {buildings.map((building) => (
                  <SelectItem key={building.id} value={building.id.toString()}>
                    {building.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Current Exchange Rate */}
          <div className="space-y-2">
            <Label>Жорий курс: 1 USD =</Label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                value={currentRate}
                onChange={(e) =>
                  setCurrentRate(parseFloat(e.target.value) || 0)
                }
                className="flex-1"
                min="0"
                step="0.01"
              />
              <span className="text-sm text-gray-600 whitespace-nowrap">
                сўм
              </span>
            </div>
          </div>

          {/* From Money Type */}
          <div className="space-y-2">
            <Label htmlFor="fromMoneyType">
              Дан валюта <span className="text-red-500">*</span>
            </Label>
            <Select
              value={fromMoneyTypeId?.toString() || ''}
              onValueChange={(value) => {
                setFromMoneyTypeId(Number(value));
                setFromAmount(null);
                setToAmount('0');
              }}
            >
              <SelectTrigger id="fromMoneyType">
                <SelectValue placeholder="Валютани танланг" />
              </SelectTrigger>
              <SelectContent>
                {moneyTypes.map((money) => (
                  <SelectItem key={money.id} value={money.id.toString()}>
                    {money.code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* From Amount */}
          <div className="space-y-2">
            <Label htmlFor="fromAmount">
              {moneyTypes.find((m) => m.id === fromMoneyTypeId)?.code || 'From'}{' '}
              миқдори
            </Label>
            <FormattedNumberInput
              value={fromAmount}
              onChange={(value) => setFromAmount(value)}
              placeholder="0.00"
              allowDecimals={true}
              emptyWhenZero={true}
              inputProps={{ id: 'fromAmount' }}
            />
          </div>

          {/* Conversion Icon - Switch Button */}
          <div className="flex justify-center py-2">
            <button
              type="button"
              onClick={handleSwitch}
              className="p-2 bg-orange-100 rounded-full hover:bg-orange-200 transition-colors cursor-pointer"
              disabled={!fromMoneyTypeId || !toMoneyTypeId}
            >
              <ArrowUpDown className="h-6 w-6 text-orange-600" />
            </button>
          </div>

          {/* To Money Type */}
          <div className="space-y-2">
            <Label htmlFor="toMoneyType">
              Га валюта <span className="text-red-500">*</span>
            </Label>
            <Select
              value={toMoneyTypeId?.toString() || ''}
              onValueChange={(value) => {
                setToMoneyTypeId(Number(value));
                setToAmount('0');
              }}
            >
              <SelectTrigger id="toMoneyType">
                <SelectValue placeholder="Валютани танланг" />
              </SelectTrigger>
              <SelectContent>
                {moneyTypes
                  .filter((money) => money.id !== fromMoneyTypeId)
                  .map((money) => (
                    <SelectItem key={money.id} value={money.id.toString()}>
                      {money.code}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          {/* To Amount */}
          <div className="space-y-2">
            <Label htmlFor="toAmount">
              {moneyTypes.find((m) => m.id === toMoneyTypeId)?.code || 'To'}{' '}
              миқдори
            </Label>
            <Input
              id="toAmount"
              type="text"
              value={toAmount}
              readOnly
              disabled
              className="bg-gray-50"
              placeholder="0"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={loading}
          >
            Бекор қилиш
          </Button>
          <Button
            type="button"
            onClick={handleConvert}
            disabled={
              loading || !fromMoneyTypeId || !toMoneyTypeId || !buildingId
            }
            className="bg-orange-600 hover:bg-orange-700 text-white"
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Конвертация қилиш
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
