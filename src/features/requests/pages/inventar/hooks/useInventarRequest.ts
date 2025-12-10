import { useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import {
  getRequisitions,
  getRequisitionDetails,
  updateRequisitionStatus,
  updateResource,
  updateAllResources,
  type UpdateAllResourcesItem,
} from '../api/inventarRequestApi';
import type { Group, Item, Counterparty } from '../types';

const mapApiStatusToComponentStatus = (apiStatus: string): Group['status'] => {
  const upper = apiStatus.toUpperCase();
  if (upper === 'ACCEPTED') {
    return 'Tasdiqlandi';
  }
  if (upper === 'REJECTED') {
    return 'Rad etildi';
  }
  if (upper === 'SEND') {
    return "Jo'natildi";
  }
  return 'Kutilmoqda';
};

interface UseInventarRequestParams {
  search: string;
  page: number;
  size: number;
  status?: string;
}

export const useInventarRequest = ({
  page,
  size,
  status,
  search
}: UseInventarRequestParams) => {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({ total: 0, page: 0, size: 20 });
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [counterparties, setCounterparties] = useState<
    Record<number, Counterparty[]>
  >({});
  const [savingItems, setSavingItems] = useState<Record<number, boolean>>({});
  const [savingStatus, setSavingStatus] = useState<Record<number, boolean>>({});
  const [savingAllItems, setSavingAllItems] = useState<Record<number, boolean>>(
    {}
  );
  const [loadingDetails, setLoadingDetails] = useState<Record<number, boolean>>(
    {}
  );
  const [loadedDetails, setLoadedDetails] = useState<Record<number, boolean>>(
    {}
  );
  const { toast } = useToast();

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const requisitionsRes = await getRequisitions({
        page,
        size,
        type: 'REQUEST_MATERIAL',
        status,
        search
      });
      const requisitions = requisitionsRes.data || [];

      const counterpartiesMap: Record<number, Counterparty[]> = {};
      requisitions.forEach((req) => {
        if (req.counterparties && req.counterparties.length > 0) {
          counterpartiesMap[req.requisitionId] = req.counterparties;
        }
      });
      setCounterparties(counterpartiesMap);

      // Faqat asosiy ma'lumotlarni yuklash, items bo'sh
      const groupsWithoutItems = requisitions.map(
        (req) =>
          ({
            id: req.requisitionId,
            sourceName: req.sourceToName || '-',
            requestedDate:
              req.createdDate || new Date().toISOString().split('T')[0],
            deliveryDate: req.deliveryDate,
            givenDate: req.deliveredDate,
            status: mapApiStatusToComponentStatus(
              req.requisitionStatus || 'PENDING'
            ),
            requisitionStatus: req.requisitionStatus || 'PENDING',
            note: req.comment || undefined,
            items: [],
            total: req.total || [],
          } as Group)
      );

      setGroups(groupsWithoutItems);
      setMetadata(requisitionsRes.metadata || { total: 0, page, size });
    } catch (e: any) {
      console.error('Failed to load requisitions', e);
      setError(
        e?.response?.data?.message ||
          e.message ||
          'Маълумотларни юклашда хатолик'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSaveItem = async (
    groupId: number,
    item: Item
  ): Promise<boolean> => {
    try {
      setSavingItems((prev) => ({ ...prev, [item.id]: true }));

      await updateResource({
        id: item.id,
        amount: item.givenQty || 0,
        moneyTypeId: '1',
        price: item.price || 0,
        sourceId: String(item.contractorId || 0),
        requisitionId: String(groupId),
      });

      toast({
        title: 'Муваффақиятли',
        description: 'Маълумотлар сақланди',
      });
      return true;
    } catch (e: any) {
      console.error('Failed to save item', e);
      toast({
        title: 'Хатолик',
        description:
          e?.response?.data?.message ||
          e.message ||
          'Маълумотларни сақлашда хатолик',
        variant: 'destructive',
      });
      return false;
    } finally {
      setSavingItems((prev) => ({ ...prev, [item.id]: false }));
    }
  };

  const handleStatusUpdate = async (
    groupId: number,
    newStatus: Group['status']
  ) => {
    try {
      setSavingStatus((prev) => ({ ...prev, [groupId]: true }));

      const apiStatusMap: Record<Group['status'], string> = {
        Tasdiqlandi: 'ACCEPTED',
        'Rad etildi': 'REJECTED',
        Kutilmoqda: 'PENDING',
        "Jo'natildi": 'SEND',
      };

      await updateRequisitionStatus(groupId, apiStatusMap[newStatus]);

      setGroups((prev) =>
        prev.map((group) =>
          group.id === groupId
            ? {
                ...group,
                status: newStatus,
                requisitionStatus: apiStatusMap[newStatus],
              }
            : group
        )
      );

      toast({
        title: 'Муваффақиятли',
        description: 'Статус янгиланди',
      });
    } catch (e: any) {
      console.error('Failed to update status', e);
      toast({
        title: 'Хатолик',
        description:
          e?.response?.data?.message ||
          e.message ||
          'Статусни янгилашда хатолик',
        variant: 'destructive',
      });
    } finally {
      setSavingStatus((prev) => ({ ...prev, [groupId]: false }));
    }
  };

  const loadGroupDetails = async (
    groupId: number,
    forceReload: boolean = false
  ) => {
    // Agar allaqachon yuklangan bo'lsa va force reload bo'lmasa, qayta yuklamaslik
    if (loadedDetails[groupId] && !forceReload) {
      return;
    }

    try {
      setLoadingDetails((prev) => ({ ...prev, [groupId]: true }));

      const detailsRes = await getRequisitionDetails(groupId);
      // New API response: flat array of items (not grouped)
      const itemsData = detailsRes.data || [];

      setGroups((prev) => {
        // Group'ning statusini topish (closure muammosini oldini olish uchun prev dan olamiz)
        const currentGroup = prev.find((g) => g.id === groupId);
        const isPending =
          currentGroup?.requisitionStatus?.toUpperCase() === 'PENDING';

        const items = itemsData.map((item: any): Item => {
          const requestedQty = item.requestAmount || 0;
          // madeAmount ni to'g'ridan-to'g'ri o'qiyapmiz, || 0 qilmasdan
          const madeAmount = item.madeAmount;
          // Agar status "Kutilmoqda" bo'lsa va madeAmount null, undefined yoki 0 bo'lsa, requestedQty ni default qilib qo'yamiz
          const givenQty =
            isPending &&
            (madeAmount === null ||
              madeAmount === undefined ||
              madeAmount === 0)
              ? requestedQty
              : madeAmount ?? 0;

          // Debug: console.log qo'shish (keyinroq olib tashlash mumkin)
          if (
            isPending &&
            (madeAmount === null ||
              madeAmount === undefined ||
              madeAmount === 0)
          ) {
            console.log(
              `[InventarRequest] Item ${item.id}: madeAmount=${madeAmount}, requestedQty=${requestedQty}, givenQty=${givenQty}`
            );
          }

          return {
            id: item.id,
            imageUrl: item.url || null,
            code: item.code || '',
            name: item.name,
            unit: item.unit || '-',
            requestedQty,
            givenQty,
            price: item.unitPrice || 0,
            contractor: item.sourceFromName || undefined,
            contractorId: item.sourceFromId > 0 ? item.sourceFromId : null,
            note: undefined,
          };
        });

        return prev.map((group) => {
          if (group.id === groupId) {
            // requisitionStatus ni saqlab qolamiz
            return { ...group, items };
          }
          return group;
        });
      });

      setLoadedDetails((prev) => ({ ...prev, [groupId]: true }));
    } catch (e: any) {
      console.error(`Failed to load details for requisition ${groupId}`, e);
      toast({
        title: 'Хатолик',
        description:
          e?.response?.data?.message ||
          e.message ||
          'Маълумотларни юклашда хатолик',
        variant: 'destructive',
      });
    } finally {
      setLoadingDetails((prev) => {
        const updated = { ...prev };
        delete updated[groupId];
        return updated;
      });
    }
  };

  const updateItemField = (
    groupId: number,
    itemId: number,
    field: 'givenQty' | 'price' | 'contractor' | 'contractorId',
    value: number | string | null
  ) => {
    setGroups((prev) =>
      prev.map((group) => {
        if (group.id !== groupId) return group;
        return {
          ...group,
          items: group.items.map((item) => {
            if (item.id !== itemId) return item;
            if (field === 'contractor') {
              return {
                ...item,
                contractor: typeof value === 'string' ? value : item.contractor,
              };
            }
            if (field === 'contractorId') {
              return {
                ...item,
                contractorId:
                  typeof value === 'number'
                    ? value
                    : value === null
                    ? null
                    : item.contractorId,
              };
            }
            return { ...item, [field]: value };
          }),
        };
      })
    );
  };

  const handleSaveAllItems = async (groupId: number): Promise<boolean> => {
    try {
      setSavingAllItems((prev) => ({ ...prev, [groupId]: true }));

      const group = groups.find((g) => g.id === groupId);
      if (!group || group.items.length === 0) {
        toast({
          title: 'Хатолик',
          description: 'Жўнатиш учун маълумотлар топилмади',
          variant: 'destructive',
        });
        return false;
      }

      // Faqat to'liq to'ldirilgan items larni filter qilish
      // БЕРИЛДИ (givenQty > 0), НАРХ (price > 0), КОНТРАГЕНТ (contractor bor)
      const itemsToSave: UpdateAllResourcesItem[] = group.items
        .filter((item) => {
          const hasGivenQty = (item.givenQty || item.requestedQty || 0) > 0;
          const hasPrice = (item.price || 0) > 0;
          const hasContractor =
            item.contractor && item.contractor.trim() !== '';
          return hasGivenQty && hasPrice && hasContractor;
        })
        .map((item) => ({
          id: item.id,
          amount: item.givenQty || item.requestedQty || 0,
          moneyTypeId: 1,
          price: item.price || 0,
          sourceId: item.contractorId || 0,
        }));

      if (itemsToSave.length === 0) {
        toast({
          title: 'Хатолик',
          description:
            'Жўнатиш учун камida бир қатор тўлиқ тўлдирилган бўлиши керак',
          variant: 'destructive',
        });
        return false;
      }

      await updateAllResources(groupId, itemsToSave);

      toast({
        title: 'Муваффақиятли',
        description: 'Маълумотлар жўнатилди',
      });

      // Ma'lumotlarni qayta yuklash - group details va asosiy list (status o'zgarishi mumkin)
      await loadGroupDetails(groupId, true);

      // Asosiy list ni qayta yuklash, chunki status o'zgarishi mumkin
      // Faqat o'sha group ni yangilash uchun optimallashtirilgan
      try {
        const requisitionsRes = await getRequisitions({
          page,
          size,
          type: 'REQUEST_MATERIAL',
          status,
        });
        const requisitions = requisitionsRes.data || [];

        // Faqat o'sha group ni topib yangilash
        const updatedRequisition = requisitions.find(
          (req) => req.requisitionId === groupId
        );
        if (updatedRequisition) {
          setGroups((prev) =>
            prev.map((g) => {
              if (g.id === groupId) {
                return {
                  ...g,
                  status: mapApiStatusToComponentStatus(
                    updatedRequisition.requisitionStatus || 'PENDING'
                  ),
                  requisitionStatus:
                    updatedRequisition.requisitionStatus || 'PENDING',
                  note: updatedRequisition.comment || undefined,
                  total: updatedRequisition.total || [],
                };
              }
              return g;
            })
          );
        }
      } catch (e) {
        console.error('Failed to refresh group status', e);
        // Xatolik bo'lsa ham, group details allaqachon yangilangan
      }

      return true;
    } catch (e: any) {
      console.error('Failed to save all items', e);
      toast({
        title: 'Хатолик',
        description:
          e?.response?.data?.message ||
          e.message ||
          'Маълумотларни сақлашда хатолик',
        variant: 'destructive',
      });
      return false;
    } finally {
      setSavingAllItems((prev) => {
        const updated = { ...prev };
        delete updated[groupId];
        return updated;
      });
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, size, status, search]);

  return {
    groups,
    loading,
    error,
    metadata,
    expanded,
    setExpanded,
    counterparties,
    savingItems,
    savingStatus,
    savingAllItems,
    loadingDetails,
    handleSaveItem,
    handleSaveAllItems,
    handleStatusUpdate,
    updateItemField,
    loadGroupDetails,
    refetch: loadData,
  };
};
