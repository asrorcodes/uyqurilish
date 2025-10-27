import { Plus, Pencil } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/common/DataTable";
import type { DataTableConfig } from "@/components/common/DataTable/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface PermissionItem {
  id: number;
  type: "ISH" | "MATERIAL" | "PUL";
  fromRole: string;
  toRole: string;
  sourceType: string | null;
  moneyRequest: string | null;
  materialRequestFrom: string | null;
  materialRequestTo: string | null;
  materialReturnFrom: string | null;
  materialReturnTo: string | null;
}

// Mock data
const mockPermissions: PermissionItem[] = [
  {
    id: 1,
    type: "ISH",
    fromRole: "Menedjer",
    toRole: "Xodim",
    sourceType: "Ombor",
    moneyRequest: "Moliya",
    materialRequestFrom: "Administrator",
    materialRequestTo: "Ustoz",
    materialReturnFrom: "Omborchi",
    materialReturnTo: "Nazoratchi",
  },
  {
    id: 2,
    type: "MATERIAL",
    fromRole: "Administrator",
    toRole: "Obyekt",
    sourceType: "Obyekt",
    moneyRequest: "Moliya",
    materialRequestFrom: null,
    materialRequestTo: null,
    materialReturnFrom: null,
    materialReturnTo: null,
  },
  {
    id: 3,
    type: "PUL",
    fromRole: "Moliya",
    toRole: "Menedjer",
    sourceType: null,
    moneyRequest: null,
    materialRequestFrom: null,
    materialRequestTo: null,
    materialReturnFrom: null,
    materialReturnTo: null,
  },
];

const PermissionsPage = () => {
  const [permissions] = useState<PermissionItem[]>(mockPermissions);
  const [selectedRows, setSelectedRows] = useState<number[]>([]);

  // Modal states
  const [workModalOpen, setWorkModalOpen] = useState(false);
  const [materialModalOpen, setMaterialModalOpen] = useState(false);
  const [moneyModalOpen, setMoneyModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PermissionItem | null>(null);

  const handleAddWork = () => {
    setWorkModalOpen(true);
  };

  const handleAddMaterial = () => {
    setMaterialModalOpen(true);
  };

  const handleAddMoney = () => {
    setMoneyModalOpen(true);
  };

  const handleEdit = (row: PermissionItem) => {
    setEditingItem(row);
    setEditModalOpen(true);
  };

  const handleSelectRow = (id: number | string) => {
    const numId = typeof id === "string" ? parseInt(id) : id;
    setSelectedRows((prev) =>
      prev.includes(numId)
        ? prev.filter((rowId) => rowId !== numId)
        : [...prev, numId]
    );
  };

  const handleSelectAll = (select: boolean) => {
    setSelectedRows(select ? permissions.map((p) => p.id) : []);
  };

  const handleSaveWork = () => {
    console.log("Save Work Permission");
    setWorkModalOpen(false);
  };

  const handleSaveMaterial = () => {
    console.log("Save Material Permission");
    setMaterialModalOpen(false);
  };

  const handleSaveMoney = () => {
    console.log("Save Money Permission");
    setMoneyModalOpen(false);
  };

  const handleSaveEdit = () => {
    console.log("Save Edit:", editingItem);
    setEditModalOpen(false);
    setEditingItem(null);
  };

  const tableConfig: DataTableConfig<PermissionItem> = {
    columns: [
      {
        id: "type",
        label: "TURЪ",
        accessor: "type",
        width: 8,
        render: (value) => {
          const typeColors = {
            ISH: "bg-blue-100 text-blue-700",
            MATERIAL: "bg-purple-100 text-purple-700",
            PUL: "bg-green-100 text-green-700",
          };

          const typeLabels = {
            ISH: "Ish",
            MATERIAL: "Material",
            PUL: "Pul",
          };

          return (
            <span
              className={`px-3 py-1 rounded-md text-xs font-medium ${
                typeColors[value as keyof typeof typeColors]
              }`}
            >
              {typeLabels[value as keyof typeof typeLabels]}
            </span>
          );
        },
      },
      {
        id: "fromRole",
        label: "KIMDAN ROLI",
        accessor: "fromRole",
        width: 10,
        render: (value) => (
          <span className="text-green-600 font-medium">{value}</span>
        ),
      },
      {
        id: "toRole",
        label: "KIMGA ROLI",
        accessor: "toRole",
        width: 10,
        render: (value) => (
          <span className="text-purple-600 font-medium">{value}</span>
        ),
      },
      {
        id: "sourceType",
        label: "MANBA TURЪ",
        accessor: "sourceType",
        width: 8,
        render: (value) => (
          <span className="text-orange-600 font-medium">{value || "-"}</span>
        ),
      },
      {
        id: "moneyRequest",
        label: "PUL SU'RASH",
        accessor: "moneyRequest",
        width: 8,
        render: (value) => (
          <span className="text-blue-600 font-medium">{value || "-"}</span>
        ),
      },
      {
        id: "materialRequestFrom",
        label: "MATERIAL SU'RASH (KIMDAN)",
        accessor: "materialRequestFrom",
        width: 12,
        render: (value) => (
          <span className="text-blue-600 font-medium">{value || "-"}</span>
        ),
      },
      {
        id: "materialRequestTo",
        label: "MATERIAL SU'RASH (KIMGA)",
        accessor: "materialRequestTo",
        width: 12,
        render: (value) => (
          <span className="text-blue-600 font-medium">{value || "-"}</span>
        ),
      },
      {
        id: "materialReturnFrom",
        label: "MATERIAL ҚАЙТАРИШ (KIMDAN)",
        accessor: "materialReturnFrom",
        width: 12,
        render: (value) => (
          <span className="text-blue-600 font-medium">{value || "-"}</span>
        ),
      },
      {
        id: "materialReturnTo",
        label: "MATERIAL ҚАЙТАРИШ (KIMGA)",
        accessor: "materialReturnTo",
        width: 12,
        render: (value) => (
          <span className="text-blue-600 font-medium">{value || "-"}</span>
        ),
      },
    ],
    actions: [
      {
        label: "Tahrirlash",
        icon: <Pencil size={16} />,
        variant: "outline",
        onClick: (row) => handleEdit(row),
        show: () => true,
      },
    ],
    enableSelection: true,
    enablePagination: false,
  };

  return (
    <div className="w-full h-full flex flex-col">
      {/* Header with Buttons */}
      <div className="bg-white border-b shadow-sm py-3 px-4 flex-shrink-0">
        <div className="flex justify-end items-center gap-3 flex-wrap">
          <Button
            onClick={handleAddWork}
            className="flex items-center gap-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white h-9"
          >
            <Plus size={16} />
            Ish ruxsat yaratish
          </Button>
          <Button
            onClick={handleAddMaterial}
            className="flex items-center gap-2 bg-[#EC4899] hover:bg-[#DB2777] text-white h-9"
          >
            <Plus size={16} />
            Material ruxsat yaratish
          </Button>
          <Button
            onClick={handleAddMoney}
            className="flex items-center gap-2 bg-[#10B981] hover:bg-[#059669] text-white h-9"
          >
            <Plus size={16} />
            Pul su'rash yaratish
          </Button>
        </div>
      </div>

      {/* Table - Full Height */}
      <div className="flex-1 overflow-auto">
        <DataTable
          data={permissions}
          config={tableConfig}
          selectedRows={selectedRows}
          onSelectRow={handleSelectRow}
          onSelectAll={handleSelectAll}
        />
      </div>

      {/* Work Permission Modal */}
      <Dialog open={workModalOpen} onOpenChange={setWorkModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">
              Ish ruxsat yaratish
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="work-from-role">Kimdan roli *</Label>
                <Select>
                  <SelectTrigger id="work-from-role">
                    <SelectValue placeholder="Rolni tanlang" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="menedjer">Menedjer</SelectItem>
                    <SelectItem value="admin">Administrator</SelectItem>
                    <SelectItem value="moliya">Moliya</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="work-to-role">Kimga roli *</Label>
                <Select>
                  <SelectTrigger id="work-to-role">
                    <SelectValue placeholder="Rolni tanlang" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="xodim">Xodim</SelectItem>
                    <SelectItem value="obyekt">Obyekt</SelectItem>
                    <SelectItem value="menedjer">Menedjer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setWorkModalOpen(false)}>
              Bekor qilish
            </Button>
            <Button onClick={handleSaveWork} className="bg-[#4F46E5] hover:bg-[#4338CA]">
              Saqlash
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Material Permission Modal */}
      <Dialog open={materialModalOpen} onOpenChange={setMaterialModalOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">
              Material ruxsat yaratish
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="mat-from-role">Kimdan roli *</Label>
                <Select>
                  <SelectTrigger id="mat-from-role">
                    <SelectValue placeholder="Rolni tanlang" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Administrator</SelectItem>
                    <SelectItem value="menedjer">Menedjer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="mat-to-role">Kimga roli *</Label>
                <Select>
                  <SelectTrigger id="mat-to-role">
                    <SelectValue placeholder="Rolni tanlang" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="obyekt">Obyekt</SelectItem>
                    <SelectItem value="xodim">Xodim</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="mat-source">Manba turi</Label>
                <Select>
                  <SelectTrigger id="mat-source">
                    <SelectValue placeholder="Manba turini tanlang" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ombor">Ombor</SelectItem>
                    <SelectItem value="obyekt">Obyekt</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="mat-money">Pul su'rash</Label>
                <Select>
                  <SelectTrigger id="mat-money">
                    <SelectValue placeholder="Rolni tanlang" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="moliya">Moliya</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="border-t pt-4 mt-4">
              <h3 className="font-semibold mb-3">Material su'rash</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="req-from">Kimdan</Label>
                  <Select>
                    <SelectTrigger id="req-from">
                      <SelectValue placeholder="Rolni tanlang" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Administrator</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="req-to">Kimga</Label>
                  <Select>
                    <SelectTrigger id="req-to">
                      <SelectValue placeholder="Rolni tanlang" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ustoz">Ustoz</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <div className="border-t pt-4 mt-4">
              <h3 className="font-semibold mb-3">Material qaytarish</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="ret-from">Kimdan</Label>
                  <Select>
                    <SelectTrigger id="ret-from">
                      <SelectValue placeholder="Rolni tanlang" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="omborchi">Omborchi</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="ret-to">Kimga</Label>
                  <Select>
                    <SelectTrigger id="ret-to">
                      <SelectValue placeholder="Rolni tanlang" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="nazoratchi">Nazoratchi</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMaterialModalOpen(false)}>
              Bekor qilish
            </Button>
            <Button onClick={handleSaveMaterial} className="bg-[#EC4899] hover:bg-[#DB2777]">
              Saqlash
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Money Request Modal */}
      <Dialog open={moneyModalOpen} onOpenChange={setMoneyModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">
              Pul su'rash yaratish
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="money-from-role">Kimdan roli *</Label>
                <Select>
                  <SelectTrigger id="money-from-role">
                    <SelectValue placeholder="Rolni tanlang" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="moliya">Moliya</SelectItem>
                    <SelectItem value="admin">Administrator</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="money-to-role">Kimga roli *</Label>
                <Select>
                  <SelectTrigger id="money-to-role">
                    <SelectValue placeholder="Rolni tanlang" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="menedjer">Menedjer</SelectItem>
                    <SelectItem value="xodim">Xodim</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMoneyModalOpen(false)}>
              Bekor qilish
            </Button>
            <Button onClick={handleSaveMoney} className="bg-[#10B981] hover:bg-[#059669]">
              Saqlash
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">
              Ruxsatni tahrirlash
            </DialogTitle>
          </DialogHeader>
          {editingItem && (
            <div className="space-y-4 py-4">
              <div className="bg-gray-100 p-3 rounded-lg">
                <span className="text-sm font-medium">Turi: </span>
                <span
                  className={`px-3 py-1 rounded-md text-xs font-medium ${
                    editingItem.type === "ISH"
                      ? "bg-blue-100 text-blue-700"
                      : editingItem.type === "MATERIAL"
                      ? "bg-purple-100 text-purple-700"
                      : "bg-green-100 text-green-700"
                  }`}
                >
                  {editingItem.type === "ISH"
                    ? "Ish"
                    : editingItem.type === "MATERIAL"
                    ? "Material"
                    : "Pul"}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Kimdan roli</Label>
                  <Select defaultValue={editingItem.fromRole.toLowerCase()}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="menedjer">Menedjer</SelectItem>
                      <SelectItem value="admin">Administrator</SelectItem>
                      <SelectItem value="moliya">Moliya</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Kimga roli</Label>
                  <Select defaultValue={editingItem.toRole.toLowerCase()}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="xodim">Xodim</SelectItem>
                      <SelectItem value="obyekt">Obyekt</SelectItem>
                      <SelectItem value="menedjer">Menedjer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {editingItem.type === "MATERIAL" && (
                  <>
                    <div>
                      <Label>Manba turi</Label>
                      <Input defaultValue={editingItem.sourceType || ""} />
                    </div>
                    <div>
                      <Label>Pul su'rash</Label>
                      <Input defaultValue={editingItem.moneyRequest || ""} />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setEditModalOpen(false);
                setEditingItem(null);
              }}
            >
              Bekor qilish
            </Button>
            <Button onClick={handleSaveEdit} className="bg-blue-600 hover:bg-blue-700">
              Saqlash
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PermissionsPage;
