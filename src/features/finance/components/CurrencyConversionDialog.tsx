import { useState, useCallback, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowUpDown, Loader2, Info } from "lucide-react";
import { currencyExchange } from "../api/financeApi";
import type { CurrencyExchangeRequest } from "../api/financeApi";
import { useAppToast } from "@/components/common/Toast";
import { FormattedNumberInput } from "@/components/common/inputs/FormattedNumberInput";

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
  const [toAmount, setToAmount] = useState<number | null>(null);
  const [buildingId, setBuildingId] = useState<number | null>(null);
  const [hasToAmountError, setHasToAmountError] = useState(false);

  // USD va UZS money type'larini topish
  const usdMoneyType = moneyTypes.find((m) => m.code.toUpperCase() === "USD");
  const uzsMoneyType = moneyTypes.find(
    (m) =>
      m.code.toUpperCase() === "UZS" ||
      m.code.toUpperCase() === "SO'M" ||
      m.code.toUpperCase() === "SUM",
  );

  // USD/UZS almashinuv ekanligini tekshirish
  const isUsdUzsConversion = useCallback(() => {
    if (!fromMoneyTypeId || !toMoneyTypeId) return false;

    const fromCode = moneyTypes
      .find((m) => m.id === fromMoneyTypeId)
      ?.code.toUpperCase();
    const toCode = moneyTypes
      .find((m) => m.id === toMoneyTypeId)
      ?.code.toUpperCase();

    const isFromUsd = fromCode === "USD";
    const isToUsd = toCode === "USD";
    const isFromUzs =
      fromCode === "UZS" || fromCode === "SO'M" || fromCode === "SUM";
    const isToUzs = toCode === "UZS" || toCode === "SO'M" || toCode === "SUM";

    return (isFromUsd && isToUzs) || (isFromUzs && isToUsd);
  }, [fromMoneyTypeId, toMoneyTypeId, moneyTypes]);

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
      setToAmount(null);
      setBuildingId(null);
      setHasToAmountError(false);
    }
  }, [open, usdMoneyType, uzsMoneyType]);

  // Switch button bosilganda pul turlarini almashtirish
  const handleSwitch = useCallback(() => {
    const tempFromId = fromMoneyTypeId;
    const tempFromAmount = fromAmount;

    setFromMoneyTypeId(toMoneyTypeId);
    setToMoneyTypeId(tempFromId);
    setFromAmount(toAmount);
    setToAmount(tempFromAmount);
    setHasToAmountError(false);
  }, [fromMoneyTypeId, toMoneyTypeId, fromAmount, toAmount]);

  // Maksimum "Ga miqdor" ni hisoblash
  const getMaxToAmount = useCallback(() => {
    if (!fromAmount || fromAmount <= 0) return 0;

    if (isUsdUzsConversion()) {
      const fromCode = moneyTypes
        .find((m) => m.id === fromMoneyTypeId)
        ?.code.toUpperCase();
      const isFromUsd = fromCode === "USD";

      if (isFromUsd) {
        // USD → UZS
        return fromAmount * currentRate;
      } else {
        // UZS → USD
        return fromAmount / currentRate;
      }
    } else {
      // Boshqa valyutalar uchun Dan miqdor = maksimum Ga miqdor
      return fromAmount;
    }
  }, [
    fromAmount,
    currentRate,
    fromMoneyTypeId,
    toMoneyTypeId,
    moneyTypes,
    isUsdUzsConversion,
  ]);

  // YANGI: "Dan miqdor" o'zgarganda "Ga miqdor"ni avtomatik hisoblash
  const handleFromAmountChange = useCallback(
    (value: number | null) => {
      setFromAmount(value);

      if (!value) {
        setToAmount(null);
        setHasToAmountError(false);
        return;
      }

      // Valyuta kodlarini aniqlash
      const fromCode = moneyTypes
        .find((m) => m.id === fromMoneyTypeId)
        ?.code.toUpperCase();
      const toCode = moneyTypes
        .find((m) => m.id === toMoneyTypeId)
        ?.code.toUpperCase();

      const isToUzs = toCode === "UZS" || toCode === "SO'M" || toCode === "SUM";
      const isFromUzs =
        fromCode === "UZS" || fromCode === "SO'M" || fromCode === "SUM";

      let calculatedAmount = value;

      // MANTIQ:
      if (fromCode === "USD" && isToUzs) {
        // USD -> UZS (Ko'paytirish)
        calculatedAmount = value * currentRate;
      } else if (isFromUzs && toCode === "USD") {
        // UZS -> USD (Bo'lish)
        calculatedAmount = value / currentRate;
      } else {
        // Bank, Naqd va boshqa bir xil valyutalar yoki boshqa kombinatsiyalar -> 1 ga 1
        calculatedAmount = value;
      }

      // Natijani yozish (foydalanuvchi keyin o'zgartira oladi)
      setToAmount(calculatedAmount);
      setHasToAmountError(false); // Avto hisoblanganda odatda xato bo'lmaydi
    },
    [fromMoneyTypeId, toMoneyTypeId, moneyTypes, currentRate],
  );

  // Qo'shimcha xarajat
  const additionalExpense = useCallback(() => {
    const maxAmount = getMaxToAmount();
    if (!toAmount || toAmount <= 0 || maxAmount <= 0) return 0;
    return maxAmount - toAmount;
  }, [toAmount, getMaxToAmount]);

  const handleConvert = useCallback(async () => {
    if (!fromMoneyTypeId || !toMoneyTypeId || !buildingId) {
      toast.error("Хатолик", "Барча майдонларни тўлдиринг");
      return;
    }

    const amount = fromAmount || 0;
    const exchangeAmount = toAmount || 0;

    if (amount <= 0) {
      const fromMoneyType = moneyTypes.find((m) => m.id === fromMoneyTypeId);
      toast.error(
        "Хатолик",
        `${fromMoneyType?.code || "From"} миқдори 0 дан катта бўлиши керак`,
      );
      return;
    }

    if (exchangeAmount <= 0) {
      const toMoneyType = moneyTypes.find((m) => m.id === toMoneyTypeId);
      toast.error(
        "Хатолик",
        `${toMoneyType?.code || "To"} миқдори 0 дан катта бўлиши керак`,
      );
      return;
    }

    setLoading(true);
    try {
      const requestData: CurrencyExchangeRequest = {
        fromMoneyTypeId,
        toMoneyTypeId,
        amount,
        toAmount: exchangeAmount,
        buildingId,
      };

      await currencyExchange(requestData);
      toast.success(
        "Муваффақиятли",
        "Валюта конвертацияси муваффақиятли амалга оширилди",
      );
      onOpenChange(false);
      if (onSuccess) {
        onSuccess();
      }
    } catch (error: any) {
      const errorMessage =
        error?.response?.data?.message ||
        error.message ||
        "Конвертацияда хатолик юз берди";
      toast.error("Хатолик", errorMessage);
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

  const handleToAmountChange = useCallback(
    (value: number | null) => {
      if (!value) {
        setToAmount(null);
        setHasToAmountError(false);
        return;
      }

      // User o'zi o'zgartirganda limitdan oshib ketmaganini tekshirish
      const maxAmount = getMaxToAmount();
      // Kichik xatolik (floating point) uchun epsilon qo'shish mumkin,
      // lekin hozircha qat'iy tekshiramiz.
      if (maxAmount > 0 && value > maxAmount + 0.01) {
        setHasToAmountError(true);
        // Toast shart emas, qizil rang yetarli bo'lishi mumkin,
        // lekin ogohlantirish qoldiramiz
        toast.error(
          "Хатолик",
          `Миқдор ${maxAmount.toLocaleString("uz-UZ", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })} дан ошмаслиги керак`,
        );
      } else {
        setHasToAmountError(false);
      }

      setToAmount(value);
    },
    [getMaxToAmount, toast],
  );

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Валюта конвертацияси</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Building Selection */}
          <div className="space-y-2">
            <Label htmlFor="building">
              Объект <span className="text-red-500">*</span>
            </Label>
            <Select
              value={buildingId?.toString() || ""}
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

          {/* From: Валюта ва Миқдор */}
          <div className="grid grid-cols-[200px,1fr] gap-3">
            <div className="space-y-2">
              <Label htmlFor="fromMoneyType">
                Дан валюта <span className="text-red-500">*</span>
              </Label>
              <Select
                value={fromMoneyTypeId?.toString() || ""}
                onValueChange={(value) => {
                  setFromMoneyTypeId(Number(value));
                  setFromAmount(null);
                  setToAmount(null);
                  setHasToAmountError(false);
                }}
              >
                <SelectTrigger id="fromMoneyType" className="w-[200px]">
                  <SelectValue placeholder="Валюта" />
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

            <div className="space-y-2">
              <Label htmlFor="fromAmount">
                {moneyTypes.find((m) => m.id === fromMoneyTypeId)?.code ||
                  "From"}{" "}
                миқдори
              </Label>
              <FormattedNumberInput
                value={fromAmount}
                // BU YERDA O'ZGARISH: maxsus hendlerni ulaymiz
                onChange={handleFromAmountChange}
                placeholder="0.00"
                allowDecimals={true}
                emptyWhenZero={true}
                inputProps={{ id: "fromAmount" }}
              />
            </div>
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

          {/* To: Валюта ва Миқдор */}
          <div className="grid grid-cols-[200px,1fr] gap-3">
            <div className="space-y-2">
              <Label htmlFor="toMoneyType">
                Га валюта <span className="text-red-500">*</span>
              </Label>
              <Select
                value={toMoneyTypeId?.toString() || ""}
                onValueChange={(value) => {
                  setToMoneyTypeId(Number(value));
                  setToAmount(null);
                  setHasToAmountError(false);
                }}
              >
                <SelectTrigger id="toMoneyType" className="w-[200px]">
                  <SelectValue placeholder="Валюта" />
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

            <div className="space-y-2">
              <Label htmlFor="toAmount">
                {moneyTypes.find((m) => m.id === toMoneyTypeId)?.code || "To"}{" "}
                миқдори
              </Label>
              <FormattedNumberInput
                value={toAmount}
                onChange={handleToAmountChange}
                placeholder="0.00"
                allowDecimals={true}
                emptyWhenZero={true}
                inputProps={{
                  id: "toAmount",
                  // Xatolik bo'lsa qizil hoshiya
                  className: hasToAmountError
                    ? "border-red-500 focus-visible:ring-red-500"
                    : "",
                }}
              />
            </div>
          </div>

          {/* Qo'shimcha xarajat info */}
          {fromAmount &&
            fromAmount > 0 &&
            toAmount &&
            toAmount > 0 &&
            !hasToAmountError && (
              <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <Info className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1 text-sm">
                  <p className="font-medium text-blue-900 mb-1">
                    Қўшимча харажат
                  </p>
                  <p className="text-blue-700">
                    {additionalExpense().toLocaleString("uz-UZ", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{" "}
                    {moneyTypes.find((m) => m.id === toMoneyTypeId)?.code || ""}
                  </p>
                </div>
              </div>
            )}

          {/* Xatolik xabari - input ostida */}
          {hasToAmountError && (
            <p className="text-sm text-red-500">
              Миқдор рухsat etilganidan oshib ketdi
            </p>
          )}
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
              loading ||
              !fromMoneyTypeId ||
              !toMoneyTypeId ||
              !buildingId ||
              !fromAmount ||
              !toAmount ||
              hasToAmountError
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
