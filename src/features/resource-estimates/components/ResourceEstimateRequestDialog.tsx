import { memo, useState, useCallback, useMemo, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { FormattedNumberInput } from '@/components/common/inputs/FormattedNumberInput';
import { api } from '@/shared/lib/axios';
import { useAppToast } from '@/components/common/Toast';

interface ResourceEstimateRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedIds: number[];
  resources: Array<{
    id: number | string;
    resourceTypeId: number;
    amount: number;
    name?: string;
    code?: string;
  }>;
  buildings: Array<{ id: number; name: string }>;
  title: string;
  onSuccess: () => void;
}

const getTodayDate = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const ResourceEstimateRequestDialog =
  memo<ResourceEstimateRequestDialogProps>(
    ({
      open,
      onOpenChange,
      selectedIds,
      resources,
      buildings,
      title,
      onSuccess,
    }) => {
      const [requestSource, setRequestSource] = useState<string>('');
      const [requestNote, setRequestNote] = useState<string>('');
      const [requestDate, setRequestDate] = useState<string>(getTodayDate());
      const [requestQty, setRequestQty] = useState<Record<number, number>>({});
      const [requestLoading, setRequestLoading] = useState(false);
      const [requestError, setRequestError] = useState<string | null>(null);
      const [requestItems, setRequestItems] = useState<any[]>([]);
      const [submitLoading, setSubmitLoading] = useState(false);
      const toast = useAppToast();

      // Initialize request quantities from selected resources
      const initialQty = useMemo(() => {
        const qty: Record<number, number> = {};
        resources
          .filter((item: any) => selectedIds.includes(Number(item.id)))
          .forEach((item: any) => {
            const resourceTypeId = Number(item.resourceTypeId);
            if (resourceTypeId) {
              const amount = Number(item.amount) || 0;
              qty[resourceTypeId] = amount;
            }
          });
        return qty;
      }, [resources, selectedIds]);

      // handleOpen funksiyasi endi useEffect ichida to'g'ridan-to'g'ri ishlatilmoqda
      // const handleOpen = useCallback(() => { ... }, [buildings, initialQty, resources, selectedIds]);

      const handleClose = useCallback(() => {
        if (!open) {
          setRequestItems([]);
          setRequestQty({});
          setRequestError(null);
          setRequestNote('');
          setRequestLoading(false);
          setSubmitLoading(false);
        }
      }, [open]);

      const loadRequestItems = useCallback(async () => {
        // Tanlangan resource'larni topish - id yoki resourceTypeId bo'yicha
        const selectedResources = resources.filter((item: any) => {
          const itemId = Number(item.id);
          const itemResourceTypeId = Number(item.resourceTypeId);
          return (
            selectedIds.includes(itemId) ||
            selectedIds.includes(itemResourceTypeId)
          );
        });

        if (!selectedResources.length) {
          // Agar tanlangan resource'lar bo'lmasa, handleOpen da qo'shilgan materiallarni saqlash
          setRequestQty(initialQty);
          setRequestError(null);
          setRequestLoading(false);
          return;
        }

        const ids = selectedResources
          .map((item: any) => Number(item.resourceTypeId))
          .filter((id: number) => !!id);

        if (!ids.length) {
          // Agar resourceTypeId bo'lmasa, to'g'ridan-to'g'ri resources dan foydalanish
          const fallbackItems = selectedResources.map((item: any) => ({
            id: item.resourceTypeId || item.id,
            resourceTypeId: item.resourceTypeId || item.id,
            name: item.name,
            code: item.code,
            unit: item.unit || item.unitCode || '',
            available: item.amount || 0,
            materialType: item.name,
            resourceTypeName: item.name,
            resourceCode: item.code,
          }));
          setRequestItems(fallbackItems);
          setRequestQty(initialQty);
          setRequestError(null);
          setRequestLoading(false);
          return;
        }

        // Fallback items - agar API bo'sh qaytsa yoki xato bo'lsa ishlatiladi
        const fallbackItems = selectedResources.map((item: any) => ({
          id: item.resourceTypeId || item.id,
          resourceTypeId: item.resourceTypeId || item.id,
          name: item.name,
          code: item.code,
          unit: item.unit || item.unitCode || '',
          available: item.amount || 0,
          materialType: item.name,
          resourceTypeName: item.name,
          resourceCode: item.code,
        }));

        try {
          setRequestLoading(true);
          setRequestError(null);
          const qs = ids.map((id: number) => `resourceTypeIds=${id}`).join('&');
          const res = await api.get(`/resources/all/selections?${qs}`);
          const list = res?.data?.data ?? res?.data ?? [];
          const items = Array.isArray(list) ? list : [];

          // Agar API muvaffaqiyatli bo'lsa va ma'lumot qaytsa, API dan kelgan ma'lumotlarni ishlatish
          // Aks holda fallback items (tanlangan materiallar) saqlanadi
          if (items.length > 0) {
            setRequestItems(items);
          } else {
            // API bo'sh qaytsa, fallback items (tanlangan materiallar) saqlanadi
            setRequestItems(fallbackItems);
          }

          const mergedQty: Record<number, number> = { ...initialQty };
          const finalItems = items.length > 0 ? items : fallbackItems;

          finalItems.forEach((item: any) => {
            const key = Number(
              item.id ?? item.resourceTypeId ?? item.resourceId ?? 0
            );
            if (!(key in mergedQty)) {
              mergedQty[key] = 0;
            }
          });
          setRequestQty(mergedQty);
        } catch (e: any) {
          // Xato bo'lsa ham, fallback sifatida selectedResources dan foydalanish
          setRequestItems(fallbackItems);
          setRequestQty(initialQty);
        } finally {
          setRequestLoading(false);
        }
      }, [resources, selectedIds, initialQty]);

      // Validation: Check if all required fields are filled
      const isFormValid = useMemo(() => {
        // Check if source is selected
        if (!requestSource) return false;

        // Check if there are any items
        if (requestItems.length === 0) return false;

        // Check if ALL items have quantity > 0
        const allItemsHaveQuantity = requestItems.every((item) => {
          const key = Number(
            item.id ?? item.resourceTypeId ?? item.resourceId ?? 0
          );
          const qty = requestQty[key] || 0;
          return qty > 0;
        });

        return allItemsHaveQuantity;
      }, [requestSource, requestItems, requestQty]);

      const handleSubmit = useCallback(async () => {
        try {
          setSubmitLoading(true);
          const sourceItems =
            requestItems.length > 0
              ? requestItems
              : resources.filter((item: any) =>
                  selectedIds.includes(Number(item.id))
                );

          const items = sourceItems
            .map((item: any) => {
              const key = Number(
                item.id ?? item.resourceTypeId ?? item.resourceId ?? 0
              );
              const amount = Number(requestQty[key] ?? 0);
              const resourceTypeId = Number(
                item.resourceTypeId ?? item.id ?? 0
              );
              return amount > 0 && resourceTypeId
                ? { resourceTypeId, amount }
                : null;
            })
            .filter(Boolean) as Array<{
            resourceTypeId: number;
            amount: number;
          }>;

          const payload = {
            type: 'REQUEST_MATERIAL' as const,
            sub: {
              sourceId: Number(requestSource) || 0,
              date: requestDate || undefined,
              comment: requestNote ?? '',
              items,
            },
          };

          await api.post('/requisitions', payload);
          toast.success('Муваффақиятли', 'Заявка юборилди');
          onOpenChange(false);
          onSuccess();
        } catch (e: any) {
          setRequestError(
            e?.response?.data?.message || e.message || 'Юборишда хатолик'
          );
        } finally {
          setSubmitLoading(false);
        }
      }, [
        requestItems,
        resources,
        selectedIds,
        requestQty,
        requestSource,
        requestDate,
        requestNote,
        onOpenChange,
        onSuccess,
      ]);

      // Dialog ochilganda handleOpen ni chaqirish
      useEffect(() => {
        if (open) {
          setRequestSource(buildings?.[0]?.id ? String(buildings[0].id) : '');
          setRequestQty(initialQty);
          setRequestError(null);
          setRequestLoading(false);
          setRequestDate(getTodayDate());
          setRequestNote('');

          // Dialog ochilganda darhol tanlangan materiallarni ko'rsatish
          if (selectedIds.length > 0 && resources.length > 0) {
            const selectedResources = resources.filter((item: any) => {
              const itemId = Number(item.id);
              const itemResourceTypeId = Number(item.resourceTypeId);
              return (
                selectedIds.includes(itemId) ||
                selectedIds.includes(itemResourceTypeId)
              );
            });

            if (selectedResources.length > 0) {
              const immediateItems = selectedResources.map((item: any) => ({
                id: item.resourceTypeId || item.id,
                resourceTypeId: item.resourceTypeId || item.id,
                name: item.name,
                code: item.code,
                unit: item.unit || item.unitCode || '',
                available: item.amount || 0,
                materialType: item.name,
                resourceTypeName: item.name,
                resourceCode: item.code,
              }));
              setRequestItems(immediateItems);

              // loadRequestItems ni chaqirish
              const timer = setTimeout(() => {
                loadRequestItems();
              }, 0);
              return () => clearTimeout(timer);
            } else {
              setRequestItems([]);
            }
          } else {
            setRequestItems([]);
          }
        }
      }, [
        open,
        selectedIds,
        resources,
        buildings,
        initialQty,
        loadRequestItems,
      ]);

      return (
        <AlertDialog
          open={open}
          onOpenChange={(isOpen) => {
            if (!isOpen) {
              handleClose();
            }
            onOpenChange(isOpen);
          }}
        >
          <AlertDialogContent className="max-w-3xl overflow-y-auto max-h-[80vh]">
            <AlertDialogHeader>
              <AlertDialogTitle>{title}</AlertDialogTitle>
              <AlertDialogDescription>
                Танланган ресурслар учун сўралган миқдорларни киритинг.
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <label className="text-sm font-medium">Манба</label>
                <Select value={requestSource} onValueChange={setRequestSource}>
                  <SelectTrigger className="w-60">
                    <SelectValue placeholder="Манба танланг" />
                  </SelectTrigger>
                  <SelectContent>
                    {buildings?.map((item: any) => (
                      <SelectItem key={item.id} value={item.id.toString()}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium">
                  Кутилаётган етказиб бериш санаси
                </label>
                <Input
                  type="date"
                  value={requestDate}
                  onChange={(e) => setRequestDate(e.target.value)}
                  min={getTodayDate()}
                  className="mt-2 w-60"
                />
              </div>
            </div>

            <div className="mt-4 rounded-lg border overflow-hidden">
              <div className="max-h-[400px] overflow-y-auto">
                <table className="min-w-full table-auto text-sm">
                  <thead className="bg-gray-50 sticky top-0 z-10">
                    <tr>
                      <th className="px-4 py-2 text-left">Ресурс</th>
                      <th className="px-4 py-2 text-center">Бирлик</th>
                      <th className="px-4 py-2 text-center">Мавжуд миқдор</th>
                      <th className="px-4 py-2 text-center">
                        Сўралаётган миқдор
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {requestLoading && (
                      <tr>
                        <td
                          className="px-4 py-6 text-center text-gray-500"
                          colSpan={4}
                        >
                          Юкланмоқда...
                        </td>
                      </tr>
                    )}
                    {requestError && !requestLoading && (
                      <tr>
                        <td
                          className="px-4 py-6 text-center text-red-600"
                          colSpan={4}
                        >
                          {requestError}
                        </td>
                      </tr>
                    )}
                    {!requestLoading &&
                      !requestError &&
                      (requestItems.length > 0 ? (
                        requestItems.map((item: any) => {
                          const key = Number(
                            item.id ??
                              item.resourceTypeId ??
                              item.resourceId ??
                              0
                          );
                          const name =
                            item.materialType ||
                            item.name ||
                            item.resourceTypeName ||
                            '—';
                          const unit = item.unit || item.unitCode || '';
                          const code = item.code || item.resourceCode || '';
                          const available = item.available ?? item.amount ?? 0;

                          // Slice name if too long (max 40 characters)
                          const displayName =
                            name.length > 40 ? `${name.slice(0, 40)}...` : name;

                          return (
                            <tr key={`${key}-${code}`} className="border-t">
                              <td className="px-4 py-3">
                                <div className="font-medium" title={name}>
                                  {displayName}
                                </div>
                                <div className="text-xs text-gray-500">
                                  {code}
                                </div>
                              </td>
                              <td className="px-4 py-3 text-center">{unit}</td>
                              <td className="px-4 py-3 text-center tabular-nums">
                                {available.toLocaleString('en-US', {
                                  minimumFractionDigits: 0,
                                  maximumFractionDigits: 3,
                                })}
                              </td>
                              <td className="px-4 py-3 text-center">
                                <FormattedNumberInput
                                  value={requestQty[key] || 0}
                                  onChange={(value) => {
                                    setRequestQty((prev) => ({
                                      ...prev,
                                      [key]: value,
                                    }));
                                  }}
                                  placeholder="Миқдор"
                                  className="h-9 w-32 mx-auto text-right"
                                  allowDecimals={true}
                                  emptyWhenZero={true}
                                />
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td
                            className="px-4 py-6 text-center text-gray-500"
                            colSpan={4}
                          >
                            Ресурс танланмаган
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-4">
              <label className="text-sm font-medium">Изоҳ</label>
              <textarea
                value={requestNote}
                onChange={(e) => setRequestNote(e.target.value)}
                placeholder="Сўров учун қўшимча маълумот киритинг..."
                className="mt-2 w-full h-20 border rounded-md px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-gray-300"
              />
            </div>

            <AlertDialogFooter className="mt-4">
              <AlertDialogCancel>Бекор қилиш</AlertDialogCancel>
              <Button
                onClick={handleSubmit}
                disabled={
                  !isFormValid || submitLoading || selectedIds.length === 0
                }
                className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white"
              >
                {submitLoading ? 'Юкланмоқда...' : 'Юбориш'}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      );
    }
  );
ResourceEstimateRequestDialog.displayName = 'ResourceEstimateRequestDialog';
