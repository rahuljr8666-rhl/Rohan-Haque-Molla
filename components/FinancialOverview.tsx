import React, { useMemo } from 'react';
import { Transaction, isProcessedTransaction } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import DonutChart from './DonutChart';

interface FinancialOverviewProps {
  transactions: Transaction[];
  currency: string;
}

const COLORS = [
  '#38bdf8', '#34d399', '#fbbf24', '#f87171',
  '#a78bfa', '#c084fc', '#f472b6', '#60a5fa',
];

const FinancialOverview: React.FC<FinancialOverviewProps> = ({ transactions, currency }) => {
  const { t } = useLanguage();

  const { incomeData, expenseData } = useMemo(() => {
    const dataByType = transactions
      .filter(isProcessedTransaction) // Ensure we only process transactions with full data
      .filter(tx => tx.currency === currency)
      .reduce((acc, tx) => {
        const type = tx.type;
        const category = tx.category || 'Uncategorized';
        
        if (!acc[type]) {
          acc[type] = {};
        }
        if (!acc[type][category]) {
          acc[type][category] = 0;
        }
        acc[type][category] += Number(tx.amount);
        return acc;
      }, {} as { [key: string]: { [cat: string]: number } });

    const formatData = (data: { [cat: string]: number } | undefined) => {
      if (!data) return [];
      return Object.entries(data)
        .map(([name, amount]) => ({ name, amount }))
        .sort((a, b) => b.amount - a.amount);
    };

    return {
      incomeData: formatData(dataByType['income']),
      expenseData: formatData(dataByType['expense']),
    };
  }, [transactions, currency]);

  return (
    <div className="bg-slate-800/50 rounded-xl p-6 shadow-lg">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <DonutChart 
          data={incomeData}
          currency={currency}
          title={t('incomeBreakdown')}
          colors={COLORS}
          emptyMessage={t('noIncomeData')}
          />
        <DonutChart 
          data={expenseData}
          currency={currency}
          title={t('expenseBreakdown')}
          colors={COLORS}
          emptyMessage={t('noExpenseData')}
        />
      </div>
    </div>
  );
};

export default FinancialOverview;