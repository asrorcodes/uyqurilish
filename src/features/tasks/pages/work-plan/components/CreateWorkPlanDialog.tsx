import React, { useState } from "react";
import { X } from "lucide-react";
import type { BuildingSection } from "@/types/buildSection";
import type { TaskPayload } from "../types/workPlan";
import { EditableCombobox } from "@/components/common/EditableCombobox";

interface CreateWorkPlanDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: TaskPayload) => void;
  buildingSections: BuildingSection[];
  categories: { label: string; value: string }[];
  units: { label: string; value: string }[];
}

const CreateWorkPlanDialog: React.FC<CreateWorkPlanDialogProps> = ({
  isOpen,
  onClose,
  onSubmit,
  buildingSections,
  categories,
  units,
}) => {
  const [buildingSectionId, setBuildingSectionId] = useState<number>(0);
  const [categoryName, setCategoryName] = useState<string>("");
  const [workCode, setWorkCode] = useState<string>("");
  const [workTypeName, setWorkTypeName] = useState<string>("");
  const [workTypeUnit, setWorkTypeUnit] = useState<string>("");
  const [amount, setAmount] = useState<number>(0);
  const [startDate, setStartDate] = useState<string>(
    new Date().toISOString().split("T")[0],
  );
  const [endDate, setEndDate] = useState<string>(
    new Date().toISOString().split("T")[0],
  );
  const [comment, setComment] = useState<string>("");

  const handleSubmit = () => {
    const payload: TaskPayload = {
      categoryName,
      workCode,
      workTypeName,
      workTypeUnit,
      amount,
      buildingSectionId,
      start: startDate,
      end: endDate,
      comment,
      items: []
    };

    onSubmit(payload);
    handleClose();
  };

  const handleClose = () => {
    // Reset form
    setBuildingSectionId(0);
    setCategoryName("Умумий");
    setWorkCode("");
    setWorkTypeName("");
    setWorkTypeUnit("дона");
    setAmount(0);
    setStartDate(new Date().toISOString().split("T")[0]);
    setEndDate(new Date().toISOString().split("T")[0]);
    setComment("");
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Янги иш қўшиш</h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {/* First Row: Building, Category, Resource Code */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Бино
              </label>
              <select
                value={buildingSectionId}
                onChange={(e) => setBuildingSectionId(Number(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
              >
                <option value={0}>Бино танланг</option>
                {buildingSections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Категория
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
                Ресурс коди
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

          {/* Second Row: Task Name, Unit, Amount */}
          <div className="grid grid-cols-[2fr,1fr,1fr] gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Иш номи
              </label>
              <input
                type="text"
                value={workTypeName}
                onChange={(e) => setWorkTypeName(e.target.value)}
                placeholder="Вазифа номини киритинг"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Бирлик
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
                Миқдор
              </label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200 bg-gray-50">
          <button
            onClick={handleClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
          >
            Бекор қилиш
          </button>
          <button
            onClick={handleSubmit}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors"
          >
            Иш қўшиш
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateWorkPlanDialog;
