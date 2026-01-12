import React, { memo, useCallback } from 'react';
import { X } from 'lucide-react';
import type { HistoryItem } from '../types';

interface ChiefHistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: HistoryItem;
}

const ChiefHistoryDialogComponent: React.FC<ChiefHistoryDialogProps> = ({
  open,
  onOpenChange,
  data,
}) => {
  const handleClose = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  const formatNumber = useCallback((num: number) => {
    return new Intl.NumberFormat('uz-UZ').format(num);
  }, []);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">
                {data.fullName}
              </h2>
              <p className="text-sm text-gray-500 mt-1">{data.job}</p>
            </div>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
          {/* Аванслар тарихи */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Аванслар тарихи
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 border-b">
                      ИШ ТУРИ НОМИ
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 border-b">
                      САНА
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 border-b">
                      ОЛГАН АВАНС МИҚДОРИ
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 border-b">
                      ОЛГАН САНАСИ
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 border-b">
                      ИЗОҲИ
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.prePayments && data.prePayments.length > 0 ? (
                    data.prePayments.map((payment, index) => (
                      <tr key={index} className="border-b hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {payment.workType}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {payment.date}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {formatNumber(payment.made)} сўм
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {payment.date}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {payment.comment}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-4 py-12 text-center">
                        <div className="flex flex-col items-center justify-center text-gray-500">
                          <p className="text-sm">Маълумот мавжуд эмас</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Инструментлар тарихи */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Инструментлар тарихи
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 border-b">
                      ИШ ТУРИ НОМИ
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 border-b">
                      САНА
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 border-b">
                      ИНСТРУМЕНТ НОМИ
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 border-b">
                      МИҚДОРИ - НАРХИ
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-700 border-b">
                      УМУМИЙ СУММА
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.instruments && data.instruments.length > 0 ? (
                    data.instruments.map((instrument, index) => (
                      <tr key={index} className="border-b hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {instrument.workType}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {instrument.date}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {instrument.name}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {instrument.amount} x{' '}
                          {formatNumber(instrument.unitPrice)} сўм
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {formatNumber(instrument.total)} сўм
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-4 py-12 text-center">
                        <div className="flex flex-col items-center justify-center text-gray-500">
                          <p className="text-sm">Маълумот мавжуд эмас</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t flex justify-end">
          <button
            onClick={handleClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
          >
            Ёпиш
          </button>
        </div>
      </div>
    </div>
  );
};

export const ChiefHistoryDialog = memo(ChiefHistoryDialogComponent);
