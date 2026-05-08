import React, { useState, useEffect } from "react";
import { X, Trash2 } from "lucide-react";
import type { BuildingSection } from "@/types/buildSection";
import type { SubResource, TaskPayload, WorkPlanData } from "../types/workPlan";
import { EditableCombobox } from "@/components/common/editable-combobox";
import FormattedNumberInput from "@/components/common/formatted-number-input";
import { getResourceTypes, type ResourceType } from "../api/workplanApi";
import { units as getUnitsApi } from "@/shared/common/unitsApi";

interface CreateWorkPlanDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: TaskPayload) => void;
  onDelete?: () => void;
  buildingSections: BuildingSection[];
  categories: { label: string; value: string }[];
  units: { label: string; value: string }[];
  initialBuildingSectionId?: number | null;
  hideBuildingSectionSelect?: boolean;
  resources?: Array<{
    id: number;
    name: string;
    code: string;
    category: string;
    category_id: number;
    unit: string;
    unitCode: string;
    unit_id: number;
    createdAt: string;
    updatedAt: string;
  }>;
  initialData?: WorkPlanData | null;
  moneyTypes?: Array<{ id: number; name: string; code: string }>;
}

const resourceTypes = [
  { label: "Материал", value: "MATERIAL" },
  { label: "Инструмент", value: "INSTRUMENT" },
  { label: "Техника", value: "TECHNIQUE" },
  { label: "Бошқа", value: "OTHER" },
];

const CreateWorkPlanDialog: React.FC<CreateWorkPlanDialogProps> = ({
  isOpen,
  onClose,
  onSubmit,
  onDelete,
  buildingSections,
  categories,
  units,
  initialBuildingSectionId = null,
  hideBuildingSectionSelect = false,
  initialData = null,
  moneyTypes = [],
}) => {
  const isEditMode = !!initialData;
  const [buildingSectionId, setBuildingSectionId] = useState<number>(0);
  const [categoryName, setCategoryName] = useState<string>("");
  const [workCode, setWorkCode] = useState<string>("");
  const [workTypeName, setWorkTypeName] = useState<string>("");
  const [workTypeUnit, setWorkTypeUnit] = useState<string>("");
  const [amount, setAmount] = useState<number>(0);
  const [unitPrice, setUnitPrice] = useState<number>(0);
  const [startDate, setStartDate] = useState<string>(
    new Date().toISOString().split("T")[0],
  );
  const [endDate, setEndDate] = useState<string>(
    new Date().toISOString().split("T")[0],
  );
  const [comment, setComment] = useState<string>("");
  const [subResources, setSubResources] = useState<SubResource[]>([]);
  const [nextId, setNextId] = useState<number>(-1); // Yangi itemlar uchun manfiy ID
  const [resourcesCache, setResourcesCache] = useState<
    Record<string, ResourceType[]>
  >({});
  const [unitsTypeCache, setUnitsTypeCache] = useState<
    Record<string, { label: string; value: string }[]>
  >({});

  const fetchResourcesForType = async (type: string) => {
    if (!resourcesCache[type]) {
      try {
        const res = await getResourceTypes({
          type: type as any,
          page: 0,
          size: 500,
        });
        setResourcesCache((prev) => ({ ...prev, [type]: res }));
      } catch (error) {
        console.error("Resources fetch error:", error);
      }
    }
    if (!unitsTypeCache[type]) {
      try {
        const res = await getUnitsApi(100, type);
        setUnitsTypeCache((prev) => ({
          ...prev,
          [type]: (res.data || []).map((u: any) => ({
            label: u.code,
            value: u.code,
          })),
        }));
      } catch (error) {
        console.error("Units fetch error:", error);
      }
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchResourcesForType("MATERIAL");
    }
  }, [isOpen]);

  useEffect(() => {
    if (initialData) {
      setBuildingSectionId(initialData.buildingSectionId);
      setCategoryName(initialData.categoryName);
      setWorkCode(initialData.workCode);
      setWorkTypeName(initialData.workTypeName);
      setWorkTypeUnit(initialData.workTypeUnit);
      setAmount(initialData.amount);
      setUnitPrice(initialData.unitPrice || 0);
      setStartDate(initialData.start);
      setEndDate(initialData.end);
      setComment(initialData.comment);

      const loadedResources: SubResource[] = initialData.items.map((item) => {
        fetchResourcesForType(item.type);
        return {
          id: item.id,
          type: item.type,
          resourceCode: item.resourceCode,
          resourceName: item.resourceName,
          unit: item.unit,
          amount: item.amount,
          unitPrice: item.unitPrice,
          moneyTypeId: item.moneyTypeId,
        };
      });

      setSubResources(loadedResources);
      setNextId(-1); // Yangi qo'shiladigan itemlar uchun manfiy ID boshlanadi
    }
  }, [initialData]);

  // Yangi ish yaratishda, agar tashqaridan bo'lim ID berilgan bo'lsa, shu bo'limni default sifatida o'rnatish
  useEffect(() => {
    if (!initialData && initialBuildingSectionId != null) {
      setBuildingSectionId(initialBuildingSectionId);
    }
  }, [initialBuildingSectionId, initialData]);

  const handleAddRow = () => {
    const newResource: SubResource = {
      id: nextId, // Manfiy ID → yangi item belgisi
      type: "MATERIAL",
      resourceCode: "",
      resourceName: "",
      unit: "",
      amount: 0,
      unitPrice: 0,
      moneyTypeId: 1,
    };
    setSubResources([...subResources, newResource]);
    setNextId(nextId - 1); // Manfiy yo'nalishda kamayadi
  };

  const handleDeleteRow = (id: number) => {
    setSubResources(subResources.filter((resource) => resource.id !== id));
  };

  const handleResourceChange = (
    id: number,
    field: keyof SubResource,
    value: any,
  ) => {
    if (field === "type") {
      fetchResourcesForType(value);
      setSubResources(
        subResources.map((resource) =>
          resource.id === id
            ? { ...resource, type: value, resourceName: "", resourceCode: "" }
            : resource,
        ),
      );
      return;
    }
    setSubResources(
      subResources.map((resource) =>
        resource.id === id ? { ...resource, [field]: value } : resource,
      ),
    );
  };

  const handleResourceNameChange = (id: number, name: string, type: string) => {
    const selectedResource = (resourcesCache[type] || []).find(
      (r) => r.name === name,
    );
    setSubResources(
      subResources.map((resource) =>
        resource.id === id
          ? {
              ...resource,
              resourceName: name,
              resourceCode: selectedResource
                ? selectedResource.code
                : resource.resourceCode,
              unit:
                selectedResource && selectedResource.unitCode
                  ? selectedResource.unitCode // unitCode = "pcs", unitOptions.value = unit.code
                  : resource.unit,
            }
          : resource,
      ),
    );
  };

  const calculateGrandTotal = () =>
    subResources.reduce(
      (total, resource) => total + resource.amount * resource.unitPrice,
      0,
    );

  const handleSubmit = () => {
    const uzsId = moneyTypes.find((m) => m.code === "UZS")?.id || 1;

    const payload: TaskPayload = {
      ...(isEditMode && initialData && { id: initialData.id }),
      categoryName,
      workCode,
      workTypeName,
      workTypeUnit,
      amount,
      unitPrice,
      moneyTypeId: uzsId,
      buildingSectionId,
      start: startDate,
      end: endDate,
      comment,
      items: subResources.map(({ id, ...rest }) => ({
        // Manfiy ID = yangi qo'shilgan item → null yuboriladi (backend create qiladi)
        // Musbat ID = backenddan kelgan real ID → shu ID yuboriladi (backend update qiladi)
        id: isEditMode ? (id < 0 ? null : id) : null,
        ...rest,
        moneyTypeId: uzsId,
      })),
    };
    onSubmit(payload);
    handleClose();
  };

  const handleClose = () => {
    setBuildingSectionId(0);
    setCategoryName("");
    setWorkCode("");
    setWorkTypeName("");
    setWorkTypeUnit("");
    setAmount(0);
    setUnitPrice(0);
    setStartDate(new Date().toISOString().split("T")[0]);
    setEndDate(new Date().toISOString().split("T")[0]);
    setComment("");
    setSubResources([]);
    setNextId(1);
    onClose();
  };

  const isFormValid = () => {
    if (
      buildingSectionId === 0 ||
      !categoryName.trim() ||
      !workCode.trim() ||
      !workTypeName.trim() ||
      !workTypeUnit.trim() ||
      amount <= 0 ||
      unitPrice <= 0
    ) {
      return false;
    }

    for (const res of subResources) {
      if (
        !res.type ||
        !res.resourceName.trim() ||
        !res.unit.trim() ||
        res.amount <= 0 ||
        res.unitPrice < 0
      ) {
        return false;
      }
    }

    return true;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">
            {isEditMode ? "Ишни таҳрирлаш" : "Янги иш қўшиш"}
          </h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {/* First Row */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            {!hideBuildingSectionSelect && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Бўлим <span className="text-red-500">*</span>
                </label>
                <select
                  value={buildingSectionId}
                  onChange={(e) => setBuildingSectionId(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                >
                  <option value={0}>Бўлим танланг</option>
                  {buildingSections.map((section) => (
                    <option key={section.id} value={section.id}>
                      {section.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Категория <span className="text-red-500">*</span>
              </label>
              <EditableCombobox
                value={categoryName}
                options={categories}
                onChange={setCategoryName}
                placeholder="Категория танланг"
                searchPlaceholder="Категория қидириш..."
                emptyMessage="Категория топилмади"
                allowCustomValue={true}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Ресурс коди <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={workCode}
                onChange={(e) => setWorkCode(e.target.value)}
                placeholder="мас. RC-001"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Second Row */}
          <div className="grid grid-cols-6 gap-4 mb-6">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Иш номи <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={workTypeName}
                onChange={(e) => setWorkTypeName(e.target.value)}
                placeholder="Вазифа номини kiритинг"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Бирлик <span className="text-red-500">*</span>
              </label>
              <EditableCombobox
                value={workTypeUnit}
                options={units}
                onChange={setWorkTypeUnit}
                placeholder="Бирлик танланг"
                searchPlaceholder="Бирлик қидириш..."
                emptyMessage="Бирлик топилмади"
                allowCustomValue={true}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Миқдор <span className="text-red-500">*</span>
              </label>
              <FormattedNumberInput
                value={amount}
                onChange={setAmount}
                allowDecimals={true}
                maxDigits={12}
                placeholder="Миқдор"
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Бirlik narx <span className="text-red-500">*</span>
              </label>
              <FormattedNumberInput
                value={unitPrice}
                onChange={setUnitPrice}
                allowDecimals={true}
                maxDigits={12}
                placeholder="Birlik narx"
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Jami
              </label>
              <div className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-700">
                {(amount * unitPrice).toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
            </div>
          </div>

          {/* Sub Resources Table */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-gray-700">Ресурслар</h3>
              <button
                onClick={handleAddRow}
                className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors"
              >
                <span className="text-lg">+</span> Ресурс қўшиш
              </button>
            </div>

            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Ресурс тури
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Код
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Номи
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Бирлик
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Миқдор
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Бирлик нарх
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Жами
                    </th>
                    <th className="px-3 py-2 w-10"></th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {subResources.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-3 py-8 text-center text-sm text-gray-500"
                      >
                        Хеч қандай ресурс қўшилмаган. Ресурсларни қўшиш учун
                        "Ресурс қўшиш" тугмасини босинг.
                      </td>
                    </tr>
                  ) : (
                    subResources.map((resource) => (
                      <tr key={resource.id} className="hover:bg-gray-50">
                        <td className="px-3 py-2">
                          <select
                            value={resource.type}
                            onChange={(e) =>
                              handleResourceChange(
                                resource.id,
                                "type",
                                e.target.value,
                              )
                            }
                            className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          >
                            {resourceTypes.map((type) => (
                              <option key={type.value} value={type.value}>
                                {type.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            value={resource.resourceCode}
                            onChange={(e) =>
                              handleResourceChange(
                                resource.id,
                                "resourceCode",
                                e.target.value,
                              )
                            }
                            placeholder="Код"
                            className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </td>
                        <td className="min-w-[180px] max-w-[250px] overflow-hidden px-3 py-2">
                          <EditableCombobox
                            value={resource.resourceName}
                            options={(resourcesCache[resource.type] || []).map(
                              (r) => ({
                                label: r.name,
                                value: r.name,
                              }),
                            )}
                            onChange={(val) =>
                              handleResourceNameChange(
                                resource.id,
                                val,
                                resource.type,
                              )
                            }
                            placeholder="Номи"
                            searchPlaceholder="Ресурс қидириш..."
                            emptyMessage="Ресурс топилмади"
                            allowCustomValue={true}
                            searchEnabled={true}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <EditableCombobox
                            value={resource.unit}
                            options={unitsTypeCache[resource.type] || []}
                            onChange={(val) =>
                              handleResourceChange(resource.id, "unit", val)
                            }
                            placeholder="Бирлик"
                            searchPlaceholder="Бирлик қидириш..."
                            emptyMessage="Бирлик топилмади"
                            allowCustomValue={true}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <FormattedNumberInput
                            value={resource.amount}
                            onChange={(val) =>
                              handleResourceChange(resource.id, "amount", val)
                            }
                            allowDecimals={true}
                            maxDigits={12}
                            placeholder="Миқдор"
                            className="w-full"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <FormattedNumberInput
                            value={resource.unitPrice}
                            onChange={(val) =>
                              handleResourceChange(
                                resource.id,
                                "unitPrice",
                                val,
                              )
                            }
                            allowDecimals={true}
                            maxDigits={12}
                            placeholder="Бирлик нарх"
                            className="w-full"
                          />
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-900">
                          {(
                            resource.amount * resource.unitPrice
                          ).toLocaleString()}
                        </td>
                        <td className="px-3 py-2">
                          <button
                            onClick={() => handleDeleteRow(resource.id)}
                            className="text-red-500 hover:text-red-700 transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              {subResources.length > 0 && (
                <div className="bg-gray-50 px-3 py-2 border-t border-gray-200 flex justify-end">
                  <span className="text-sm font-medium text-gray-700 mr-4">
                    Умумий миқдор:
                  </span>
                  <span className="text-sm font-semibold text-gray-900">
                    {calculateGrandTotal().toLocaleString()}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-gray-200 bg-gray-50">
          <div>
            {isEditMode && onDelete && (
              <button
                onClick={() => {
                  handleClose();
                  onDelete();
                }}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-red-500 hover:bg-red-600 rounded-md transition-colors"
              >
                <Trash2 size={15} />
                Ўчириш
              </button>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
            >
              Бекор қилиш
            </button>
            <button
              onClick={handleSubmit}
              disabled={!isFormValid()}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                isFormValid()
                  ? "bg-[#635bff] hover:bg-[#7200e0] text-white"
                  : "bg-gray-300 text-gray-500 cursor-not-allowed"
              }`}
            >
              {isEditMode ? "Сақлаш" : "Иш қўшиш"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateWorkPlanDialog;
