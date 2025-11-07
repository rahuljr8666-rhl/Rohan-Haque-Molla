import React from 'react';
import { MicIcon } from './icons/MicIcon';
import { StopIcon } from './icons/StopIcon';
import { useLanguage } from '../contexts/LanguageContext';

interface RecorderControlProps {
  isRecording: boolean;
  isProcessing: boolean;
  startRecording: () => void;
  stopRecording: () => void;
}

const RecorderControl: React.FC<RecorderControlProps> = ({
  isRecording,
  isProcessing,
  startRecording,
  stopRecording,
}) => {
  const { t } = useLanguage();
  const isDisabled = isProcessing;
  const buttonText = isRecording ? t('stopRecording') : t('startRecording');
  const buttonAction = isRecording ? stopRecording : startRecording;
  
  return (
    <div className="flex flex-col items-center justify-center space-y-4">
      <p className="text-slate-300">
        {isRecording 
          ? t('recorderListening_auto') 
          : t('recorderPrompt_auto')}
      </p>
      <button
        onClick={buttonAction}
        disabled={isDisabled}
        className={`relative flex items-center justify-center w-24 h-24 rounded-full transition-all duration-300 ease-in-out focus:outline-none focus:ring-4 focus:ring-opacity-50
          ${isRecording ? 'bg-red-500 hover:bg-red-600 focus:ring-red-400 animate-pulse' : 'bg-sky-500 hover:bg-sky-600 focus:ring-sky-400'}
          ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}
          shadow-lg transform hover:scale-105 active:scale-100`}
        aria-label={buttonText}
      >
        {isProcessing && (
          <div className="absolute inset-0 flex items-center justify-center">
            <svg className="animate-spin h-10 w-10 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8
 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </div>
        )}
        <div className={isProcessing ? 'opacity-0' : 'opacity-100'}>
          {isRecording ? <StopIcon /> : <MicIcon />}
        </div>
      </button>
      <p className="h-6 text-sm text-slate-400">
        {isProcessing ? t('recorderAnalyzing') : (isRecording ? t('recorderTapToStop') : t('recorderTapToSpeak'))}
      </p>
    </div>
  );
};

export default RecorderControl;
