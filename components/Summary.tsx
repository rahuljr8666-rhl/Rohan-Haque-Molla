import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';

interface SummaryProps {
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  currency: string;
}

const SummaryCard: React.FC<{ title: string; amount: number; className?: string, currency: string }> = ({ title, amount, className, currency }) => {
  const { language } = useLanguage();
  const formattedAmount = new Intl.NumberFormat(language, { style: 'currency', currency: currency }).format(amount);
  return (
    <div className={`flex-1 p-4 bg-slate-800 rounded-lg shadow-md text-center ${className}`}>
      <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wider">{title}</h3>
      <p className="text-2xl font-semibold mt-1">{formattedAmount}</p>
    </div>
  );
};

const Summary: React.FC<SummaryProps> = ({ totalIncome, totalExpenses, balance, currency }) => {
  const { t } = useLanguage();
  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <SummaryCard title={t('summaryIncome')} amount={totalIncome} className="text-green-400" currency={currency} />
        <SummaryCard title={t('summaryExpenses')} amount={totalExpenses} className="text-red-400" currency={currency} />
        <SummaryCard 
          title={t('summaryBalance')} 
          amount={balance} 
          className={balance >= 0 ? 'text-sky-400' : 'text-amber-400'} 
          currency={currency} 
        />
      </div>
       <p className="text-center text-xs text-slate-500 mt-4">
        {t('summaryNote', { currency })}
      </p>
    </div>
  );
};

export default Summary;