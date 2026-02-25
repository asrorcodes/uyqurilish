/**
 * Доскада хатолик юз берганда кўрсатиладиган блок ва "Қайта юклаш" тугмаси.
 */
export interface BoardErrorStateProps {
  /** Хатолик хабари (масалан API дан келган матн) */
  message?: string;
  /** "Қайта юклаш" босилганда чақирилади */
  onRetry?: () => void;
  /** Сарлавха (default: "Хатолик юз берди") */
  title?: string;
  /** Тугма матни (default: "Қайта юклаш") */
  retryLabel?: string;
}

const defaultTitle = "Хатолик юз берди";
const defaultRetryLabel = "Қайта юклаш";

export function BoardErrorState({
  message,
  onRetry,
  title = defaultTitle,
  retryLabel = defaultRetryLabel,
}: BoardErrorStateProps) {
  return (
    <div className="h-full flex items-center justify-center">
      <div className="text-center space-y-4">
        <div className="text-red-600 text-lg font-semibold">{title}</div>
        {message && <div className="text-sm text-gray-600">{message}</div>}
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="px-4 py-2 bg-[#635bff] text-white rounded-lg hover:bg-[#5548d9] transition-colors text-sm font-medium"
          >
            {retryLabel}
          </button>
        )}
      </div>
    </div>
  );
}
