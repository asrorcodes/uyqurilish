import { Button } from "@/components/ui/button";

interface ViewCreatedWorkFooterProps {
  onClose: () => void;
}

export const ViewCreatedWorkFooter = ({
  onClose,
}: ViewCreatedWorkFooterProps) => {
  return (
    <div className="flex justify-end items-center pt-4 border-t">
      <Button variant="outline" onClick={onClose}>
        Ёпиш
      </Button>
    </div>
  );
};

