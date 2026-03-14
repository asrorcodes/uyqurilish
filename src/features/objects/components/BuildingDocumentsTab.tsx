/**
 * Hujjatlar tab — obyekt hujjatlari: Shartnoma, Fayllar, Rasmlar bo‘limlari.
 * Har bir bo‘lim alohida blok (tegma-tag), 10+ fayl/rasm uchun joy.
 */
import { FileText, Image as ImageIcon } from "lucide-react";

export interface BuildingDocumentsTabProps {
  buildingId: number | null;
  /** Kelajakda: shartnoma fayllari */
  contractFiles?: Array<{ name: string; url: string }>;
  /** Kelajakda: umumiy fayllar */
  files?: Array<{ name: string; url: string }>;
  /** Kelajakda: rasmlar */
  images?: Array<{ name: string; url: string }>;
}

function DocumentSectionBlock({
  title,
  icon: Icon,
  items,
  emptyLabel = "Файл",
}: {
  title: string;
  icon: React.ElementType;
  items: Array<{ name: string; url: string }>;
  emptyLabel?: string;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-200 bg-gray-50">
        <div className="w-9 h-9 rounded-lg bg-gray-200 flex items-center justify-center text-gray-600">
          <Icon className="w-5 h-5" />
        </div>
        <h3 className="font-semibold text-gray-900">{title}</h3>
        {items.length > 0 && (
          <span className="text-sm text-gray-500">({items.length} та)</span>
        )}
      </div>
      <div className="p-4 min-h-[140px]">
        {items.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {items.map((f, i) => (
              <a
                key={i}
                href={f.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 p-2 rounded-lg border border-gray-100 hover:bg-gray-50 hover:border-gray-200 transition-colors text-left"
              >
                <Icon className="w-4 h-4 flex-shrink-0 text-gray-500" />
                <span className="text-sm text-gray-800 truncate" title={f.name}>
                  {f.name}
                </span>
              </a>
            ))}
          </div>
        ) : (
          <div className="h-[120px] border-2 border-dashed border-gray-200 rounded-lg flex flex-col items-center justify-center text-gray-400 bg-gray-50/50">
            <Icon className="w-10 h-10 mb-2" />
            <span className="text-sm">{emptyLabel}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export function BuildingDocumentsTab({
  buildingId,
  contractFiles = [],
  files = [],
  images = [],
}: BuildingDocumentsTabProps) {
  return (
    <div className="space-y-6">
      {/* Шартнома — биринчи блок */}
      <DocumentSectionBlock
        title="Шартнома"
        icon={FileText}
        items={contractFiles}
        emptyLabel="Шартнома файлини юкланг"
      />

      {/* Файллар — иккинчи блок */}
      <DocumentSectionBlock
        title="Файллар"
        icon={FileText}
        items={files}
        emptyLabel="Файл юкланг"
      />

      {/* Расмлар — учинчи блок */}
      <DocumentSectionBlock
        title="Расмлар"
        icon={ImageIcon}
        items={images}
        emptyLabel="Расм юкланг"
      />

      {buildingId == null && (
        <p className="text-sm text-gray-500">Объект танланмаган.</p>
      )}
    </div>
  );
}
