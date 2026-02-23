import {
  Plus,
  Search,
  Edit,
  Eye,
  Trash2,
  Folder,
} from 'lucide-react';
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
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useContractors } from '../hooks/useContractors';
import { useAppToast } from '@/components/common/Toast';
import { PhoneNumberInput } from '@/components/common/inputs/PhoneNumberInput';
import { ConfirmDialog } from '@/components/common/AlertDialog/ConfirmDialog';
import type { CounterPartyItem } from '../api/contractorsApi';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';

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
    updateContractor,
    deleteContractor,
  } = useContractors(
    { page, size },
    { enabled: !isWarehouseman }
  );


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
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingContractor, setEditingContractor] =
    useState<CounterPartyItem | null>(null);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewingContractor, setViewingContractor] =
    useState<CounterPartyItem | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [contractorToDelete, setContractorToDelete] =
    useState<CounterPartyItem | null>(null);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    responsiblePerson: '',
    phone: '',
  });

  const handleCreateContractor = () => {
    setCreateModalOpen(true);
  };

  const handleEditContractor = (contractor: CounterPartyItem) => {
    setEditingContractor(contractor);
    setFormData({
      name: contractor.name || '',
      responsiblePerson: contractor.responsiblePerson || '',
      phone: contractor.phone || '',
    });
    setEditModalOpen(true);
  };

  const handleViewContractor = (contractor: CounterPartyItem) => {
    setViewingContractor(contractor);
    setViewModalOpen(true);
  };

  const handleDeleteContractor = (contractor: CounterPartyItem) => {
    setContractorToDelete(contractor);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!contractorToDelete) return;

    const result = await deleteContractor(contractorToDelete.id);
    if (result.success) {
      toast.success('Муваффақиятли', 'Контрагент ўчирилди');
      setDeleteDialogOpen(false);
      setContractorToDelete(null);
    } else {
      toast.error('Хатолик', result.error || 'Контрагент ўчиришда хатолик');
    }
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

    const result = editingContractor
      ? await updateContractor(editingContractor.id, data)
      : await createContractor(data);

    if (result.success) {
      toast.success(
        'Муваффақиятли',
        editingContractor ? 'Контрагент янгиланди' : 'Контрагент қўшилди'
      );
      setCreateModalOpen(false);
      setEditModalOpen(false);
      setEditingContractor(null);
      setFormData({ name: '', responsiblePerson: '', phone: '' });
    } else {
      toast.error(
        'Хатолик',
        result.error ||
          (editingContractor
            ? 'Контрагент янгилашда хатолик'
            : 'Контрагент қўшишда хатолик')
      );
    }
  };

  const filteredContractors = useMemo(() => {
    if (!searchText.trim()) return contractors;
    return contractors.filter(
      (contractor) =>
        contractor.name?.toLowerCase().includes(searchText.toLowerCase()) ||
        contractor.responsiblePerson
          ?.toLowerCase()
          .includes(searchText.toLowerCase()) ||
        contractor.phone?.includes(searchText)
    );
  }, [contractors, searchText]);

  // Table columns configuration
  const tableColumns = useMemo(
    () => [
      {
        id: 'name',
        label: 'KOMPANIYA NOMI',
        accessor: 'name' as any,
        width: 200,
      },
      {
        id: 'responsiblePerson',
        label: 'ALOQA SHAXSI',
        accessor: 'responsiblePerson' as any,
        width: 150,
      },
      { id: 'phone', label: 'TELEFON', accessor: 'phone' as any, width: 150 },
      {
        id: 'address',
        label: 'MANZIL',
        accessor: 'address' as any,
        width: 200,
      },
      { id: 'debit', label: 'DEBIT', accessor: 'debit' as any, width: 120 },
      { id: 'credit', label: 'KREDIT', accessor: 'credit' as any, width: 120 },
      { id: 'actions', label: 'AMALLAR', accessor: 'id' as any, width: 150 },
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
        <div className="flex justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              size={18}
            />
            <Input
              placeholder="Kontragent qidirish..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="pl-10 h-10"
            />
          </div>

          <div className="flex items-center gap-3">
            <Button
              onClick={handleCreateContractor}
              className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white h-10 px-4"
            >
              <Plus size={18} />
              Kontragent yaratish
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
              <col style={{ width: '48px' }} />
              {tableColumns.map((col) => (
                <col
                  key={col.id}
                  style={{ width: `${col.width || 150}px` }}
                />
              ))}
            </colgroup>
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="w-12 py-4 px-2 text-center font-semibold text-sm text-gray-700 border-r border-gray-200" aria-label="" />
                {tableColumns.map((col) => (
                  <th
                    key={col.id}
                    className="text-left py-4 px-4 font-semibold text-sm text-gray-700 border-r border-gray-200 last:border-r-0"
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
                filteredContractors.map((contractor) => (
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
                    <td className="py-2 px-2 text-center border-r border-gray-200 align-middle">
                      <Folder
                        size={22}
                        className="inline-block fill-blue-100 stroke-blue-500 text-blue-100"
                        strokeWidth={1.5}
                        aria-hidden
                      />
                    </td>
                    <td className="py-2 px-4 font-medium truncate border-r border-gray-200">
                      {contractor.name}
                    </td>
                    <td className="py-2 px-4 text-gray-600 truncate border-r border-gray-200">
                      {contractor.responsiblePerson}
                    </td>
                    <td className="py-2 px-4 text-gray-600 truncate border-r border-gray-200">
                      {formatPhoneDisplay(contractor.phone)}
                    </td>
                    <td className="py-2 px-4 text-gray-600 truncate border-r border-gray-200">
                      {contractor.address || '-'}
                    </td>
                    <td className="py-2 px-4 border-r border-gray-200">
                      <div className="font-medium truncate">
                        {contractor.moneyType || '-'}
                      </div>
                      <div className="text-sm truncate">
                        {contractor.debit?.toLocaleString() || '0'}
                      </div>
                    </td>
                    <td className="py-2 px-4 border-r border-gray-200">
                      <div className="font-medium truncate">
                        {contractor.moneyType || '-'}
                      </div>
                      <div className="text-sm truncate">
                        {contractor.credit?.toLocaleString() || '0'}
                      </div>
                    </td>
                    <td
                      className="py-2 px-4 border-r border-gray-200 last:border-r-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleViewContractor(contractor);
                          }}
                          className="flex items-center gap-1"
                        >
                          <Eye size={14} />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEditContractor(contractor);
                          }}
                          className="flex items-center gap-1"
                        >
                          <Edit size={14} />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteContractor(contractor);
                          }}
                          className="flex items-center gap-1 text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Column Visibility Dialog */}
      {/* Create/Edit Contractor Modal */}
      <Dialog
        open={createModalOpen || editModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            setCreateModalOpen(false);
            setEditModalOpen(false);
            setEditingContractor(null);
            setFormData({ name: '', responsiblePerson: '', phone: '' });
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">
              {editingContractor ? 'Kontragentni tahrirlash' : 'Yangi kontragent'}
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
                setEditModalOpen(false);
                setEditingContractor(null);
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

      {/* View Contractor Modal */}
      <Dialog open={viewModalOpen} onOpenChange={setViewModalOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">
              Контрагент маълумотлари
            </DialogTitle>
          </DialogHeader>
          {viewingContractor && (
            <div className="space-y-4 py-4">
              {/* Company Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <Label>Компания номи</Label>
                  <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                    {viewingContractor.name || '-'}
                  </div>
                </div>

                <div>
                  <Label>Жавобгар шахс</Label>
                  <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                    {viewingContractor.responsiblePerson || '-'}
                  </div>
                </div>

                <div>
                  <Label>Телефон</Label>
                  <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                    {formatPhoneDisplay(viewingContractor.phone) || '-'}
                  </div>
                </div>

                <div className="md:col-span-2">
                  <Label>Манзил</Label>
                  <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                    {viewingContractor.address || '-'}
                  </div>
                </div>

                <div className="md:col-span-2">
                  <Label>Email</Label>
                  <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                    {viewingContractor.email || '-'}
                  </div>
                </div>
              </div>

              {/* Financial Info */}
              <div className="border-t pt-4 mt-4">
                <h3 className="font-semibold mb-3 text-lg">
                  Молиявий маълумотлар
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Debit</Label>
                    <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                      {viewingContractor.debit?.toLocaleString() || '0'}{' '}
                      {viewingContractor.moneyType || ''}
                    </div>
                  </div>

                  <div>
                    <Label>Kredit</Label>
                    <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                      {viewingContractor.credit?.toLocaleString() || '0'}{' '}
                      {viewingContractor.moneyType || ''}
                    </div>
                  </div>
                </div>
              </div>

              {/* Additional Info */}
              <div className="border-t pt-4 mt-4">
                <h3 className="font-semibold mb-3 text-lg">
                  Қўшимча маълумотлар
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>ИНН (TIN)</Label>
                    <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                      {viewingContractor.tin || '-'}
                    </div>
                  </div>

                  <div>
                    <Label>ОКЭД</Label>
                    <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                      {viewingContractor.oked || '-'}
                    </div>
                  </div>

                  <div>
                    <Label>МФИ</Label>
                    <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                      {viewingContractor.mfi || '-'}
                    </div>
                  </div>

                  <div>
                    <Label>Ҳисоб рақами</Label>
                    <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                      {viewingContractor.accountNumber || '-'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setViewModalOpen(false);
                setViewingContractor(null);
              }}
            >
              Yopish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={confirmDelete}
        title="Ишончингиз комилми?"
        description={
          contractorToDelete
            ? `"${contractorToDelete.name}" контрагентни ўчиришни хохлайсизми? Бу амални қайтариб бўлмайди.`
            : 'Бу амални қайтариб бўлмайди.'
        }
        confirmText="Ўчириш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />
    </div>
  );
};
 
export default ContractorsPage;
