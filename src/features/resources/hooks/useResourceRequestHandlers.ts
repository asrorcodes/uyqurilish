import { useState, useCallback } from 'react';
import { api } from '@/shared/lib/axios';

interface ResourceItem {
  id: number | string;
  resourceTypeId: number;
}

const getTodayDate = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

interface UseResourceRequestHandlersProps<T extends ResourceItem> {
  selectedIds: number[];
  resources: T[];
  selectedBuilding: string;
  getResourceTypeId: (item: T) => number;
  getResourceId: (item: T) => number;
}

export const useResourceRequestHandlers = <T extends ResourceItem>({
  selectedIds,
  resources,
  selectedBuilding,
  getResourceTypeId,
  getResourceId,
}: UseResourceRequestHandlersProps<T>) => {
  const [requestOpen, setRequestOpen] = useState(false);
  const [requestSource, setRequestSource] = useState<string>('');
  const [requestNote, setRequestNote] = useState<string>('');
  const [requestDate, setRequestDate] = useState<string>(getTodayDate());
  const [requestQty, setRequestQty] = useState<Record<number, number>>({});
  const [requestLoading, setRequestLoading] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [requestItems, setRequestItems] = useState<any[]>([]);
  const [submitLoading, setSubmitLoading] = useState(false);

  const handleRequestButtonClick = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    setRequestSource(selectedBuilding !== 'all' ? selectedBuilding : '');

    const ids = resources
      .filter((item) => selectedIds.includes(Number(getResourceId(item))))
      .map((item) => getResourceTypeId(item))
      .filter((v) => !!v);

    if (!ids.length) {
      setRequestDate(getTodayDate());
      setRequestOpen(true);
      return;
    }

    (async () => {
      try {
        setRequestLoading(true);
        setRequestError(null);
        setRequestItems([]);
        const qs = ids.map((id: number) => `resourceTypeIds=${id}`).join('&');
        const res = await api.get(`/resources/all/selections?${qs}`);
        const list = res?.data?.data ?? res?.data ?? [];
        setRequestItems(Array.isArray(list) ? list : []);
      } catch (e: any) {
        setRequestError(
          e?.response?.data?.message || e.message || 'Юклашда хатолик'
        );
      } finally {
        setRequestLoading(false);
        setRequestDate(getTodayDate());
        setRequestOpen(true);
      }
    })();
  }, [selectedIds, resources, selectedBuilding, getResourceTypeId, getResourceId]);

  const handleRequestSubmit = useCallback(async () => {
    try {
      setSubmitLoading(true);
      const sourceItems =
        requestItems.length > 0
          ? requestItems
          : resources.filter((item) =>
              selectedIds.includes(Number(getResourceId(item)))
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
        path: '/resource-board/requests',
      };

      await api.post('/requisitions', payload);
      setRequestOpen(false);
      setRequestItems([]);
      setRequestQty({});
      setRequestNote('');
      setRequestDate(getTodayDate());
      setRequestSource('');
    } catch (e: any) {
      setRequestError(
        e?.response?.data?.message || e.message || 'Юборишда хатолик'
      );
    } finally {
      setSubmitLoading(false);
    }
  }, [
    requestItems,
    requestQty,
    requestSource,
    requestDate,
    requestNote,
    resources,
    selectedIds,
    getResourceId,
  ]);

  const handleRequestDialogClose = useCallback((open: boolean) => {
    setRequestOpen(open);
    if (!open) {
      setRequestItems([]);
      setRequestQty({});
      setRequestError(null);
      setRequestNote('');
      setRequestLoading(false);
      setSubmitLoading(false);
    }
  }, []);

  return {
    requestOpen,
    requestSource,
    setRequestSource,
    requestNote,
    setRequestNote,
    requestDate,
    setRequestDate,
    requestQty,
    setRequestQty,
    requestLoading,
    requestError,
    requestItems,
    submitLoading,
    handleRequestButtonClick,
    handleRequestSubmit,
    handleRequestDialogClose,
  };
};

