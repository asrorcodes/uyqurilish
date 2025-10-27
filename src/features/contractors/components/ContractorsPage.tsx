import { Plus, Search, ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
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

interface ContractorItem {
  id: number;
  companyName: string;
  contactPerson: string;
  phone: string;
  address: string;
  debit: {
    amount: number;
    currency: string;
  };
  credit: {
    amount: number;
    currency: string;
  };
  transactions?: Transaction[];
}

interface Transaction {
  id: number;
  date: string;
  warehouse: string;
  receiver: string;
  supplier: string;
  totalAmount: {
    amount: number;
    currency: string;
  };
  paid: {
    amount: number;
    currency: string;
  };
  remaining: {
    amount: number;
    currency: string;
  };
}

// Mock data
const mockContractors: ContractorItem[] = [
  {
    id: 1,
    companyName: "XYZ Texnika",
    contactPerson: "Aziz R.",
    phone: "+998 90 123 45 67",
    address: "Toshkent, Sergeli Industrial...",
    debit: { amount: 50000000, currency: "UZS" },
    credit: { amount: 30000000, currency: "UZS" },
    transactions: [
      {
        id: 1,
        date: "9/18/2024",
        warehouse: "Ombor A",
        receiver: "Shavkat T.",
        supplier: "Bahodir O.",
        totalAmount: { amount: 25000000, currency: "UZS" },
        paid: { amount: 20000000, currency: "UZS" },
        remaining: { amount: 5000000, currency: "UZS" },
      },
      {
        id: 2,
        date: "9/20/2024",
        warehouse: "Ombor B",
        receiver: "Sardor A.",
        supplier: "Kamol M.",
        totalAmount: { amount: 15000000, currency: "UZS" },
        paid: { amount: 10000000, currency: "UZS" },
        remaining: { amount: 5000000, currency: "UZS" },
      },
    ],
  },
  {
    id: 2,
    companyName: "ABC Qurilish",
    contactPerson: "Murod K.",
    phone: "+998 91 234 56 78",
    address: "Samarqand, Siob tumani",
    debit: { amount: 75000000, currency: "UZS" },
    credit: { amount: 45000000, currency: "UZS" },
    transactions: [
      {
        id: 3,
        date: "9/15/2024",
        warehouse: "Ombor Markaziy",
        receiver: "Jahongir S.",
        supplier: "Dilshod K.",
        totalAmount: { amount: 45000000, currency: "UZS" },
        paid: { amount: 30000000, currency: "UZS" },
        remaining: { amount: 15000000, currency: "UZS" },
      },
      {
        id: 4,
        date: "9/22/2024",
        warehouse: "Ombor 3",
        receiver: "Otabek R.",
        supplier: "Javohir N.",
        totalAmount: { amount: 30000000, currency: "UZS" },
        paid: { amount: 15000000, currency: "UZS" },
        remaining: { amount: 15000000, currency: "UZS" },
      },
    ],
  },
  {
    id: 3,
    companyName: "Steel Company",
    contactPerson: "Bobur S.",
    phone: "+998 93 345 67 89",
    address: "Andijon, Marhamat tumani",
    debit: { amount: 120000000, currency: "UZS" },
    credit: { amount: 80000000, currency: "UZS" },
    transactions: [
      {
        id: 5,
        date: "9/10/2024",
        warehouse: "Ombor Andijon",
        receiver: "Aziz U.",
        supplier: "Rustam P.",
        totalAmount: { amount: 80000000, currency: "UZS" },
        paid: { amount: 50000000, currency: "UZS" },
        remaining: { amount: 30000000, currency: "UZS" },
      },
      {
        id: 6,
        date: "9/25/2024",
        warehouse: "Ombor D",
        receiver: "Sanjar T.",
        supplier: "Bekzod H.",
        totalAmount: { amount: 40000000, currency: "UZS" },
        paid: { amount: 30000000, currency: "UZS" },
        remaining: { amount: 10000000, currency: "UZS" },
      },
      {
        id: 7,
        date: "9/28/2024",
        warehouse: "Ombor Asosiy",
        receiver: "Nodir F.",
        supplier: "Anvar Q.",
        totalAmount: { amount: 35000000, currency: "UZS" },
        paid: { amount: 20000000, currency: "UZS" },
        remaining: { amount: 15000000, currency: "UZS" },
      },
    ],
  },
];

const ContractorsPage = () => {
  const [contractors] = useState<ContractorItem[]>(mockContractors);
  const [expandedRows, setExpandedRows] = useState<number[]>([]);
  const [searchText, setSearchText] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    companyName: "",
    contactPerson: "",
    phone: "",
    address: "",
    debitAmount: "",
    debitCurrency: "UZS",
    creditAmount: "",
    creditCurrency: "UZS",
  });

  const toggleRow = (id: number) => {
    setExpandedRows((prev) =>
      prev.includes(id) ? prev.filter((rowId) => rowId !== id) : [...prev, id]
    );
  };

  const handleCreateContractor = () => {
    setCreateModalOpen(true);
  };

  const handleSaveContractor = () => {
    console.log("Save Contractor:", formData);
    setCreateModalOpen(false);
    // Reset form
    setFormData({
      companyName: "",
      contactPerson: "",
      phone: "",
      address: "",
      debitAmount: "",
      debitCurrency: "UZS",
      creditAmount: "",
      creditCurrency: "UZS",
    });
  };

  const filteredContractors = contractors.filter((contractor) =>
    contractor.companyName.toLowerCase().includes(searchText.toLowerCase()) ||
    contractor.contactPerson.toLowerCase().includes(searchText.toLowerCase()) ||
    contractor.phone.includes(searchText)
  );

  return (
    <div className="w-full h-full flex flex-col">
      {/* Header */}
      <div className="bg-white border-b shadow-sm py-4 px-6 flex-shrink-0">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold">Kontragentlar</h1>
          <Button
            onClick={handleCreateContractor}
            className="flex items-center gap-2 bg-black hover:bg-gray-800 text-white h-10 px-4"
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
              {filteredContractors.map((contractor) => (
                <>
                  {/* Main Row */}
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
                    <td className="py-4 px-4 font-medium">{contractor.companyName}</td>
                    <td className="py-4 px-4 text-gray-600">{contractor.contactPerson}</td>
                    <td className="py-4 px-4 text-gray-600">{contractor.phone}</td>
                    <td className="py-4 px-4 text-gray-600">{contractor.address}</td>
                    <td className="py-4 px-4">
                      <div className="font-medium">
                        {contractor.debit.currency}
                      </div>
                      <div className="text-sm">
                        {contractor.debit.amount.toLocaleString()}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-medium">
                        {contractor.credit.currency}
                      </div>
                      <div className="text-sm">
                        {contractor.credit.amount.toLocaleString()}
                      </div>
                    </td>
                  </tr>

                  {/* Expanded Row */}
                  {expandedRows.includes(contractor.id) &&
                    contractor.transactions &&
                    contractor.transactions.length > 0 && (
                      <tr key={`expanded-${contractor.id}`}>
                        <td colSpan={7} className="p-0">
                          <div className="bg-gray-900 text-white">
                            {contractor.transactions.map((transaction) => (
                              <div
                                key={transaction.id}
                                className="grid grid-cols-7 gap-4 py-4 px-4"
                              >
                                <div>
                                  <div className="text-xs text-gray-400 mb-1">SANA</div>
                                  <div className="text-sm font-medium">
                                    {transaction.date}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-xs text-gray-400 mb-1">OMBOR</div>
                                  <div className="text-sm font-medium">
                                    {transaction.warehouse}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-xs text-gray-400 mb-1">
                                    QABUL QILUVCHI
                                  </div>
                                  <div className="text-sm font-medium">
                                    {transaction.receiver}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-xs text-gray-400 mb-1">
                                    TA'MINOTCHI
                                  </div>
                                  <div className="text-sm font-medium">
                                    {transaction.supplier}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-xs text-gray-400 mb-1">
                                    UMUMIY SUMMA
                                  </div>
                                  <div className="text-sm font-medium">
                                    {transaction.totalAmount.currency}{" "}
                                    {transaction.totalAmount.amount.toLocaleString()}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-xs text-gray-400 mb-1">
                                    TO'LANGAN
                                  </div>
                                  <div className="text-sm font-medium">
                                    {transaction.paid.currency}{" "}
                                    {transaction.paid.amount.toLocaleString()}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-xs text-gray-400 mb-1">QOLGAN</div>
                                  <div className="text-sm font-medium">
                                    {transaction.remaining.currency}{" "}
                                    {transaction.remaining.amount.toLocaleString()}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                </>
              ))}
            </tbody>
          </table>

          {/* Empty State */}
          {filteredContractors.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <p className="text-lg">Kontragentlar topilmadi</p>
              <p className="text-sm mt-2">Qidiruv so'zini o'zgartiring yoki filterni o'chiring</p>
            </div>
          )}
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
                <Label htmlFor="companyName">Kompaniya nomi *</Label>
                <Input
                  id="companyName"
                  value={formData.companyName}
                  onChange={(e) =>
                    setFormData({ ...formData, companyName: e.target.value })
                  }
                  placeholder="Masalan: XYZ Texnika"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="contactPerson">Aloqa shaxsi *</Label>
                <Input
                  id="contactPerson"
                  value={formData.contactPerson}
                  onChange={(e) =>
                    setFormData({ ...formData, contactPerson: e.target.value })
                  }
                  placeholder="Masalan: Aziz R."
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="phone">Telefon *</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  placeholder="+998 XX XXX XX XX"
                  className="mt-1"
                />
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="address">Manzil *</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                  placeholder="Masalan: Toshkent, Sergeli tumani"
                  className="mt-1"
                />
              </div>
            </div>

            {/* Financial Info */}
            <div className="border-t pt-4 mt-4">
              <h3 className="font-semibold mb-3 text-lg">Moliyaviy ma'lumotlar</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Debit */}
                <div>
                  <Label htmlFor="debitAmount">Debit</Label>
                  <div className="flex gap-2 mt-1">
                    <Input
                      id="debitAmount"
                      type="number"
                      value={formData.debitAmount}
                      onChange={(e) =>
                        setFormData({ ...formData, debitAmount: e.target.value })
                      }
                      placeholder="0"
                      className="flex-1"
                    />
                    <Select
                      value={formData.debitCurrency}
                      onValueChange={(value) =>
                        setFormData({ ...formData, debitCurrency: value })
                      }
                    >
                      <SelectTrigger className="w-24">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="UZS">UZS</SelectItem>
                        <SelectItem value="USD">USD</SelectItem>
                        <SelectItem value="EUR">EUR</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Credit */}
                <div>
                  <Label htmlFor="creditAmount">Kredit</Label>
                  <div className="flex gap-2 mt-1">
                    <Input
                      id="creditAmount"
                      type="number"
                      value={formData.creditAmount}
                      onChange={(e) =>
                        setFormData({ ...formData, creditAmount: e.target.value })
                      }
                      placeholder="0"
                      className="flex-1"
                    />
                    <Select
                      value={formData.creditCurrency}
                      onValueChange={(value) =>
                        setFormData({ ...formData, creditCurrency: value })
                      }
                    >
                      <SelectTrigger className="w-24">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="UZS">UZS</SelectItem>
                        <SelectItem value="USD">USD</SelectItem>
                        <SelectItem value="EUR">EUR</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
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
                  companyName: "",
                  contactPerson: "",
                  phone: "",
                  address: "",
                  debitAmount: "",
                  debitCurrency: "UZS",
                  creditAmount: "",
                  creditCurrency: "UZS",
                });
              }}
            >
              Bekor qilish
            </Button>
            <Button
              onClick={handleSaveContractor}
              className="bg-black hover:bg-gray-800"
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
