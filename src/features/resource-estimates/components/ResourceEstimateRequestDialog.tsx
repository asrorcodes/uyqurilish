import { memo, useState, useCallback, useMemo } from 'react';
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

export const ResourceEstimateRequestDialog = memo<ResourceEstimateRequestDialogProps>(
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

    const handleOpen = useCallback(() => {
      setRequestSource(buildings?.[0]?.id ? String(buildings[0].id) : '');
      setRequestQty(initialQty);
      setRequestError(null);
      setRequestLoading(false);
      setRequestDate(getTodayDate());
      setRequestNote('');
      setRequestItems([]);
    }, [buildings, initialQty]);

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
      const ids = resources
        .filter((item: any) => selectedIds.includes(Number(item.id)))
        .map((item: any) => Number(item.resourceTypeId))
        .filter((id: number) => !!id);

      if (!ids.length) {
        setRequestItems([]);
        setRequestQty(initialQty);
        setRequestError(null);
        setRequestLoading(false);
        return;
      }

      try {
        setRequestLoading(true);
        setRequestError(null);
        setRequestItems([]);
        const qs = ids.map((id: number) => `resourceTypeIds=${id}`).join('&');
        const res = await api.get(`/resources/all/selections?${qs}`);
        const list = res?.data?.data ?? res?.data ?? [];
        const items = Array.isArray(list) ? list : [];
        setRequestItems(items);

        const mergedQty: Record<number, number> = { ...initialQty };
        items.forEach((item: any) => {
          const key = Number(
            item.id ?? item.resourceTypeId ?? item.resourceId ?? 0
          );
          if (!(key in mergedQty)) {
            mergedQty[key] = 0;
          }
        });
        setRequestQty(mergedQty);
      } catch (e: any) {
        setRequestError(
          e?.response?.data?.message ||
            e.message ||
            'Юклашда хатолик'
        );
        setRequestQty(initialQty);
      } finally {
        setRequestLoading(false);
      }
    }, [resources, selectedIds, initialQty]);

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
        onOpenChange(false);
        onSuccess();
      } catch (e: any) {
        setRequestError(
          e?.response?.data?.message ||
            e.message ||
            'Юборишда хатолик'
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

    return (
      <AlertDialog
        open={open}
        onOpenChange={(isOpen) => {
          if (isOpen) {
            handleOpen();
            loadRequestItems();
          } else {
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

          <div className="mt-4 rounded-lg border overflow-hidden">
            <table className="min-w-full table-auto text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left">Ресурс</th>
                  <th className="px-4 py-2 text-center">Бирлик</th>
                  <th className="px-4 py-2 text-center">Мавжуд миқдор</th>
                  <th className="px-4 py-2 text-center">Сўралаётган миқдор</th>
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
                        item.id ?? item.resourceTypeId ?? item.resourceId ?? 0
                      );
                      const name =
                        item.materialType ||
                        item.name ||
                        item.resourceTypeName ||
                        '—';
                      const unit = item.unit || item.unitCode || '';
                      const code = item.code || item.resourceCode || '';
                      const available = item.available ?? item.amount ?? 0;
                      return (
                        <tr key={`${key}-${code}`} className="border-t">
                          <td className="px-4 py-3">
                            <div className="font-medium">{name}</div>
                            <div className="text-xs text-gray-500">{code}</div>
                          </td>
                          <td className="px-4 py-3 text-center">{unit}</td>
                          <td className="px-4 py-3 text-center tabular-nums">
                            {available}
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

          <div className="mt-4">
            <label className="text-sm font-medium">Изоҳ</label>
            <textarea
              value={requestNote}
              onChange={(e) => setRequestNote(e.target.value)}
              placeholder="Сўров учун қўшимча маълумот киритинг..."
              className="mt-2 w-full h-20 border rounded-md px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-gray-300"
            />
          </div>

          <div className="mt-2">
            <label className="text-sm font-medium">
              Кутилаётган етказиб бериш санаси
            </label>
            <Input
              type="date"
              value={requestDate}
              onChange={(e) => setRequestDate(e.target.value)}
              className="mt-2 w-60"
            />
          </div>

          <AlertDialogFooter className="mt-4">
            <AlertDialogCancel>Бекор қилиш</AlertDialogCancel>
            <Button
              onClick={handleSubmit}
              disabled={selectedIds.length === 0 || submitLoading || !requestSource}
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

