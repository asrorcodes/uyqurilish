import { X } from "lucide-react";

interface ErrorDisplayProps {
  message: string;
  title?: string;
}

export const ErrorDisplay = ({ 
  message, 
  title = "Хатолик юз берди" 
}: ErrorDisplayProps) => {
  return (
    <div className="flex flex-col items-center justify-center py-16">
      <div className="text-center space-y-4">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto">
          <X size={32} className="text-red-600" />
        </div>
        <div>
          <p className="text-lg font-semibold text-gray-900">{title}</p>
          <p className="text-sm text-red-600 mt-2">{message}</p>
        </div>
      </div>
    </div>
  );
};

