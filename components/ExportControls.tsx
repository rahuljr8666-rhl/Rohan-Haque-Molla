import React, { useState } from 'react';
import { ProcessedTransaction } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { generateCsv, generatePdf, generateTallyXml } from '../utils/exportUtils';
import { FileCsvIcon } from './icons/FileCsvIcon';
import { FilePdfIcon } from './icons/FilePdfIcon';
import { TallyIcon } from './icons/TallyIcon';
import { DownloadIcon } from './icons/DownloadIcon';

interface ExportControlsProps {
  transactions: ProcessedTransaction[];
  summary: {
    totalIncome: number;
    totalExpenses: number;
    balance: number;
    currency: string;
  };
  language: string;
}

const ExportControls: React.FC<ExportControlsProps> = ({ transactions, summary }) => {
  const { t } = useLanguage();
  const [isExporting, setIsExporting] = useState(false);

  const handleCsvExport = () => {
    generateCsv(transactions);
  };

  const handlePdfExport = async () => {
    setIsExporting(true);
    try {
      await generatePdf(summary, t);
    } catch (error) {
      console.error("PDF generation failed:", error);
    } finally {
      setIsExporting(false);
    }
  };

  const handleTallyExport = () => {
    generateTallyXml(transactions);
  };
  
  const ExportButton: React.FC<{ onClick: () => void; icon: React.ReactNode; children: React.ReactNode; disabled?: boolean }> = ({ onClick, icon, children, disabled }) => (
    <button
      onClick={onClick}
      disabled={disabled || transactions.length === 0}
      className="flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 bg-slate-700 text-slate-300 hover:bg-slate-600 focus:ring-sky-500 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {icon}
      <span>{children}</span>
    </button>
  );

  return (
    <div className="space-y-4 border-t border-slate-700 pt-4">
      <h3 className="text-base font-bold text-slate-300 flex items-center gap-2">
        <DownloadIcon />
        {t('exportTitle')}
      </h3>
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <ExportButton onClick={handleCsvExport} icon={<FileCsvIcon />}>
          {t('exportCSV')}
        </ExportButton>
        <ExportButton onClick={handlePdfExport} icon={<FilePdfIcon />} disabled={isExporting}>
          {isExporting ? 'Generating...' : t('exportPDF')}
        </ExportButton>
        <ExportButton onClick={handleTallyExport} icon={<TallyIcon />}>
          {t('exportTally')}
        </ExportButton>
      </div>
    </div>
  );
};

export default ExportControls;