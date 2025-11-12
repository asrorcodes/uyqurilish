import { Skeleton } from "@/components/ui/skeleton";

interface LoadingSpinnerProps {
  message?: string;
  showSkeletons?: boolean;
}

export const LoadingSpinner = ({ 
  message = "Юкланмоқда...", 
  showSkeletons = true 
}: LoadingSpinnerProps) => {
  return (
    <div className="flex flex-col items-center justify-center py-16 space-y-6">
      <div className="relative">
        <div className="w-16 h-16 border-4 border-gray-200 border-t-blue-600 rounded-full animate-spin"></div>
      </div>

      <div className="text-center space-y-2">
        <p className="text-lg font-semibold text-gray-700">{message}</p>
      </div>

      {showSkeletons && (
        <div className="w-full max-w-4xl space-y-3 mt-8">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      )}
    </div>
  );
};

