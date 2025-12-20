import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { useEffect } from 'react';

interface ImportStep2DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedSection: string | null;
  file: File | null;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onUpload: () => void;
  cells?: any[][];
  loading?: boolean;
  error?: string | null;
  buildingSection?: Array<{ id: number; name: string; buildingId?: number }>;
  buildings?: Array<{ id: number; name: string }>;
}

export const ImportStep2Dialog = ({
  open,
  onOpenChange,
  selectedSection,
  file,
  onFileChange,
  onUpload,
  cells = [],
  loading = false,
  error = null,
  buildingSection = [],
  buildings = [],
}: ImportStep2DialogProps) => {
  useEffect(() => {
    if (!open) {
      const fileInput = document.getElementById(
        'file-upload'
      ) as HTMLInputElement;
      if (fileInput) {
        fileInput.value = '';
      }
    }
  }, [open]);

  // Find selected section and building names
  const section = buildingSection.find(
    (s) => s.id.toString() === selectedSection?.toString()
  );
  const building = section?.buildingId
    ? buildings.find((b) => b.id === section.buildingId)
    : null;

  const titleText =
    section && building
      ? `Маълумотлар ${building.name}нинг ${section.name} бўлимига юкланмоқда`
      : 'Маълумотларни импорт қилиш';

  return (
    <AlertDialog
      open={open}
      onOpenChange={(o) => {
        if (o) {
          (document.activeElement as HTMLElement | null)?.blur();
        }
        onOpenChange(o);
      }}
    >
      <AlertDialogContent className="max-w-7xl overflow-x-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>{titleText}</AlertDialogTitle>
        </AlertDialogHeader>

        <div className="mt-4 border rounded-lg p-4 bg-gray-50 text-center">
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            id="file-upload"
            className="hidden"
            onChange={onFileChange}
          />
          <label
            htmlFor="file-upload"
            className="cursor-pointer text-blue-600 hover:underline font-medium"
          >
            Файл танлаш
          </label>
          <p className="text-sm text-gray-500 mt-1">
            .xlsx, .xls ёки .csv форматидаги файлларни юкланг
          </p>
        </div>

        {/* Preview area */}
        <div className="mt-4">
          {loading && (
            <div className="flex flex-col items-center justify-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
              <p className="text-gray-600 font-medium">
                Excel файл юкланмоқда...
              </p>
            </div>
          )}
          {error && !loading && (
            <div className="text-center text-red-600">{error}</div>
          )}
          {!loading && !error && cells && cells.length > 0 && (
            <div className="border rounded-lg overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2 bg-gray-50 text-xs text-gray-600">
                <span>Қаторлар: {cells.length}</span>
                {file && (
                  <span className="truncate w-full" title={file.name}>
                    {file.name}
                  </span>
                )}
              </div>
              <div className="max-h-80 overflow-auto">
                <table className="w-full overflow-x-auto text-sm border-collapse">
                  <thead className="bg-gray-50 sticky top-0 z-10">
                    <tr>
                      <th className="px-3 py-2 text-left w-[14%]">Категория</th>
                      <th className="px-3 py-2 text-left w-[10%]">Код</th>
                      <th className="px-3 py-2 text-left w-[36%]">Номи</th>
                      <th className="px-3 py-2 text-left w-[8%]">Бирлик</th>
                      <th className="px-3 py-2 text-right w-[12%]">Миқдор</th>
                      <th className="px-3 py-2 text-right w-[12%]">
                        Бирлик нарх
                      </th>
                      <th className="px-3 py-2 text-left w-[8%]">
                        Умумий сумма
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {cells.map((row, idx) => {
                      const cat = row?.[0] ?? '';
                      const code = row?.[1] ?? '';
                      const name = row?.[2] ?? '';
                      const unit = row?.[3] ?? '';
                      const amount = row?.[4];
                      const price = row?.[5];
                      const comment = row?.[6] ?? '';
                      const fmtNum = (v: any) =>
                        typeof v === 'number' ? v.toLocaleString() : v ?? '';
                      return (
                        <tr
                          key={idx}
                          className={
                            idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/60'
                          }
                        >
                          <td className="px-3 py-2">
                            <span
                              className="truncate block max-w-[22ch]"
                              title={String(cat)}
                            >
                              {String(cat)}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-gray-700">
                            {String(code)}
                          </td>
                          <td className="px-3 py-2">
                            <span
                              className="truncate block max-w-[20ch]"
                              title={String(name)}
                            >
                              {String(name)}
                            </span>
                          </td>
                          <td className="px-3 py-2 uppercase text-gray-700">
                            {String(unit)}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {fmtNum(amount)}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {fmtNum(price)}
                          </td>
                          <td className="px-3 py-2">
                            <span
                              className="truncate block max-w-[18ch]"
                              title={String(comment)}
                            >
                              {String(comment)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <AlertDialogFooter className="mt-6">
          <AlertDialogCancel>Бекор қилиш</AlertDialogCancel>
          <Button
            onClick={onUpload}
            // disabled={
            //   !cells || cells.length === 0 || loading || !selectedSection
            // }
            className="bg-[#635bff] text-white"
          >
            Юклаш
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

// import {
//   AlertDialog,
//   AlertDialogCancel,
//   AlertDialogContent,
//   AlertDialogFooter,
//   AlertDialogHeader,
//   AlertDialogTitle,
// } from '@/components/ui/alert-dialog';
// import { Button } from '@/components/ui/button';
// import { useEffect } from 'react';

// interface ImportStep2DialogProps {
//   dialogKey: string;
//   open: boolean;
//   onOpenChange: (open: boolean) => void;
//   selectedSection: string | null;
//   file: File | null;
//   onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
//   onUpload: () => void;
//   cells?: any[][];
//   loading?: boolean;
//   error?: string | null;
//   buildingSection?: Array<{ id: number; name: string; buildingId?: number }>;
//   buildings?: Array<{ id: number; name: string }>;
// }

// export const ImportStep2Dialog = ({
//   open,
//   onOpenChange,
//   selectedSection,
//   file,
//   onFileChange,
//   onUpload,
//   cells = [],
//   loading = false,
//   error = null,
//   buildingSection = [],
//   buildings = [],
//   dialogKey,
// }: ImportStep2DialogProps) => {
//   // Dialog yopilganda file input'ni tozalash
//   useEffect(() => {
//     if (!open) {
//       const fileInput = document.getElementById(
//         'file-upload'
//       ) as HTMLInputElement;
//       if (fileInput) {
//         fileInput.value = '';
//       }
//     }
//   }, [open]);

//   // Find selected section and building names
//   const section = buildingSection.find(
//     (s) => s.id.toString() === selectedSection?.toString()
//   );
//   const building = section?.buildingId
//     ? buildings.find((b) => b.id === section.buildingId)
//     : null;

//   const titleText =
//     section && building
//       ? `Маълумотлар ${building.name}нинг ${section.name} бўлимига юкланмоқда`
//       : 'Маълумотларни импорт қилиш';

//   return (
//     <AlertDialog
//       key={dialogKey}
//       open={open}
//       onOpenChange={(o) => {
//         if (o) {
//           (document.activeElement as HTMLElement | null)?.blur();
//         }
//         onOpenChange(o);
//       }}
//     >
//       <AlertDialogContent className="max-w-7xl overflow-x-auto">
//         <AlertDialogHeader>
//           <AlertDialogTitle>{titleText}</AlertDialogTitle>
//         </AlertDialogHeader>

//         <div className="mt-4 border rounded-lg p-4 bg-gray-50 text-center">
//           <input
//             type="file"
//             accept=".xlsx,.xls,.csv"
//             id="file-upload"
//             className="hidden"
//             onChange={onFileChange}
//           />
//           <label
//             htmlFor="file-upload"
//             className="cursor-pointer text-blue-600 hover:underline font-medium"
//           >
//             Файл танлаш
//           </label>
//           <p className="text-sm text-gray-500 mt-1">
//             .xlsx, .xls ёки .csv форматидаги файлларни юкланг
//           </p>
//         </div>

//         {/* Preview area */}
//         <div className="mt-4">
//           {loading && (
//             <div className="flex flex-col items-center justify-center py-8">
//               <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
//               <p className="text-gray-600 font-medium">
//                 Excel файл юкланмоқда...
//               </p>
//             </div>
//           )}
//           {error && !loading && (
//             <div className="text-center text-red-600">{error}</div>
//           )}
//           {!loading && !error && cells && cells.length > 0 && (
//             <div className="border rounded-lg overflow-hidden">
//               <div className="flex items-center justify-between px-3 py-2 bg-gray-50 text-xs text-gray-600">
//                 <span>Қаторлар: {cells.length}</span>
//                 {file && (
//                   <span className="truncate w-full" title={file.name}>
//                     {file.name}
//                   </span>
//                 )}
//               </div>
//               <div className="max-h-80 overflow-auto">
//                 <table className="w-full overflow-x-auto text-sm border-collapse">
//                   <thead className="bg-gray-50 sticky top-0 z-10">
//                     <tr>
//                       <th className="px-3 py-2 text-left w-[14%]">Категория</th>
//                       <th className="px-3 py-2 text-left w-[10%]">Код</th>
//                       <th className="px-3 py-2 text-left w-[36%]">Номи</th>
//                       <th className="px-3 py-2 text-left w-[8%]">Бирлик</th>
//                       <th className="px-3 py-2 text-right w-[12%]">Миқдор</th>
//                       <th className="px-3 py-2 text-right w-[12%]">
//                         Бирлик нарх
//                       </th>
//                       <th className="px-3 py-2 text-left w-[8%]">
//                         Умумий сумма
//                       </th>
//                     </tr>
//                   </thead>
//                   <tbody>
//                     {cells.map((row, idx) => {
//                       const cat = row?.[0] ?? '';
//                       const code = row?.[1] ?? '';
//                       const name = row?.[2] ?? '';
//                       const unit = row?.[3] ?? '';
//                       const amount = row?.[4];
//                       const price = row?.[5];
//                       const comment = row?.[6] ?? '';
//                       const fmtNum = (v: any) =>
//                         typeof v === 'number' ? v.toLocaleString() : v ?? '';
//                       return (
//                         <tr
//                           key={idx}
//                           className={
//                             idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/60'
//                           }
//                         >
//                           <td className="px-3 py-2">
//                             <span
//                               className="truncate block max-w-[22ch]"
//                               title={String(cat)}
//                             >
//                               {String(cat)}
//                             </span>
//                           </td>
//                           <td className="px-3 py-2 text-gray-700">
//                             {String(code)}
//                           </td>
//                           <td className="px-3 py-2">
//                             <span
//                               className="truncate block max-w-[20ch]"
//                               title={String(name)}
//                             >
//                               {String(name)}
//                             </span>
//                           </td>
//                           <td className="px-3 py-2 uppercase text-gray-700">
//                             {String(unit)}
//                           </td>
//                           <td className="px-3 py-2 text-right tabular-nums">
//                             {fmtNum(amount)}
//                           </td>
//                           <td className="px-3 py-2 text-right tabular-nums">
//                             {fmtNum(price)}
//                           </td>
//                           <td className="px-3 py-2">
//                             <span
//                               className="truncate block max-w-[18ch]"
//                               title={String(comment)}
//                             >
//                               {String(comment)}
//                             </span>
//                           </td>
//                         </tr>
//                       );
//                     })}
//                   </tbody>
//                 </table>
//               </div>
//             </div>
//           )}
//         </div>

//         <AlertDialogFooter className="mt-6">
//           <AlertDialogCancel>Бекор қилиш</AlertDialogCancel>
//           <Button
//             onClick={onUpload}
//             disabled={
//               !cells || cells.length === 0 || loading || !selectedSection
//             }
//             className="bg-[#635bff] text-white"
//           >
//             Юклаш
//           </Button>
//         </AlertDialogFooter>
//       </AlertDialogContent>
//     </AlertDialog>
//   );
// };
