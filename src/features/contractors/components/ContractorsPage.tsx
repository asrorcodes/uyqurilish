import { Plus, Search, ChevronDown, ChevronRight } from "lucide-react";
import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useContractors } from "../hooks/useContractors";
import { useMoneyTypes } from "@/features/employees/hooks/useEmployees";
import { useAppToast } from "@/components/common/Toast";
import { PhoneNumberInput } from "@/components/common/inputs/PhoneNumberInput";
import FormattedNumberInput from "@/components/common/inputs/FormattedNumberInput";
// import type { CounterPartyItem } from "../api/contractorsApi";

const ContractorsPage = () => {
  const toast = useAppToast();
  const [page] = useState(0);
  const [size] = useState(20);
  
  const { contractors, loading, error, createContractor } = useContractors({
    page,
    size,
  });
  
  const { moneyTypes } = useMoneyTypes();
  
  const [expandedRows, setExpandedRows] = useState<number[]>([]);
  const [searchText, setSearchText] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    name: "",
    responsiblePerson: "",
    phone: "",
    address: "",
    email: "",
    debitAmount: 0, // FormattedNumberInput uchun number
    moneyTypeId: "",
    creditAmount: "",
    tin: "",
    oked: "",
    mfi: "",
    accountNumber: "",
  });

  const toggleRow = (id: number) => {
    setExpandedRows((prev) =>
      prev.includes(id) ? prev.filter((rowId) => rowId !== id) : [...prev, id]
    );
  };

  const handleCreateContractor = () => {
    setCreateModalOpen(true);
  };

  const handleSaveContractor = async () => {
    // Validation - Barcha maydonlar majburiy
    if (!formData.name.trim()) {
      toast.error("Хатолик", "Компания номи киритилиши керак");
      return;
    }
    if (!formData.responsiblePerson.trim()) {
      toast.error("Хатолик", "Жавобгар шахс киритилиши керак");
      return;
    }
    if (!formData.phone.trim()) {
      toast.error("Хатолик", "Телефон рақами киритилиши керак");
      return;
    }
    if (!formData.address.trim()) {
      toast.error("Хатолик", "Манзил киритилиши керак");
      return;
    }
    if (!formData.email.trim()) {
      toast.error("Хатолик", "Email киритилиши керак");
      return;
    }
    if (!formData.debitAmount || formData.debitAmount === 0) {
      toast.error("Хатолик", "Debit киритилиши керак");
      return;
    }
    if (!formData.moneyTypeId) {
      toast.error("Хатолик", "Валюта танланиши керак");
      return;
    }
    if (!formData.creditAmount.trim()) {
      toast.error("Хатолик", "Kredit киритилиши керак");
      return;
    }
    if (!formData.tin.trim()) {
      toast.error("Хатолик", "ИНН (TIN) киритилиши керак");
      return;
    }
    if (!formData.oked.trim()) {
      toast.error("Хатолик", "ОКЭД киритилиши керак");
      return;
    }
    if (!formData.mfi.trim()) {
      toast.error("Хатолик", "МФИ киритилиши керак");
      return;
    }
    if (!formData.accountNumber.trim()) {
      toast.error("Хатолик", "Ҳисоб рақами киритилиши керак");
      return;
    }

    const result = await createContractor({
      name: formData.name.trim(),
      responsiblePerson: formData.responsiblePerson.trim(),
      phone: formData.phone.trim(),
      address: formData.address.trim(),
      email: formData.email.trim(),
      debit: formData.debitAmount,
      moneyTypeId: parseInt(formData.moneyTypeId),
      credit: parseFloat(formData.creditAmount),
      tin: formData.tin.trim(),
      oked: formData.oked.trim(),
      mfi: formData.mfi.trim(),
      accountNumber: formData.accountNumber.trim(),
    });

    if (result.success) {
      toast.success("Муваффақиятли", "Контрагент қўшилди");
      setCreateModalOpen(false);
      // Reset form
      setFormData({
        name: "",
        responsiblePerson: "",
        phone: "",
        address: "",
        email: "",
        debitAmount: 0,
        moneyTypeId: "",
        creditAmount: "",
        tin: "",
        oked: "",
        mfi: "",
        accountNumber: "",
      });
    } else {
      toast.error("Хатолик", result.error || "Контрагент қўшишда хатолик");
    }
  };

  const filteredContractors = useMemo(() => {
    if (!searchText.trim()) return contractors;
    return contractors.filter((contractor) =>
      contractor.name?.toLowerCase().includes(searchText.toLowerCase()) ||
      contractor.responsiblePerson?.toLowerCase().includes(searchText.toLowerCase()) ||
      contractor.phone?.includes(searchText)
    );
  }, [contractors, searchText]);

  const moneyTypeOptions = moneyTypes.map((mt) => ({
    label: `${mt.code}${mt.name ? ` - ${mt.name}` : ""}`,
    value: String(mt.id),
  }));

  return (
    <div className="w-full h-full flex flex-col">
      {/* Header */}
      <div className="bg-white border-b shadow-sm py-4 px-6 flex-shrink-0">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold">Kontragentlar</h1>
          <Button
            onClick={handleCreateContractor}
            className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white h-10 px-4"
          >
            <Plus size={18} />
            Kontragent yaratish
          </Button>
        </div>

        {/* Search and Filter */}
        <div className="flex gap-3">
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
          <Button
            variant="outline"
            onClick={() => setFilterOpen(!filterOpen)}
            className="flex items-center gap-2 h-10 px-4"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
            </svg>
            Filter
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto bg-gray-50">
        <div className="bg-white border rounded-lg m-4">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="text-left py-4 px-4 font-semibold text-sm text-gray-700 w-8"></th>
                <th className="text-left py-4 px-4 font-semibold text-sm text-gray-700">
                  KOMPANIYA NOMI
                </th>
                <th className="text-left py-4 px-4 font-semibold text-sm text-gray-700">
                  ALOQA SHAXSI
                </th>
                <th className="text-left py-4 px-4 font-semibold text-sm text-gray-700">
                  TELEFON
                </th>
                <th className="text-left py-4 px-4 font-semibold text-sm text-gray-700">
                  MANZIL
                </th>
                <th className="text-left py-4 px-4 font-semibold text-sm text-gray-700">
                  DEBIT
                </th>
                <th className="text-left py-4 px-4 font-semibold text-sm text-gray-700">
                  KREDIT
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-500">
                    Юкланмоқда...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-red-500">
                    {error}
                  </td>
                </tr>
              ) : filteredContractors.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-500">
                    Контрагентлар топилмади
                  </td>
                </tr>
              ) : (
                filteredContractors.map((contractor) => (
                  <tr
                    key={contractor.id}
                    className="border-b hover:bg-gray-50 cursor-pointer"
                    onClick={() => toggleRow(contractor.id)}
                  >
                    <td className="py-4 px-4">
                      {expandedRows.includes(contractor.id) ? (
                        <ChevronDown size={18} className="text-gray-600" />
                      ) : (
                        <ChevronRight size={18} className="text-gray-600" />
                      )}
                    </td>
                    <td className="py-4 px-4 font-medium">{contractor.name}</td>
                    <td className="py-4 px-4 text-gray-600">{contractor.responsiblePerson}</td>
                    <td className="py-4 px-4 text-gray-600">{contractor.phone}</td>
                    <td className="py-4 px-4 text-gray-600">{contractor.address || "-"}</td>
                    <td className="py-4 px-4">
                      <div className="font-medium">
                        {contractor.moneyType || "-"}
                      </div>
                      <div className="text-sm">
                        {contractor.debit?.toLocaleString() || "0"}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-medium">
                        {contractor.moneyType || "-"}
                      </div>
                      <div className="text-sm">
                        {contractor.credit?.toLocaleString() || "0"}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

        </div>
      </div>

      {/* Create Contractor Modal */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">
              Kontragent yaratish
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {/* Company Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <Label htmlFor="name">Компания номи *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="Masalan: XYZ Texnika"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="responsiblePerson">Жавобгар шахс *</Label>
                <Input
                  id="responsiblePerson"
                  value={formData.responsiblePerson}
                  onChange={(e) =>
                    setFormData({ ...formData, responsiblePerson: e.target.value })
                  }
                  placeholder="Masalan: Aziz R."
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="phone">Телефон *</Label>
                <PhoneNumberInput
                  value={formData.phone}
                  onChange={(value) =>
                    setFormData({ ...formData, phone: value })
                  }
                  className="mt-1"
                  inputProps={{ required: true }}
                />
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="address">Манзил *</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                  placeholder="Masalan: Toshkent, Sergeli tumani"
                  className="mt-1"
                  required
                />
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  placeholder="example@email.com"
                  className="mt-1"
                  required
                />
              </div>
            </div>

            {/* Financial Info */}
            <div className="border-t pt-4 mt-4">
              <h3 className="font-semibold mb-3 text-lg">Молиявий маълумотлар</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Debit */}
                <div>
                  <Label htmlFor="debitAmount">Debit *</Label>
                  <div className="flex gap-2 mt-1">
                    <FormattedNumberInput
                      value={formData.debitAmount}
                      onChange={(value) =>
                        setFormData({ ...formData, debitAmount: value })
                      }
                      placeholder="0"
                      className="flex-1"
                      allowDecimals={true}
                      emptyWhenZero={true}
                      inputProps={{ required: true }}
                    />
                    <Select
                      value={formData.moneyTypeId}
                      onValueChange={(value) =>
                        setFormData({ ...formData, moneyTypeId: value })
                      }
                      required
                    >
                      <SelectTrigger className="w-40">
                        <SelectValue placeholder="Валюта *" />
                      </SelectTrigger>
                      <SelectContent>
                        {moneyTypeOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Credit */}
                <div>
                  <Label htmlFor="creditAmount">Kredit *</Label>
                  <Input
                    id="creditAmount"
                    type="number"
                    value={formData.creditAmount}
                    onChange={(e) =>
                      setFormData({ ...formData, creditAmount: e.target.value })
                    }
                    placeholder="0"
                    className="mt-1"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Additional Info */}
            <div className="border-t pt-4 mt-4">
              <h3 className="font-semibold mb-3 text-lg">Қўшимча маълумотлар</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="tin">ИНН (TIN) *</Label>
                  <Input
                    id="tin"
                    value={formData.tin}
                    onChange={(e) =>
                      setFormData({ ...formData, tin: e.target.value })
                    }
                    placeholder="ИНН"
                    className="mt-1"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="oked">ОКЭД *</Label>
                  <Input
                    id="oked"
                    value={formData.oked}
                    onChange={(e) =>
                      setFormData({ ...formData, oked: e.target.value })
                    }
                    placeholder="ОКЭД"
                    className="mt-1"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="mfi">МФИ *</Label>
                  <Input
                    id="mfi"
                    value={formData.mfi}
                    onChange={(e) =>
                      setFormData({ ...formData, mfi: e.target.value })
                    }
                    placeholder="МФИ"
                    className="mt-1"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="accountNumber">Ҳисоб рақами *</Label>
                  <Input
                    id="accountNumber"
                    value={formData.accountNumber}
                    onChange={(e) =>
                      setFormData({ ...formData, accountNumber: e.target.value })
                    }
                    placeholder="Ҳисоб рақами"
                    className="mt-1"
                    required
                  />
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setCreateModalOpen(false);
                setFormData({
                  name: "",
                  responsiblePerson: "",
                  phone: "",
                  address: "",
                  email: "",
                  debitAmount: 0,
                  moneyTypeId: "",
                  creditAmount: "",
                  tin: "",
                  oked: "",
                  mfi: "",
                  accountNumber: "",
                });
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
    </div>
  );
};

export default ContractorsPage;
