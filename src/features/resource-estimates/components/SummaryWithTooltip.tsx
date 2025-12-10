import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface SummaryWithTooltipProps {
  totalAmount: number;
  usedTotal: number;
  moneyType: string;
  label?: string;
}

export const SummaryWithTooltip = ({
  totalAmount,
  usedTotal,
  moneyType,
  label = 'Жами:',
}: SummaryWithTooltipProps) => {
  const difference = totalAmount - usedTotal;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="bg-blue-50 border border-blue-200 px-4 py-1 rounded-md flex items-center gap-4 cursor-help">
            <h3 className="text-sm font-medium text-gray-700 whitespace-nowrap">
              {label}
            </h3>
            <p className="text-lg font-bold text-blue-600 truncate whitespace-nowrap">
              {totalAmount.toLocaleString()} {moneyType}
            </p>
          </div>
        </TooltipTrigger>
        <TooltipContent
          side="bottom"
          align="center"
          className="bg-white border border-gray-200 shadow-lg p-4 min-w-[200px]"
        >
          <div className="space-y-2">
            <div className="flex justify-between items-center gap-4">
              <span className="text-sm text-gray-600">Жами сумма:</span>
              <span className="text-sm font-semibold text-gray-900">
                {totalAmount.toLocaleString()} {moneyType}
              </span>
            </div>
            <div className="flex justify-between items-center gap-4">
              <span className="text-sm text-gray-600">Ишлатилган сумма:</span>
              <span className="text-sm font-semibold text-gray-900">
                {usedTotal.toLocaleString()} {moneyType}
              </span>
            </div>
            <div className="border-t border-gray-200 pt-2 mt-2">
              <div className="flex justify-between items-center gap-4">
                <span className="text-sm font-medium text-gray-700">Фарқ:</span>
                <span
                  className={`text-sm font-bold ${
                    difference >= 0
                      ? 'text-green-600'
                      : 'text-red-600'
                  }`}
                >
                  {difference.toLocaleString()} {moneyType}
                </span>
              </div>
            </div>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

