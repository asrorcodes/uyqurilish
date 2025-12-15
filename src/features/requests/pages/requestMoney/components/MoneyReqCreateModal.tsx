import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';

interface MoneyReqCreateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  modalData: {
    moneyTypeId: number | null;
    moneyType: string;
    amount: number;
    madeAmount: number;
    comment: string;
  };
  onModalDataChange: (data: {
    moneyType: string;
    moneyTypeId: number | null;
    amount: number;
    madeAmount: number;
    comment: string;
  }) => void;
  permissions: {
    isMadeMoney: boolean;
    isUpdate: boolean;
    isUpdateStatus: boolean;
  };
  isEditing: boolean;
  moneysOptions: Array<{ label: string; value: string; id: number }>;
  onCreate: () => void;
  onClose: () => void;
}

export const MoneyReqCreateModal = ({
  open,
  onOpenChange,
  modalData,
  onModalDataChange,
  moneysOptions,
  onCreate,
  onClose,
  permissions,
  isEditing,
}: MoneyReqCreateModalProps) => {
  // Format number with spaces
  const formatNumber = (num: number) => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  const parseNumber = (str: string) => {
    return parseInt(str.replace(/\s/g, '')) || 0;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Пул сўраш</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="grid grid-cols-1 gap-4">
            <div>
              <Label htmlFor="amount">Сўралган сумма</Label>
              <Input
                disabled={isEditing}
                type="text"
                value={formatNumber(modalData.amount)}
                onChange={(e) => {
                  const num = parseNumber(e.target.value);
                  onModalDataChange({
                    ...modalData,
                    amount: num,
                  });
                }}
                placeholder="Сўралган сумма"
                className="w-full mt-1 text-xs"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4">
            <div>
              <Label htmlFor="madeAmount">Берилган сумма</Label>
              <Input
                disabled={!isEditing || (isEditing && !permissions.isMadeMoney && !permissions.isUpdateStatus)}
                type="text"
                value={formatNumber(modalData.madeAmount)}
                onChange={(e) => {
                  const num = parseNumber(e.target.value);
                  onModalDataChange({
                    ...modalData,
                    madeAmount: num,
                  });
                }}
                placeholder="Берилган сумма"
                className="w-full mt-1 text-xs"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div>
              <Label htmlFor="moneyType">Валюта</Label>
              <Select
                value={modalData.moneyType}
                onValueChange={(code) => {
                  const selected = moneysOptions.find((m) => m.value === code);

                  onModalDataChange({
                    ...modalData,
                    moneyType: code,
                    moneyTypeId: selected!.id,
                  });
                }}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Валютани танланг" />
                </SelectTrigger>


                <SelectContent>
                  {moneysOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Изоҳ - full width */}
          <div>
            <Label htmlFor="comment">Изоҳ</Label>
            <Textarea
              disabled={!permissions.isUpdate}
              id="comment"
              value={modalData.comment || ''}
              onChange={(e) =>
                onModalDataChange({ ...modalData, comment: e.target.value })
              }
              placeholder="Қўшимча маълумот"
              className="mt-1 resize-none"
              rows={4}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Бекор қилиш
          </Button>
          <Button
            onClick={onCreate}
            className="bg-[#635bff] hover:bg-[#7200e0] text-white"
          >
            {`${isEditing ? 'Тўлаш' : 'Пул сўраш'}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// import { Button } from '@/components/ui/button';
// import { Label } from '@/components/ui/label';
// import { Textarea } from '@/components/ui/textarea';
// import {
//   Dialog,
//   DialogContent,
//   DialogHeader,
//   DialogTitle,
//   DialogFooter,
// } from '@/components/ui/dialog';
// import {
//   Select,
//   SelectContent,
//   SelectItem,
//   SelectTrigger,
//   SelectValue,
// } from '@/components/ui/select';
// import FormattedNumberInput from '@/components/common/inputs/FormattedNumberInput';
// import { useAuthStore } from '@/features/auth/store/useAuthStore';

// interface MoneyReqCreateModalProps {
//   open: boolean;
//   onOpenChange: (open: boolean) => void;
//   modalData: {
//     moneyTypeId: number;
//     moneyType: string;
//     amount: number;
//     madeAmount: number;
//     comment: string;
//   };
//   onModalDataChange: (data: {
//     moneyType: string;
//     moneyTypeId: number;
//     amount: number;
//     madeAmount: number;
//     comment: string;
//   }) => void;
//   permissions: {
//     isMadeMoney: boolean;
//     isUpdate: boolean;
//     isUpdateStatus: boolean;
//   };
//   isEditing: boolean;
//   moneysOptions: Array<{ label: string; value: string; id: number }>;
//   onCreate: () => void;
//   onClose: () => void;
// }

// export const MoneyReqCreateModal = ({
//   open,
//   onOpenChange,
//   modalData,
//   onModalDataChange,
//   moneysOptions,
//   onCreate,
//   onClose,
//   permissions,
//   isEditing,
// }: MoneyReqCreateModalProps) => {
//   const { user } = useAuthStore();
//   const isAdmin = user?.roles?.includes('ADMIN') ?? false;
//   const isAccountant = user?.roles?.includes('ACCOUNTANT') ?? false;

//   return (
//     <Dialog open={open} onOpenChange={onOpenChange}>
//       <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
//         <DialogHeader>
//           <DialogTitle>Пул сўраш</DialogTitle>
//         </DialogHeader>


//         <div className="space-y-4 py-4">
//           <div className="grid grid-cols-1 gap-4">
//             <div>
//               <Label htmlFor="amount">Сўралган сумма</Label>
//               <FormattedNumberInput
//                 disabled={isEditing && permissions.isUpdate}
//                 value={modalData.amount}
//                 onChange={(num) =>
//                   onModalDataChange({
//                     ...modalData,
//                     amount: num,
//                   })
//                 }
//                 placeholder="Сўралган сумма"
//                 className="w-full mt-1 text-xs"
//                 inputProps={{ onClick: (e: any) => e.stopPropagation() }}
//               />
//             </div>
//           </div>
//           <div className="grid grid-cols-1 gap-4">
//             <div>
//               <Label htmlFor="madeAmount">Берилган сумма</Label>
//               <FormattedNumberInput
//                 disabled={
//                   !isEditing ||
//                   !isAdmin ||
//                   !isAccountant ||
//                   (permissions.isMadeMoney && permissions.isUpdateStatus)
//                 }
//                 value={modalData.madeAmount}
//                 onChange={(num) =>
//                   onModalDataChange({
//                     ...modalData,
//                     madeAmount: num,
//                   })
//                 }
//                 placeholder="Берилган сумма"
//                 className="w-full mt-1 text-xs"
//                 inputProps={{ onClick: (e: any) => e.stopPropagation() }}
//               />
//             </div>
//           </div>

//           <div className="grid grid-cols-1 gap-4">
//             <div>
//               <Label htmlFor="moneyType">Валюта</Label>
//               <Select
//                 value={modalData.moneyType}
//                 onValueChange={(code) => {
//                   const selected = moneysOptions.find((m) => m.value === code);

//                   onModalDataChange({
//                     ...modalData,
//                     moneyType: code,
//                     moneyTypeId: selected!.id,
//                   });
//                 }}
//               >
//                 <SelectTrigger className="mt-1">
//                   <SelectValue placeholder="Валютани танланг" />
//                 </SelectTrigger>

//                 <SelectContent>
//                   {moneysOptions.map((option) => (
//                     <SelectItem key={option.value} value={option.value}>
//                       {option.label}
//                     </SelectItem>
//                   ))}
//                 </SelectContent>
//               </Select>
//             </div>
//           </div>

//           {/* Изоҳ - full width */}
//           <div>
//             <Label htmlFor="comment">Изоҳ</Label>
//             <Textarea
//               disabled={isEditing || !permissions.isUpdate}
//               id="comment"
//               value={modalData.comment || ''}
//               onChange={(e) =>
//                 onModalDataChange({ ...modalData, comment: e.target.value })
//               }
//               placeholder="Қўшимча маълумот"
//               className="mt-1 resize-none"
//               rows={4}
//             />
//           </div>
//         </div>

//         <DialogFooter>
//           <Button variant="outline" onClick={onClose}>
//             Бекор қилиш
//           </Button>
//           <Button
//             onClick={onCreate}
//             className="bg-[#635bff] hover:bg-[#7200e0] text-white"
//           >
//             Пул сўраш
//           </Button>
//         </DialogFooter>
//       </DialogContent>
//     </Dialog>
//   );
// };
