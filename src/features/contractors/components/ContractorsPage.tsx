import { Plus, Search } from 'lucide-react';
import { useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useContractors } from '../hooks/useContractors';
import { useAppToast } from '@/components/common/Toast';
import { PhoneNumberInput } from '@/components/common/inputs/PhoneNumberInput';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';
import { RequestMoneyModal } from './RequestMoneyModal';

const ContractorsPage = () => {
  const toast = useAppToast();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const isWarehouseman = user?.roles?.includes('WAREHOUSEMAN');
  const [page] = useState(0);
  const [size] = useState(20);

  const {
    contractors,
    loading,
    error,
    createContractor,
    metadata,
  } = useContractors(
    { page, size },
    { enabled: !isWarehouseman }
  );

  const other = metadata?.other ?? {};
  const totalAmount =
    other.pending != null
      ? Number(other.pending)
      : (Number(other.balance ?? 0) + Number(other.loan ?? 0)) || 0;
  const totalMade = other.totalMade != null ? Number(other.totalMade) : 0;
  const balance = other.balance != null ? Number(other.balance) : 0;
  const loan = other.loan != null ? Number(other.loan) : 0;


  // Format phone number for display: +998XXXXXXXXX -> +998 (XX) XXX-XX-XX
  const formatPhoneDisplay = (phone: string): string => {
    if (!phone) return '';
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 4) return phone;

    let digitsAfter998 = digits;
    if (digits.startsWith('998')) {
      digitsAfter998 = digits.slice(3);
    }

    if (digitsAfter998.length === 0) return '+998 ';

    let formatted = '+998 ';

    if (digitsAfter998.length > 0) {
      formatted += '(' + digitsAfter998.slice(0, 2);
    }
    if (digitsAfter998.length >= 2) {
      formatted += ') ';
    }
    if (digitsAfter998.length > 2) {
      formatted += digitsAfter998.slice(2, 5);
    }
    if (digitsAfter998.length >= 5) {
      formatted += '-';
    }
    if (digitsAfter998.length > 5) {
      formatted += digitsAfter998.slice(5, 7);
    }
    if (digitsAfter998.length >= 7) {
      formatted += '-';
    }
    if (digitsAfter998.length > 7) {
      formatted += digitsAfter998.slice(7, 9);
    }

    return formatted;
  };

  const [searchText, setSearchText] = useState('');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    responsiblePerson: '',
    phone: '',
  });
  const [requestMoneyModalOpen, setRequestMoneyModalOpen] = useState(false);

  const handleCreateContractor = () => {
    setCreateModalOpen(true);
  };

  const handleSaveContractor = async () => {
    if (!formData.name.trim()) {
      toast.error('Хатолик', 'Номи киритилиши керак');
      return;
    }
    if (!formData.responsiblePerson.trim()) {
      toast.error('Хатолик', 'Контакт шахс киритилиши керак');
      return;
    }
    if (!formData.phone.trim()) {
      toast.error('Хатолик', 'Телефон киритилиши керак');
      return;
    }
    const data = {
      name: formData.name.trim(),
      responsiblePerson: formData.responsiblePerson.trim(),
      phone: formData.phone.trim(),
    };
    const result = await createContractor(data);
    if (result.success) {
      toast.success('Муваффақиятли', 'Контрагент қўшилди');
      setCreateModalOpen(false);
      setFormData({ name: '', responsiblePerson: '', phone: '' });
    } else {
      toast.error('Хатолик', result.error || 'Контрагент қўшишда хатолик');
    }
  };

  const filteredContractors = useMemo(() => {
    if (!searchText.trim()) return contractors;
    const q = searchText.toLowerCase().trim();
    return contractors.filter(
      (c) =>
        c.name?.toLowerCase().includes(q) ||
        (c.contact ?? c.contact)?.toLowerCase().includes(q) ||
        c.phone?.includes(searchText)
    );
  }, [contractors, searchText]);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Table columns: N, Checkbox + Nomi, So'rovlar, Kontakt, Telefon, Jami (UZS), Berilgan, Balans, Qarz
  const tableColumns = useMemo(
    () => [
      { id: 'name', label: 'Nomi', width: 180 },
      { id: 'requestCount', label: "So'rovlar", width: 90 },
      { id: 'contact', label: 'Kontakt', width: 140 },
      { id: 'phone', label: 'Telefon', width: 140 },
      { id: 'total', label: 'Jami (UZS)', width: 120 },
      { id: 'made', label: 'Berilgan', width: 120 },
      { id: 'balance', label: 'Balans', width: 120 },
      { id: 'loan', label: 'Qarz', width: 120 },
    ],
    []
  );

  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 0,
    }
  );


  return (
    <div className="w-full flex flex-col">
      {/* Header */}
      <div
        ref={filtersRef}
        className="bg-white border-b shadow-sm py-4 px-6 flex-shrink-0"
      >
        {/* Search and Filter */}
        <div className="flex justify-between gap-3 flex-wrap items-center">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              size={18}
            />
            <Input
              placeholder="Qidirish..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="pl-10 h-10"
            />
          </div>

          <div className="flex items-center gap-6">
            {selectedIds.length > 0 && (
              <Button
                variant="default"
                className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white h-10 px-4 flex-shrink-0"
                onClick={() => setRequestMoneyModalOpen(true)}
              >
                💸 Pul so&apos;rash
                <span className="ml-1 rounded-full bg-white/20 px-2 py-0.5 text-xs font-medium">
                  {selectedIds.length}
                </span>
              </Button>
            )}
            <div className="text-center">
              <div className="text-xs text-gray-500">Jami to'langan</div>
              <div className="font-medium text-gray-900">
                {totalAmount.toLocaleString('en-US', {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}
              </div>
            </div>
            <div className="text-center">
              <div className="text-xs text-gray-500">Kutilmoqda</div>
              <div className="font-medium text-amber-600">
                {totalMade.toLocaleString('en-US', {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}
              </div>
            </div>
            <div className="text-center">
              <div className="text-xs text-gray-500">Balans</div>
              <div className="font-medium text-emerald-600">
                {balance.toLocaleString('en-US', {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}
              </div>
            </div>
            <div className="text-center">
              <div className="text-xs text-gray-500">Qarz</div>
              <div className="font-medium text-red-600">
                {loan.toLocaleString('en-US', {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}
              </div>
            </div>
            <Button
              onClick={handleCreateContractor}
              className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white h-10 px-4 flex-shrink-0"
            >
              <Plus size={18} />
              Kontragent qo&apos;shish
            </Button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div
        className="flex-1 overflow-y-auto bg-gray-50 flex-shrink-0"
        style={{ maxHeight: tableHeight }}
      >
        <div className="bg-white border rounded-lg m-4 overflow-x-auto">
          <table
            className="w-full"
            style={{ tableLayout: 'fixed', minWidth: '100%' }}
          >
            <colgroup>
              <col style={{ width: '64px' }} />
              {tableColumns.map((col) => (
                <col
                  key={col.id}
                  style={{ width: `${col.width || 150}px` }}
                />
              ))}
            </colgroup>
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="py-4  px-2 text-center font-semibold text-sm text-gray-700 w-16">
                  N#
                </th>
                {tableColumns.map((col) => (
                  <th
                    key={col.id}
                    className="text-left py-4 px-4 font-semibold text-sm text-gray-700"
                  >
                    <span className="truncate block">{col.label}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={tableColumns.length + 1}
                    className="py-8 text-center text-gray-500"
                  >
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mr-3"></div>
                      Юкланмоқда...
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan={tableColumns.length + 1}
                    className="py-8 text-center text-red-500"
                  >
                    {error}
                  </td>
                </tr>
              ) : filteredContractors.length === 0 ? (
                <tr>
                  <td
                    colSpan={tableColumns.length + 1}
                    className="py-8 text-center text-gray-500"
                  >
                    Контрагентлар топилмади
                  </td>
                </tr>
              ) : (
                filteredContractors.map((contractor, index) => (
                  <tr
                    key={contractor.id}
                    className="border-b hover:bg-gray-50 cursor-pointer"
                    onClick={() =>
                      navigate(`/contractors/${contractor.id}`, {
                        state: { contractor },
                      })
                    }
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        navigate(`/contractors/${contractor.id}`, {
                          state: { contractor },
                        });
                      }
                    }}
                  >
                    <td
                      className="py-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-center gap-2">
                        <span className="text-gray-600 text-sm tabular-nums">
                          {index + 1}
                        </span>
                        <Checkbox
                          checked={selectedIds.includes(contractor.id)}
                          onCheckedChange={() => toggleSelect(contractor.id)}
                          aria-label={`${contractor.name} ни танлаш`}
                          className="h-4 w-4 border-2 border-gray-400 data-[state=checked]:bg-[#635bff] data-[state=checked]:border-[#635bff] text-white"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/contractors/${contractor.id}`, {
                              state: { contractor },
                            });
                          }}
                          className="flex items-center justify-center w-8 h-8 rounded text-blue-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          aria-label={`${contractor.name} деталлари`}
                        >
                        </button>
                      </div>
                    </td>
                    <td className="py-2 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-medium truncate">{contractor.name}</span>
                       
                      </div>
                    </td>
                    <td className="py-2 px-4 text-gray-600">
                      {contractor.requestCount ?? 0}
                    </td>
                    <td className="py-2 px-4 text-gray-600 truncate">
                      {contractor.contact ?? contractor.responsiblePerson ?? '-'}
                    </td>
                    <td className="py-2 px-4 text-gray-600 truncate">
                      {formatPhoneDisplay(contractor.phone)}
                    </td>
                    <td className="py-2 px-4  tabular-nums">
                      {(contractor.total ?? 0).toLocaleString('en-US', {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}
                    </td>
                    <td className="py-2 px-4  tabular-nums">
                      {(contractor.made ?? 0).toLocaleString('en-US', {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}
                    </td>
                    <td className="py-2 px-4  tabular-nums">
                      {(contractor.balance ?? 0).toLocaleString('en-US', {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}
                    </td>
                    <td className="py-2 px-4 tabular-nums">
                      {(contractor.loan ?? 0).toLocaleString('en-US', {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Column Visibility Dialog */}
      {/* Create Contractor Modal */}
      <Dialog
        open={createModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            setCreateModalOpen(false);
            setFormData({ name: '', responsiblePerson: '', phone: '' });
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">
              Yangi kontragent
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="name">Nomi *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Kontragent nomi"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="responsiblePerson">Kontakt shaxs</Label>
              <Input
                id="responsiblePerson"
                value={formData.responsiblePerson}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    responsiblePerson: e.target.value,
                  })
                }
                placeholder="Ism familiya"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="phone">Telefon</Label>
              <PhoneNumberInput
                value={formData.phone}
                onChange={(value) =>
                  setFormData({ ...formData, phone: value })
                }
                className="mt-1"
                inputProps={{ placeholder: '+998 ...' }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setCreateModalOpen(false);
                setFormData({ name: '', responsiblePerson: '', phone: '' });
              }}
            >
              Bekor qilish
            </Button>
            <Button
              onClick={handleSaveContractor}
              className="bg-[#635bff] hover:bg-[#7200e0] text-white"
            >
              Saqlash
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <RequestMoneyModal
        open={requestMoneyModalOpen}
        onOpenChange={setRequestMoneyModalOpen}
        selectedIds={selectedIds}
        onSuccess={() => setSelectedIds([])}
      />
    </div>
  );
};

export default ContractorsPage;
