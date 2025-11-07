import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { SearchIcon } from './icons/SearchIcon';

interface FilterControlsProps {
  filterType: 'all' | 'income' | 'expense';
  setFilterType: (type: 'all' | 'income' | 'expense') => void;
  startDate: string;
  setStartDate: (date: string) => void;
  endDate: string;
  setEndDate: (date: string) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
}

const FilterControls: React.FC<FilterControlsProps> = ({
  filterType,
  setFilterType,
  startDate,
  setEndDate,
  endDate,
  setStartDate,
  searchTerm,
  setSearchTerm,
}) => {
  const { t } = useLanguage();
  
  const FilterButton: React.FC<{ type: 'all' | 'income' | 'expense', children: React.ReactNode }> = ({ type, children }) => {
    const isActive = filterType === type;
    return (
      <button
        onClick={() => setFilterType(type)}
        className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-sky-500 ${
          isActive
            ? 'bg-sky-500 text-white shadow-sm'
            : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
        }`}
      >
        {children}
      </button>
    );
  };

  const clearDates = () => {
    setStartDate('');
    setEndDate('');
  };

  return (
    <div className="space-y-4">
       <div className="relative">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <SearchIcon />
          </div>
          <input
              type="text"
              placeholder={t('filterSearchPlaceholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-700 border-slate-600 text-slate-200 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 pl-10 pr-4 py-2"
              aria-label={t('filterSearchPlaceholder')}
          />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center space-x-2" role="group" aria-label="Filter by type">
            <span className="text-slate-400 text-sm font-medium pr-2">{t('filterShow')}</span>
            <FilterButton type="all">{t('filterAll')}</FilterButton>
            <FilterButton type="income">{t('filterIncome')}</FilterButton>
            <FilterButton type="expense">{t('filterExpenses')}</FilterButton>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
        <div className="relative md:col-span-2">
            <label htmlFor="start-date" className="block text-sm font-medium text-slate-400 mb-1">{t('filterStartDate')}</label>
            <input
            id="start-date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full bg-slate-700 border-slate-600 text-slate-200 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500"
            />
        </div>
        <div className="relative md:col-span-2">
            <label htmlFor="end-date" className="block text-sm font-medium text-slate-400 mb-1">{t('filterEndDate')}</label>
            <input
            id="end-date"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            min={startDate}
            className="w-full bg-slate-700 border-slate-600 text-slate-200 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500"
            />
        </div>
        <div className="flex items-end md:col-span-1">
            <button
                onClick={clearDates}
                className="w-full h-10 px-4 py-2 text-sm font-medium rounded-md transition-colors bg-slate-700 text-slate-300 hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-sky-500"
            >
            {t('filterClearDates')}
            </button>
        </div>
      </div>
    </div>
  );
};

export default FilterControls;