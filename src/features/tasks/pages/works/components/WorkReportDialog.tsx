import { Download, Printer } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogHeader,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from './LoadingSpinner';
import { generateReportHTML } from '../utils/reportHTMLGenerator';
import { useEffect, useState } from 'react';

interface WorkReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workOrderId: number | null;
  reportData: any | null;
  reportLoading: boolean;
  bossName: string | null;
}

export const WorkReportDialog = ({
  open,
  onOpenChange,
  workOrderId,
  reportData,
  reportLoading,
  bossName,
}: WorkReportDialogProps) => {
  const [reportHTML, setReportHTML] = useState<string>('');

  useEffect(() => {
    const loadReport = async () => {
      const html = await generateReportHTML(
        reportData,
        workOrderId || 0,
        bossName || ''
      );
      setReportHTML(html);
    };

    loadReport();
  }, [reportData, workOrderId, bossName]);

  const handlePrint = async () => {
    if (!reportData || !workOrderId) return;
    const w = window.open('', '_blank');
    if (!w) return;

    w.document.write(reportHTML);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 500);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-7xl max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-bold">
              Иш ҳисоботи {workOrderId ? `#${workOrderId}` : ''}
            </DialogTitle>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                onClick={handlePrint}
                className="h-9"
                disabled={!reportData}
              >
                <Printer className="w-4 h-4 mr-2" />
                Чоп этиш
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handlePrint}
                className="h-9"
                disabled={!reportData}
              >
                <Download className="w-4 h-4 mr-2" />
                PDF
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="bg-gray-100 p-4 rounded-lg">
          {reportLoading ? (
            <div className="h-40 flex items-center justify-center text-gray-600">
              <LoadingSpinner message="Юкланмоқда..." showSkeletons={false} />
            </div>
          ) : reportData ? (
            <div
              className="bg-white shadow mx-auto"
              style={{ maxWidth: '210mm' }}
            >
              <iframe
                title="report-preview"
                style={{ width: '100%', height: '80vh', border: '0' }}
                srcDoc={reportHTML}
              />
            </div>
          ) : (
            <div className="h-40 flex items-center justify-center text-gray-600">
              Маълумот йўқ
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
