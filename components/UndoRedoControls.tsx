import React from 'react';
import { UndoIcon } from './icons/UndoIcon';
import { RedoIcon } from './icons/RedoIcon';
import { useLanguage } from '../contexts/LanguageContext';

interface UndoRedoControlsProps {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

const UndoRedoControls: React.FC<UndoRedoControlsProps> = ({ canUndo, canRedo, onUndo, onRedo }) => {
  const { t } = useLanguage();
  
  const baseButtonClass = "flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900";
  const enabledClass = "bg-slate-700 text-slate-300 hover:bg-slate-600 focus:ring-sky-500";
  const disabledClass = "bg-slate-800 text-slate-500 cursor-not-allowed";

  return (
     <div className="flex items-center justify-center space-x-4">
      <button
        onClick={onUndo}
        disabled={!canUndo}
        className={`${baseButtonClass} ${canUndo ? enabledClass : disabledClass}`}
        aria-label={t('undo')}
      >
        <UndoIcon />
        <span>{t('undo')}</span>
      </button>
      <button
        onClick={onRedo}
        disabled={!canRedo}
        className={`${baseButtonClass} ${canRedo ? enabledClass : disabledClass}`}
        aria-label={t('redo')}
      >
        <span>{t('redo')}</span>
        <RedoIcon />
      </button>
    </div>
  );
};

// FIX: Added default export for the component. The original file was also incomplete and has been completed.
export default UndoRedoControls;
