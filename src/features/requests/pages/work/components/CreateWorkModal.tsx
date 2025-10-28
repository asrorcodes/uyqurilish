import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
  } from "@/components/ui/dialog";
  import { Button } from "@/components/ui/button";
  import { Input } from "@/components/ui/input";
  
  type Props = {
    open: boolean;
    onClose: () => void;
  };
  
  const CreateWorkModal = ({ open, onClose }: Props) => {
    return (
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle>Янги иш сўрови қўшиш</DialogTitle>
          </DialogHeader>
  
          <div className="space-y-3">
            <Input placeholder="Иш номи" />
            <Input placeholder="Тавсиф (Description)" />
          </div>
  
          <DialogFooter className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={onClose}>
              Бекор қилиш
            </Button>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white">
              Сақлаш
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  };
  
  export default CreateWorkModal;
  