import { useState, useCallback, useEffect, useMemo } from "react";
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
import { currencyExchange, getBuildingBalances } from "../api/financeApi";
import type {
  CurrencyExchangeRequest,
  BuildingBalance,
} from "../api/financeApi";
import { useAppToast } from "@/components/common/toast";
import { FormattedNumberInput } from "@/components/common/formatted-number-input";

interface CurrencyConversionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  moneyTypes: Array<{ id: number; code: string }>;
  buildings: Array<{ id: number; name: string }>;
  onSuccess?: () => void;
  initialData?: {
    buildingId?: number | null;
    moneyTypeId?: number | null;
    amount?: string;
  } | null;
}

export const CurrencyConversionDialog = ({
  open,
  onOpenChange,
  moneyTypes,
  buildings,
  onSuccess,
  initialData,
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
  const [buildingBalances, setBuildingBalances] =
    useState<BuildingBalance | null>(null);
  const [loadingBalances, setLoadingBalances] = useState(false);

  const availableFromBalance = useMemo(() => {
    if (!buildingBalances || !fromMoneyTypeId) return 0;
    const fromCode = moneyTypes.find((m) => m.id === fromMoneyTypeId)?.code;
    const balanceItem = buildingBalances.balanceItems.find(
      (item) =>
        item.id === fromMoneyTypeId ||
        (fromCode && item.code.toUpperCase() === fromCode.toUpperCase()),
    );
    return balanceItem?.amount || 0;
  }, [buildingBalances, fromMoneyTypeId, moneyTypes]);

  const hasFromAmountError = useMemo(() => {
    if (fromAmount === null || fromAmount <= 0) return false;
    return fromAmount > availableFromBalance + 0.01;
  }, [fromAmount, availableFromBalance]);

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
      fromCode === "UZS" ||
      fromCode === "SO'M" ||
      fromCode === "SUM" ||
      fromCode === "BANK";
    const isToUzs =
      toCode === "UZS" ||
      toCode === "SO'M" ||
      toCode === "SUM" ||
      toCode === "BANK";

    return (isFromUsd && isToUzs) || (isFromUzs && isToUsd);
  }, [fromMoneyTypeId, toMoneyTypeId, moneyTypes]);

  // Dialog ochilganda default qiymatlarni o'rnatish
  useEffect(() => {
    if (open) {
      if (initialData) {
        setBuildingId(initialData.buildingId || null);
        setFromMoneyTypeId(initialData.moneyTypeId || null);
        const amount = initialData.amount ? Number(initialData.amount) : null;
        setFromAmount(amount);

        let initialToMoneyTypeId: number | null = null;

        // Default to USD if from is UZS, or UZS if from is USD
        if (initialData.moneyTypeId === usdMoneyType?.id) {
          initialToMoneyTypeId = uzsMoneyType?.id || null;
        } else {
          initialToMoneyTypeId = usdMoneyType?.id || null;
        }
        setToMoneyTypeId(initialToMoneyTypeId);

        // Auto calculate toAmount using the default rate
        if (amount && initialData.moneyTypeId && initialToMoneyTypeId) {
          const fromCode = moneyTypes
            .find((m) => m.id === initialData.moneyTypeId)
            ?.code.toUpperCase();
          const toCode = moneyTypes
            .find((m) => m.id === initialToMoneyTypeId)
            ?.code.toUpperCase();

          const isToUzs =
            toCode === "UZS" ||
            toCode === "SO'M" ||
            toCode === "SUM" ||
            toCode === "BANK";
          const isFromUzs =
            fromCode === "UZS" ||
            fromCode === "SO'M" ||
            fromCode === "SUM" ||
            fromCode === "BANK";

          let calculatedAmount = amount;
          if (fromCode === "USD" && isToUzs) {
            calculatedAmount = amount * 12500;
          } else if (isFromUzs && toCode === "USD") {
            calculatedAmount = amount / 12500;
          }

          setToAmount(calculatedAmount);
        } else {
          setToAmount(null);
        }
      } else {
        if (usdMoneyType) {
          setFromMoneyTypeId(usdMoneyType.id);
        }
        if (uzsMoneyType) {
          setToMoneyTypeId(uzsMoneyType.id);
        }
        setFromAmount(null);
        setBuildingId(null);
        setToAmount(null);
      }
      setHasToAmountError(false);
      setCurrentRate(12500);
    } else {
      setFromAmount(null);
      setToAmount(null);
      setBuildingId(null);
      setFromMoneyTypeId(null);
      setToMoneyTypeId(null);
      setCurrentRate(12500);
      setHasToAmountError(false);
      setBuildingBalances(null);
    }
  }, [open, usdMoneyType, uzsMoneyType, moneyTypes, initialData]);

  // Fetch balances when building is selected
  useEffect(() => {
    if (open && buildingId) {
      setLoadingBalances(true);
      getBuildingBalances(buildingId)
        .then((data) => setBuildingBalances(data))
        .catch((err) => console.error("Failed to fetch building balances", err))
        .finally(() => setLoadingBalances(false));
    }
  }, [open, buildingId]);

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

      const isToUzs =
        toCode === "UZS" ||
        toCode === "SO'M" ||
        toCode === "SUM" ||
        toCode === "BANK";
      const isFromUzs =
        fromCode === "UZS" ||
        fromCode === "SO'M" ||
        fromCode === "SUM" ||
        fromCode === "BANK";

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

  const handleToAmountChange = useCallback((value: number | null) => {
    setToAmount(value);

    if (!value) {
      setHasToAmountError(false);
      return;
    }

    setHasToAmountError(false);
  }, []);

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

          {/* Balances Display */}
          {buildingId && (
            <div className="flex gap-3 overflow-x-auto hide-scrollbar py-2 -mx-1 px-1">
              {loadingBalances ? (
                <div className="flex items-center justify-center py-2 w-full text-gray-400">
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  <span className="text-sm">Баланс юкланмоқда...</span>
                </div>
              ) : buildingBalances?.balanceItems &&
                buildingBalances.balanceItems.length > 0 ? (
                buildingBalances.balanceItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex-1 min-w-[100px] bg-white border border-gray-200 rounded-lg py-2 px-3 flex flex-col items-center justify-center shadow-sm"
                  >
                    <span className="text-[11px] font-medium text-gray-500 mb-0.5 uppercase tracking-wide">
                      {item.code}
                    </span>
                    <span className="text-sm font-semibold text-gray-900 whitespace-nowrap">
                      {item.amount.toLocaleString("uz-UZ", {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-sm text-gray-500 py-2 w-full text-center bg-gray-50 rounded-lg border border-gray-200 border-dashed">
                  Баланс топилмади
                </div>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label>Жорий курс: 1 USD =</Label>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                value={currentRate}
                onChange={(e) => {
                  const newRate = parseFloat(e.target.value) || 0;
                  setCurrentRate(newRate);
                  // Recalculate toAmount based on fromAmount when rate changes
                  if (fromAmount !== null) {
                    const fromCode = moneyTypes
                      .find((m) => m.id === fromMoneyTypeId)
                      ?.code.toUpperCase();
                    const toCode = moneyTypes
                      .find((m) => m.id === toMoneyTypeId)
                      ?.code.toUpperCase();
                    const isToUzs =
                      toCode === "UZS" ||
                      toCode === "SO'M" ||
                      toCode === "SUM" ||
                      toCode === "BANK";
                    const isFromUzs =
                      fromCode === "UZS" ||
                      fromCode === "SO'M" ||
                      fromCode === "SUM" ||
                      fromCode === "BANK";

                    let newToAmount = fromAmount;
                    if (fromCode === "USD" && isToUzs) {
                      newToAmount = fromAmount * newRate;
                    } else if (isFromUzs && toCode === "USD") {
                      if (newRate > 0) newToAmount = fromAmount / newRate;
                    }
                    setToAmount(newToAmount);
                    setHasToAmountError(false);
                  }
                }}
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
                миқдори <span className="text-red-500">*</span>
              </Label>
              <FormattedNumberInput
                value={fromAmount}
                // BU YERDA O'ZGARISH: maxsus hendlerni ulaymiz
                onChange={handleFromAmountChange}
                placeholder="0.00"
                allowDecimals={true}
                emptyWhenZero={true}
                inputProps={{
                  id: "fromAmount",
                  className: hasFromAmountError
                    ? "border-red-500 focus-visible:ring-red-500"
                    : "",
                }}
              />
              {hasFromAmountError && (
                <p className="text-xs text-red-500 mt-1">
                  Маблағ етарли эмас (Мавжуд:{" "}
                  {availableFromBalance.toLocaleString("uz-UZ", {
                    maximumFractionDigits: 2,
                  })}{" "}
                  {moneyTypes.find((m) => m.id === fromMoneyTypeId)?.code})
                </p>
              )}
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
                  const newToMoneyTypeId = Number(value);
                  setToMoneyTypeId(newToMoneyTypeId);
                  setHasToAmountError(false);

                  if (fromAmount !== null) {
                    const fromCode = moneyTypes
                      .find((m) => m.id === fromMoneyTypeId)
                      ?.code.toUpperCase();
                    const toCode = moneyTypes
                      .find((m) => m.id === newToMoneyTypeId)
                      ?.code.toUpperCase();

                    const isToUzs =
                      toCode === "UZS" ||
                      toCode === "SO'M" ||
                      toCode === "SUM" ||
                      toCode === "BANK";
                    const isFromUzs =
                      fromCode === "UZS" ||
                      fromCode === "SO'M" ||
                      fromCode === "SUM" ||
                      fromCode === "BANK";

                    let calculatedAmount = fromAmount;

                    if (fromCode === "USD" && isToUzs) {
                      calculatedAmount = fromAmount * currentRate;
                    } else if (isFromUzs && toCode === "USD") {
                      if (currentRate > 0)
                        calculatedAmount = fromAmount / currentRate;
                      else calculatedAmount = 0;
                    }

                    setToAmount(calculatedAmount);
                  } else {
                    setToAmount(null);
                  }
                }}
              >
                <SelectTrigger id="toMoneyType" className="w-[200px]">
                  <SelectValue placeholder="Валюта" />
                </SelectTrigger>
                <SelectContent>
                  {moneyTypes.map((money) => (
                    <SelectItem
                      key={money.id}
                      value={money.id.toString()}
                      disabled={money.id === fromMoneyTypeId}
                    >
                      {money.code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="toAmount">
                {moneyTypes.find((m) => m.id === toMoneyTypeId)?.code || "To"}{" "}
                миқдори <span className="text-red-500">*</span>
              </Label>
              <FormattedNumberInput
                value={toAmount}
                onChange={handleToAmountChange}
                placeholder="0.00"
                allowDecimals={true}
                emptyWhenZero={true}
                inputProps={{
                  id: "toAmount",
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
              hasToAmountError ||
              hasFromAmountError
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
