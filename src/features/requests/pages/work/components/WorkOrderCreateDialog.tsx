import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EditableCombobox } from '@/components/common/EditableCombobox';
import WorkOrderResourcePoolingForRequest from './WorkOrderResourcePoolingForRequest';
import {
  getWorkTypes,
  getChiefStaffs,
  type WorkType,
  type Staff,
} from '../api/workRequestApi';
import { getBuildingSectionsByBuildingId } from '@/shared/common/buildingSectionApi';
import { workCategories } from '@/shared/common/work-categories';
import { useUnits } from '@/hooks/common/useUnits';
import { useBuildings } from '@/hooks/common/useBuildings';
import type { WorkOrderCreateRequest } from '../types';
import type { BuildingSection } from '@/types/buildSection';
import type { WorkOrderResourceItemForRequest } from '../hooks/useWorkOrderResourcePoolingForRequest';

interface WorkOrderCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (
    data: WorkOrderCreateRequest
  ) => Promise<{ success: boolean; error?: string }>;
}

interface ResourceItem {
  resourceTypeId: number;
  unitPrice: number | null;
  amount: number;
  moneyTypeId: number;
  tab?: 'MATERIAL' | 'INSTRUMENT' | 'TECHNIQUE'; // Resource type for unitPrice logic
}

export const WorkOrderCreateDialog = ({
  open,
  onOpenChange,
  onSubmit,
}: WorkOrderCreateDialogProps) => {
  // Form states
  const [buildingId, setBuildingId] = useState<string>('');
  const [buildingSectionId, setBuildingSectionId] = useState<string>('');
  const [categoryName, setCategoryName] = useState<string>('');
  const [categoryId, setCategoryId] = useState<number>();
  const [workTypeName, setWorkTypeName] = useState<string>('');
  const [workCode, setWorkCode] = useState<string>('');
  const [unit, setUnit] = useState<string>('');
  const [boosId, setBoosId] = useState<string>('');
  const [amount, setAmount] = useState<number>(0);
  const [unitPrice, setUnitPrice] = useState<number>(0);
  const [start, setStart] = useState<string>('');
  const [end, setEnd] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  const [resourcePoolingOpen, setResourcePoolingOpen] = useState(false);
  const [selectedResources, setSelectedResources] = useState<ResourceItem[]>(
    []
  );

  // Refs for number inputs
  const amountInputRef = useRef<HTMLInputElement>(null);
  const unitPriceInputRef = useRef<HTMLInputElement>(null);

  // Lookup data states
  const [buildingSections, setBuildingSections] = useState<BuildingSection[]>(
    []
  );
  const [categories, setCategories] = useState<
    Array<{ id: number; name: string }>
  >([]);
  const [workTypes, setWorkTypes] = useState<WorkType[]>([]);
  const [tempWorkTypes, setTempWorkTypes] = useState<WorkType[]>([]);
  const [chiefStaffs, setChiefStaffs] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Get units from hook
  const { unit: units } = useUnits();
  // Get buildings from hook
  const { buildings, loading: buildingsLoading } = useBuildings();

  // Get today's date in YYYY-MM-DD format
  const getTodayDate = useCallback(() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, []);

  // Fetch lookup data
  useEffect(() => {
    if (open) {
      const fetchLookupData = async () => {
        setLoading(true);
        try {
          const [categoriesRes, workTypesRes, staffsRes] = await Promise.all([
            workCategories(1000),
            getWorkTypes({ size: 1000 }),
            getChiefStaffs(),
          ]);

          // workCategories returns { data: WorkCategoryItem[] }
          setCategories(categoriesRes.data || []);
          setWorkTypes(workTypesRes.data || []);
          setTempWorkTypes(workTypesRes.data || []);
          setChiefStaffs(staffsRes.data || []);

          // Set default date
          setStart(getTodayDate());
        } catch (err) {
          console.error('Error fetching lookup data:', err);
        } finally {
          setLoading(false);
        }
      };

      fetchLookupData();
    }
  }, [open, getTodayDate]);

  useEffect(() => {
    setTempWorkTypes(
      workTypes.filter((item) => {
        return item.category_id === categoryId;
      })
    );
  }, [categoryId]);

  // Fetch building sections when buildingId changes
  useEffect(() => {
    if (open && buildingId) {
      const fetchBuildingSections = async () => {
        try {
          const sectionsRes = await getBuildingSectionsByBuildingId(
            Number(buildingId),
            0,
            1000
          );
          setBuildingSections(sectionsRes.data || []);
        } catch (err) {
          console.error('Error fetching building sections:', err);
          setBuildingSections([]);
        }
      };

      fetchBuildingSections();
    } else {
      setBuildingSections([]);
      setBuildingSectionId(''); // Reset building section when building changes
    }
  }, [open, buildingId]);

  // Reset form when dialog closes
  useEffect(() => {
    if (!open) {
      setBuildingId('');
      setBuildingSectionId('');
      setCategoryName('');
      setWorkTypeName('');
      setWorkCode('');
      setUnit('');
      setBoosId('');
      setAmount(0);
      setUnitPrice(0);
      setStart(getTodayDate());
      setEnd('');
      setComment('');
      setSelectedResources([]);
      setErrors({});
    }
  }, [open, getTodayDate]);

  // Options for EditableCombobox
  const buildingOptions = useMemo(
    () =>
      buildings.map((building) => ({
        label: building.name,
        value: String(building.id),
      })),
    [buildings]
  );

  const buildingSectionOptions = useMemo(
    () =>
      buildingSections.map((section) => ({
        label: section.name,
        value: String(section.id),
      })),
    [buildingSections]
  );

  const categoryOptions = useMemo(
    () =>
      categories.map((cat) => ({
        label: cat.name,
        value: String(cat.id),
      })),
    [categories]
  );

  const workTypeOptions = useMemo(() => {
    return tempWorkTypes.map((wt) => ({
      label: wt.name,
      value: String(wt.id),
    }));
  }, [tempWorkTypes]);

  const chiefStaffOptions = useMemo(
    () =>
      chiefStaffs.map((staff) => ({
        label: staff.fullName,
        value: String(staff.id),
      })),
    [chiefStaffs]
  );

  const unitOptions = useMemo(
    () =>
      (units || []).map((u: any) => ({
        label: u.code,
        value: u.code,
      })),
    [units]
  );

  // Handle unit selection
  const handleUnitChange = useCallback((value: string) => {
    setUnit(value);
  }, []);

  // Format number with thousands separator
  const formatNumberDisplay = (value: number): string => {
    if (!value && value !== 0) return '';
    const num = Number(value);
    if (isNaN(num)) return '';
    // Format with comma as thousands separator
    return num.toLocaleString('en-US');
  };

  // Parse formatted number back to number
  const parseFormattedNumber = (value: string): number => {
    if (!value) return 0;
    // Remove all commas
    const cleaned = value.replace(/,/g, '');
    const num = Number(cleaned);
    return isNaN(num) ? 0 : num;
  };

  // Handle amount input change
  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Allow only numbers, commas, and decimal points
    const cleaned = value.replace(/[^\d.,]/g, '');
    const num = parseFormattedNumber(cleaned);
    setAmount(num);
  };

  // Handle unit price input change
  const handleUnitPriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Allow only numbers, commas, and decimal points
    const cleaned = value.replace(/[^\d.,]/g, '');
    const num = parseFormattedNumber(cleaned);
    setUnitPrice(num);
  };

  // Handle input focus - select all text
  const handleInputFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    e.target.select();
  };

  // Handle resource pooling save
  const handleResourcePoolingSave = useCallback(
    (payload: {
      materials: WorkOrderResourceItemForRequest[];
      instruments: WorkOrderResourceItemForRequest[];
      techniques: WorkOrderResourceItemForRequest[];
    }) => {
      const allResources: ResourceItem[] = [
        // Material va Instrument uchun unitPrice null bo'lishi kerak
        ...payload.materials.map((r) => {
          // getAllSelectedItems funksiyasida amount: quantities[item.resourceTypeId] ?? 0
          // Demak, r.amount mavjud bo'lishi kerak
          const amount = typeof r.amount === 'number' ? r.amount : 0;
          return {
            resourceTypeId: r.resourceTypeId,
            unitPrice: null, // Material uchun unitPrice null
            amount: amount,
            moneyTypeId: r.moneyTypeId || 1,
            tab: 'MATERIAL' as const,
          };
        }),
        ...payload.instruments.map((r) => {
          // getAllSelectedItems funksiyasida amount: quantities[item.resourceTypeId] ?? 0
          // Demak, r.amount mavjud bo'lishi kerak
          const amount = typeof r.amount === 'number' ? r.amount : 0;
          return {
            resourceTypeId: r.resourceTypeId,
            unitPrice: null, // Instrument uchun unitPrice null
            amount: amount,
            moneyTypeId: r.moneyTypeId || 1,
            tab: 'INSTRUMENT' as const,
          };
        }),
        // Technique uchun unitPrice bo'lishi kerak (price dan)
        ...payload.techniques.map((r) => {
          // getAllSelectedItems funksiyasida:
          // price: tab === "TECHNIQUE" ? (unitPrices[item.resourceTypeId] ?? item.price ?? 0) : (item.price ?? 0)
          // handleSave funksiyasida tab olib tashlanmoqda, lekin price saqlanmoqda
          // Demak, r.price mavjud bo'lishi kerak va har doim number bo'lishi kerak
          const amount = typeof r.amount === 'number' ? r.amount : 0;
          // r.price har doim number bo'lishi kerak (getAllSelectedItems funksiyasida qaytarilmoqda)
          // Agar r.price undefined/null bo'lsa, 0 ga teng bo'ladi
          const price = typeof r.price === 'number' ? r.price : 0;
          // Debug: console.log qo'shamiz
          if (price === 0) {
            console.warn('Technique resource price is 0:', {
              resourceTypeId: r.resourceTypeId,
              fullItem: r,
            });
          }
          return {
            resourceTypeId: r.resourceTypeId,
            unitPrice: price > 0 ? price : null, // Technique uchun unitPrice bo'lishi kerak
            amount: amount,
            moneyTypeId: r.moneyTypeId || 1,
            tab: 'TECHNIQUE' as const,
          };
        }),
      ];
      setSelectedResources(allResources);
      setResourcePoolingOpen(false);
    },
    []
  );

  // Validation
  const validate = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};

    if (!buildingId) {
      newErrors.buildingId = 'Объект номи мажбурий';
    }
    if (!buildingSectionId) {
      newErrors.buildingSectionId = 'Объект бўлими мажбурий';
    }
    if (!categoryName || !categoryName.trim()) {
      newErrors.categoryName = 'Категория мажбурий';
    }
    if (!workTypeName || !workTypeName.trim()) {
      newErrors.workTypeName = 'Иш тури мажбурий';
    }
    if (!workCode || !workCode.trim()) {
      newErrors.workCode = 'Иш коди мажбурий';
    }
    if (!unit || !unit.trim()) {
      newErrors.unit = 'Бирлик мажбурий';
    }
    if (!boosId) {
      newErrors.boosId = 'Масъул мажбурий';
    }
    if (!amount || amount <= 0) {
      newErrors.amount = 'Миқдор мусбат сон бўлиши керак';
    }
    if (!unitPrice || unitPrice <= 0) {
      newErrors.unitPrice = 'Бирлик нархи мусбат сон бўлиши керак';
    }
    if (!start) {
      newErrors.start = 'Бошланиш санаси мажбурий';
    }
    if (!end) {
      newErrors.end = 'Тугаш санаси мажбурий';
    }
    if (start && end && new Date(start) > new Date(end)) {
      newErrors.end = 'Тугаш санаси бошланиш санасидан кейин бўлиши керак';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [
    buildingId,
    buildingSectionId,
    categoryName,
    workTypeName,
    boosId,
    amount,
    start,
    end,
  ]);

  // Handle submit
  const handleSubmit = useCallback(async () => {
    if (!validate()) {
      return;
    }

    setSubmitting(true);
    try {
      const createData: WorkOrderCreateRequest = {
        buildingSectionId: Number(buildingSectionId),
        categoryName,
        workTypeName,
        workCode,
        unit,
        boosId: Number(boosId),
        amount,
        unitPrice,
        moneyTypeId: 1,
        start,
        end,
        comment: comment || undefined,
        resources: selectedResources.map((r) => ({
          resourceTypeId: r.resourceTypeId,
          // TECHNIQUE uchun unitPrice bo'lishi kerak, Material va Instrument uchun null
          unitPrice:
            r.tab === 'TECHNIQUE'
              ? r.unitPrice && r.unitPrice > 0
                ? r.unitPrice
                : null
              : null, // Material va Instrument uchun har doim null
          amount: r.amount,
          moneyTypeId: r.moneyTypeId,
        })),
      };

      const result = await onSubmit(createData);
      if (result.success) {
        onOpenChange(false);
      } else {
        setErrors({ submit: result.error || 'Хатолик юз берди' });
      }
    } catch (error: any) {
      setErrors({
        submit:
          error?.response?.data?.message || error.message || 'Хатолик юз берди',
      });
    } finally {
      setSubmitting(false);
    }
  }, [
    validate,
    buildingSectionId,
    categoryName,
    workTypeName,
    workCode,
    unit,
    boosId,
    amount,
    unitPrice,
    start,
    end,
    comment,
    selectedResources,
    onSubmit,
    onOpenChange,
  ]);

  // Check if form is valid
  const isFormValid = useMemo(() => {
    return (
      buildingId &&
      buildingSectionId &&
      categoryName &&
      categoryName.trim() &&
      workTypeName &&
      workTypeName.trim() &&
      workCode &&
      workCode.trim() &&
      unit &&
      unit.trim() &&
      boosId &&
      amount > 0 &&
      unitPrice > 0 &&
      start &&
      end &&
      new Date(start) <= new Date(end)
    );
  }, [
    buildingId,
    buildingSectionId,
    categoryName,
    workTypeName,
    boosId,
    amount,
    start,
    end,
  ]);

  return (
    <>
      <AlertDialog open={open} onOpenChange={onOpenChange}>
        <AlertDialogContent className="max-w-4xl max-h-[95vh] overflow-y-auto">
          <AlertDialogHeader className="sticky top-0 bg-white z-10 pb-4 border-b">
            <AlertDialogTitle className="text-xl font-semibold">
              Янги иш сўрови қўшиш
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              Иш сўрови учун маълумотларни тўлдиринг
            </AlertDialogDescription>
          </AlertDialogHeader>

          {loading ? (
            <div className="py-12 text-center text-gray-500 text-lg">
              Юкланмоқда...
            </div>
          ) : (
            <div className="space-y-6 py-4">
              {/* Error message */}
              {errors.submit && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {errors.submit}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Building Name */}
                <div className="space-y-2">
                  <label className="text-sm font-medium block">
                    Объект номи <span className="text-red-500">*</span>
                  </label>
                  <EditableCombobox
                    value={buildingId}
                    options={buildingOptions}
                    onChange={setBuildingId}
                    placeholder="Объект номини танланг"
                    searchPlaceholder="Қидириш..."
                    emptyMessage="Топилмади"
                    allowCustomValue={false}
                    disabled={buildingsLoading}
                  />
                  {errors.buildingId && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.buildingId}
                    </p>
                  )}
                </div>

                {/* Building Section */}
                <div className="space-y-2">
                  <label className="text-sm font-medium block">
                    Объект бўлими <span className="text-red-500">*</span>
                  </label>
                  <EditableCombobox
                    value={buildingSectionId}
                    options={buildingSectionOptions}
                    onChange={setBuildingSectionId}
                    placeholder={
                      buildingId
                        ? 'Объект бўлимини танланг'
                        : 'Аввал объект номини танланг'
                    }
                    searchPlaceholder="Қидириш..."
                    emptyMessage={
                      buildingId ? 'Топилмади' : 'Аввал объект номини танланг'
                    }
                    allowCustomValue={true}
                    disabled={!buildingId || buildingsLoading}
                  />
                  {errors.buildingSectionId && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.buildingSectionId}
                    </p>
                  )}
                </div>

                {/* Category */}
                <div className="space-y-2">
                  <label className="text-sm font-medium block">
                    Категория <span className="text-red-500">*</span>
                  </label>
                  <EditableCombobox
                    value={categoryName}
                    options={categoryOptions}
                    onChange={(val) => {
                      const categoryName = categories.find(
                        (item) => item.id === Number(val)
                      )!.name;
                      setCategoryId(Number(val));
                      setCategoryName(categoryName);
                    }}
                    placeholder="Категорияни танланг"
                    searchPlaceholder="Қидириш..."
                    emptyMessage="Топилмади"
                    allowCustomValue={true}
                  />
                  {errors.categoryName && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.categoryName}
                    </p>
                  )}
                </div>

                {/* Work Type */}
                <div className="space-y-2">
                  <label className="text-sm font-medium block">
                    Иш тури <span className="text-red-500">*</span>
                  </label>
                  <EditableCombobox
                    value={workTypeName}
                    options={workTypeOptions.map((opt) => ({
                      label: opt.label,
                      value: opt.label,
                    }))}
                    onChange={(value) => {
                      // Check if it's a work type from the list
                      const workType = workTypes.find(
                        (wt) => wt.name === value
                      );
                      if (workType) {
                        setWorkTypeName(workType.name);
                        setWorkCode(workType.code);
                        setUnit(workType.unit);
                      } else {
                        // Custom value - user typed new work type name
                        setWorkTypeName(value);
                      }
                    }}
                    placeholder="Иш турини танланг"
                    searchPlaceholder="Қидириш..."
                    emptyMessage="Топилмади"
                    allowCustomValue={true}
                  />
                  {errors.workTypeName && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.workTypeName}
                    </p>
                  )}
                </div>

                {/* Boss */}
                <div className="space-y-2">
                  <label className="text-sm font-medium block">
                    Масъул <span className="text-red-500">*</span>
                  </label>
                  <EditableCombobox
                    value={boosId}
                    options={chiefStaffOptions}
                    onChange={setBoosId}
                    placeholder="Масъулни танланг"
                    searchPlaceholder="Қидириш..."
                    emptyMessage="Топилмади"
                    allowCustomValue={true}
                  />
                  {errors.boosId && (
                    <p className="text-sm text-red-500 mt-1">{errors.boosId}</p>
                  )}
                </div>

                {/* Work Code */}
                <div className="space-y-2">
                  <label className="text-sm font-medium block">
                    Иш коди <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={workCode}
                    onChange={(e) => setWorkCode(e.target.value)}
                    placeholder="Иш коди"
                    className="w-full"
                  />
                  {errors.workCode && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.workCode}
                    </p>
                  )}
                </div>

                {/* Unit */}
                <div className="space-y-2">
                  <label className="text-sm font-medium block">
                    Бирлик <span className="text-red-500">*</span>
                  </label>
                  <EditableCombobox
                    value={unit}
                    options={unitOptions}
                    onChange={handleUnitChange}
                    placeholder="Бирликни танланг"
                    searchPlaceholder="Қидириш..."
                    emptyMessage="Топилмади"
                    allowCustomValue={true}
                  />
                  {errors.unit && (
                    <p className="text-sm text-red-500 mt-1">{errors.unit}</p>
                  )}
                </div>

                {/* Amount */}
                <div className="space-y-2">
                  <label className="text-sm font-medium block">
                    Миқдор <span className="text-red-500">*</span>
                  </label>
                  <Input
                    ref={amountInputRef}
                    type="text"
                    value={amount === 0 ? '' : formatNumberDisplay(amount)}
                    onChange={handleAmountChange}
                    onFocus={handleInputFocus}
                    placeholder="Миқдор"
                    className="w-full"
                  />
                  {errors.amount && (
                    <p className="text-sm text-red-500 mt-1">{errors.amount}</p>
                  )}
                </div>

                {/* Unit Price */}
                <div className="space-y-2">
                  <label className="text-sm font-medium block">
                    Бирлик нархи <span className="text-red-500">*</span>
                  </label>
                  <Input
                    ref={unitPriceInputRef}
                    type="text"
                    value={
                      unitPrice === 0 ? '' : formatNumberDisplay(unitPrice)
                    }
                    onChange={handleUnitPriceChange}
                    onFocus={handleInputFocus}
                    placeholder="Нарх"
                    className="w-full"
                  />
                  {errors.unitPrice && (
                    <p className="text-sm text-red-500 mt-1">
                      {errors.unitPrice}
                    </p>
                  )}
                </div>

                {/* Start Date */}
                <div className="space-y-2">
                  <label className="text-sm font-medium block">
                    Бошланиш санаси <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="date"
                    value={start}
                    onChange={(e) => setStart(e.target.value)}
                    min={getTodayDate()}
                    className="w-full"
                  />
                  {errors.start && (
                    <p className="text-sm text-red-500 mt-1">{errors.start}</p>
                  )}
                </div>

                {/* End Date */}
                <div className="space-y-2">
                  <label className="text-sm font-medium block">
                    Тугаш санаси <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="date"
                    value={end}
                    onChange={(e) => setEnd(e.target.value)}
                    min={start || getTodayDate()}
                    className="w-full"
                  />
                  {errors.end && (
                    <p className="text-sm text-red-500 mt-1">{errors.end}</p>
                  )}
                </div>
              </div>

              {/* Comment - Full width */}
              <div className="space-y-2">
                <label className="text-sm font-medium block">Изоҳ</label>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Қўшимча маълумот..."
                  className="w-full h-24 border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#635bff] focus:border-transparent resize-vertical"
                />
              </div>

              {/* Resources - Full width */}
              <div className="space-y-2">
                <label className="text-sm font-medium block">Ресурслар</label>
                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setResourcePoolingOpen(true)}
                    disabled={!buildingId}
                    className={`flex items-center gap-2 ${
                      buildingId
                        ? 'bg-[#635bff] hover:bg-[#1f1c5c] hover:text-white text-white'
                        : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    Ресурсларни бириктириш 
                  </Button>
                  {selectedResources.length > 0 && (
                    <span className="text-sm text-gray-600 bg-gray-100 px-3 py-1 rounded-full">
                      {selectedResources.length} та ресурс танланган
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          <AlertDialogFooter className="sticky bottom-0 bg-white pt-4 border-t mt-6">
            <AlertDialogCancel className="mr-2">Бекор қилиш</AlertDialogCancel>
            <Button
              onClick={handleSubmit}
              disabled={!isFormValid || submitting}
              className="bg-[#635bff] hover:bg-[#7200e0] text-white px-6"
            >
              {submitting ? 'Юкланмоқда...' : 'Сақлаш'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Resource Pooling Dialog */}
      <WorkOrderResourcePoolingForRequest
        open={resourcePoolingOpen}
        onOpenChange={setResourcePoolingOpen}
        onSave={handleResourcePoolingSave}
        buildingId={buildingId ? Number(buildingId) : undefined}
        workName={workTypeName}
      />
    </>
  );
};
