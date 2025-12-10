import type { BoardWorkItem } from '../types';

// Mock data - moved outside components to prevent recreation on each render
export const MOCK_CREATED: BoardWorkItem[] = [
  {
    id: 1,
    workType: 'Гипсакартон монтажи',
    workTypeId: 1,
    workCode: 'WRK-001',
    categoryName: 'Пол',
    unit: 'м²',
    unitId: 1,
    amount: 100,
    moneyType: 'UZS',
    moneyTypeId: 1,
    unitPrice: 0,
    status: 'CREATED',
    buildingName: 'Объект 1',
    buildingId: 1,
    buildingSectionName: '1-бўлим',
    buildingSectionId: 1,
    start: new Date().toISOString(),
    end: new Date().toISOString(),
    comment: null,
    progress: 0,
    completedAmount: 0,
    totalAmount: 100,
  },
];

export const MOCK_IN_PROGRESS: BoardWorkItem[] = [
  {
    id: 2,
    workType: 'Газоблок ўрнатиш',
    workTypeId: 2,
    workCode: 'WRK-002',
    categoryName: 'Перегорoдка',
    unit: 'м³',
    unitId: 2,
    amount: 50,
    moneyType: 'UZS',
    moneyTypeId: 1,
    unitPrice: 0,
    status: 'IN_PROGRESS',
    buildingName: 'Объект 1',
    buildingId: 1,
    buildingSectionName: '2-бўлим',
    buildingSectionId: 2,
    start: new Date().toISOString(),
    end: new Date().toISOString(),
    comment: null,
    progress: 40,
    completedAmount: 20,
    totalAmount: 50,
  },
];

export const MOCK_FINISHED: BoardWorkItem[] = [
  {
    id: 3,
    workType: 'Бўёқ ишлари',
    workTypeId: 3,
    workCode: 'WRK-003',
    categoryName: 'Отделка',
    unit: 'м²',
    unitId: 3,
    amount: 80,
    moneyType: 'UZS',
    moneyTypeId: 1,
    unitPrice: 0,
    status: 'FINISHED',
    buildingName: 'Объект 2',
    buildingId: 2,
    buildingSectionName: '1-бўлим',
    buildingSectionId: 1,
    start: new Date().toISOString(),
    end: new Date().toISOString(),
    comment: null,
    progress: 100,
    completedAmount: 80,
    totalAmount: 80,
  },
];

// Filter options - moved outside component
export const MOCK_BUILDINGS = [
  { id: 1, name: 'Объект 1' },
  { id: 2, name: 'Объект 2' },
] as const;

export const MOCK_SECTIONS = [
  { id: 1, name: '1-бўлим' },
  { id: 2, name: '2-бўлим' },
] as const;

export const MOCK_CATEGORIES = [
  { id: 1, name: 'Пол', color: 'yellow' },
  { id: 2, name: 'Отделка', color: 'blue' },
  { id: 3, name: 'Перегорoдка', color: 'purple' },
  { id: 4, name: 'Фасад', color: 'green' },
  { id: 5, name: 'Кровля', color: 'orange' },
  { id: 6, name: 'Сантехника', color: 'light-blue' },
  { id: 7, name: 'Электрика', color: 'red' },
] as const;

// Column configuration
export const COLUMN_CONFIG = [
  { status: 'CREATED' as const, title: 'Яратилди' },
  { status: 'IN_PROGRESS' as const, title: 'Жараёнда' },
  { status: 'FINISHED' as const, title: 'Якунланди' },
] as const;

