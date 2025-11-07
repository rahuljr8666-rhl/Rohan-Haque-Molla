import React, { useState, useRef, useEffect } from 'react';
import { Transaction, ProcessedTransaction, isProcessedTransaction } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { TrashIcon } from './icons/TrashIcon';
import { EditIcon } from './icons/EditIcon';
import { ClockIcon } from './icons/ClockIcon';

interface TransactionListProps {
  transactions: Transaction[];
  deleteTransaction: (id: string) => void;
  updateTransaction: (transaction: ProcessedTransaction) => void;
  currency: string;
}

const TransactionItem: React.FC<{ 
  transaction: Transaction; 
  deleteTransaction: (id: string) => void; 
  updateTransaction: (transaction: ProcessedTransaction) => void;
}> = ({ transaction, deleteTransaction, updateTransaction }) => {
  const { language, t } = useLanguage();
  const [isEditingCategory, setIsEditingCategory] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  
  const isProcessed = isProcessedTransaction(transaction);

  const [categoryValue, setCategoryValue] = useState(isProcessed ? transaction.category : '');

  useEffect(() => {
    if (isEditingCategory) {
      inputRef.current?.focus();
    }
  }, [isEditingCategory]);
  
  if (!isProcessed) {
    // Render pending transaction
    return (
       <li className="flex items-center justify-between p-4 bg-slate-800 rounded-lg animate-fade-in opacity-70">
        <div className="flex items-center space-x-4 overflow-hidden">
            <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center bg-slate-700 text-slate-400`}>
              <ClockIcon />
            </div>
            <div className="overflow-hidden">
                <p className="font-medium text-slate-400 italic truncate" title={transaction.transcript}>"{transaction.transcript}"</p>
                <div className="flex items-center space-x-2 mt-1">
                  <span className="text-xs font-semibold bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full capitalize">
                      {t('statusPending')}
                  </span>
                </div>
            </div>
        </div>
      </li>
    );
  }

  // Render processed transaction
  const { id, type, amount, description, date, currency, category } = transaction;
  const isExpense = type === 'expense';

  const handleCategorySave = () => {
    if (categoryValue.trim() && categoryValue.trim() !== category) {
      updateTransaction({ ...transaction, category: categoryValue.trim() });
    } else {
      setCategoryValue(category); // Revert if empty or unchanged
    }
    setIsEditingCategory(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleCategorySave();
    } else if (e.key === 'Escape') {
      setCategoryValue(category);
      setIsEditingCategory(false);
    }
  };

  const formattedAmount = new Intl.NumberFormat(language, { style: 'currency', currency: currency }).format(amount);
  const formattedDate = new Date(date).toLocaleDateString(language, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <li className="flex items-center justify-between p-4 bg-slate-800 rounded-lg animate-fade-in transition-all duration-200 hover:scale-[1.02] hover:bg-slate-700/50 group">
      <div className="flex items-center space-x-4 overflow-hidden">
        <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${isExpense ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}>
          <span className="text-xl font-bold">{isExpense ? '↓' : '↑'}</span>
        </div>
        <div className="overflow-hidden">
          <p className="font-medium text-slate-200 capitalize truncate" title={description}>{description}</p>
          <div className="flex items-center space-x-2 mt-1">
             <p className="text-sm text-slate-400">{formattedDate}</p>
             {category && (
                isEditingCategory ? (
                  <input
                    ref={inputRef}
                    type="text"
                    value={categoryValue}
                    onChange={(e) => setCategoryValue(e.target.value)}
                    onBlur={handleCategorySave}
                    onKeyDown={handleKeyDown}
                    className="text-xs bg-slate-600 text-slate-200 px-2 py-0.5 rounded-full capitalize outline-none ring-2 ring-sky-500"
                  />
                ) : (
                  <div 
                    className="relative cursor-pointer" 
                    onClick={() => setIsEditingCategory(true)}
                    title={t('editCategoryHint')}
                  >
                    <span className="text-xs font-semibold bg-slate-600 text-slate-300 px-2 py-0.5 rounded-full capitalize truncate transition-colors hover:bg-slate-500">
                      {category}
                    </span>
                    <div className="absolute -right-1 -top-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <EditIcon />
                    </div>
                  </div>
                )
             )}
          </div>
        </div>
      </div>
      <div className="flex items-center space-x-4">
        <p className={`font-semibold whitespace-nowrap ${isExpense ? 'text-red-400' : 'text-green-400'}`}>
          {isExpense ? '-' : '+'}{formattedAmount}
        </p>
        <button
          onClick={() => deleteTransaction(id)}
          className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-500 hover:text-red-400 focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-red-500 rounded-md p-1"
          aria-label={t('deleteTransaction')}
        >
          <TrashIcon />
        </button>
      </div>
    </li>
  );
};

const TransactionList: React.FC<TransactionListProps> = ({ transactions, deleteTransaction, updateTransaction }) => {
  const { t } = useLanguage();

  if (transactions.length === 0) {
    return (
      <div className="text-center py-10 px-4 bg-slate-800/50 rounded-lg">
        <p className="text-slate-400 font-semibold">{t('noTransactions')}</p>
        <p className="text-sm text-slate-500 mt-1">{t('noTransactionsSuggestion')}</p>
      </div>
    );
  }
  
  const sortedTransactions = transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-slate-300">{t('recentTransactions')}</h2>
      <ul className="space-y-3">
        {sortedTransactions.map((tx) => (
          <TransactionItem 
            key={tx.id} 
            transaction={tx} 
            deleteTransaction={deleteTransaction}
            updateTransaction={updateTransaction} 
          />
        ))}
      </ul>
    </div>
  );
};

export default TransactionList;