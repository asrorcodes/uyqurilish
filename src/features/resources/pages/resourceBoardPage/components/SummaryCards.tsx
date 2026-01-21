import { Clock, Package, Send, CheckCircle2 } from 'lucide-react';

interface SummaryCardsProps {
  requestsCount: number;
  inProgressCount: number;
  sendCount: number;
  doneCount: number;
}

export function SummaryCards({
  requestsCount,
  inProgressCount,
  sendCount,
  doneCount,
}: SummaryCardsProps) {
  return (
    <div className="grid grid-cols-4 gap-4">
      {/* СЎРОВЛАР */}
      <div className="bg-gradient-to-br from-orange-50 to-orange-100/50 border border-orange-200/50 p-3 rounded-xl shadow-sm hover:shadow-md transition-all">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-orange-200/50 rounded-lg">
            <Clock className="size-5 text-orange-600" />
          </div>
          <p className="text-sm font-semibold text-orange-700">Сўровлар</p>
          <p className="text-2xl font-bold text-orange-900 ml-auto">
            {requestsCount}
          </p>
        </div>
      </div>

      {/* ЖАРАЁНДА */}
      <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 border border-blue-200/50 p-3 rounded-xl shadow-sm hover:shadow-md transition-all">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-blue-200/50 rounded-lg">
            <Package className="size-5 text-blue-600" />
          </div>
          <p className="text-sm font-semibold text-blue-700">Жараёнда</p>
          <p className="text-2xl font-bold text-blue-900 ml-auto">
            {inProgressCount}
          </p>
        </div>
      </div>

      {/* ЮБОРИЛДИ */}
      <div className="bg-gradient-to-br from-purple-50 to-purple-100/50 border border-purple-200/50 p-3 rounded-xl shadow-sm hover:shadow-md transition-all">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-purple-200/50 rounded-lg">
            <Send className="size-5 text-purple-600" />
          </div>
          <p className="text-sm font-semibold text-purple-700">Юборилди</p>
          <p className="text-2xl font-bold text-purple-900 ml-auto">
            {sendCount}
          </p>
        </div>
      </div>

      {/* ЯКУНЛАНДИ */}
      <div className="bg-gradient-to-br from-green-50 to-green-100/50 border border-green-200/50 p-3 rounded-xl shadow-sm hover:shadow-md transition-all">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-green-200/50 rounded-lg">
            <CheckCircle2 className="size-5 text-green-600" />
          </div>
          <p className="text-sm font-semibold text-green-700">Якунланди</p>
          <p className="text-2xl font-bold text-green-900 ml-auto">
            {doneCount}
          </p>
        </div>
      </div>
    </div>
  );
}
