import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, FunctionDeclaration, Type } from "@google/genai";
import { Transaction, ProcessedTransaction, PendingTransaction, isProcessedTransaction } from './types';
import { parseTranscriptToTransaction } from './services/geminiService';
import { createBlob } from './utils/audioUtils';
import { getCurrencyFromLocale } from './utils/localeUtils';
import Header from './components/Header';
import RecorderControl from './components/RecorderControl';
import Summary from './components/Summary';
import TransactionList from './components/TransactionList';
import FilterControls from './components/FilterControls';
import Settings from './components/Settings';
import UndoRedoControls from './components/UndoRedoControls';
import FinancialOverview from './components/FinancialOverview';
import OfflineBanner from './components/OfflineBanner';
import ExportControls from './components/ExportControls'; // New Import
import { useLanguage } from './contexts/LanguageContext';
import { useHistory } from './hooks/useHistory';
import { useOnlineStatus } from './hooks/useOnlineStatus';

const TRANSACTIONS_STORAGE_KEY = 'voice-accountant-transactions';
const SILENCE_DURATION_MS = 2500;
const SILENCE_THRESHOLD = 0.01;

// Fix: Cast window to any to access non-standard SpeechRecognition property.
// A type guard for the SpeechRecognition API
const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

const addTransactionFunctionDeclaration: FunctionDeclaration = {
  name: 'addTransaction',
  description: 'Adds a new income or expense transaction. Use this function as soon as a complete transaction is described by the user.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      type: {
        type: Type.STRING,
        enum: ["income", "expense"],
        description: "The type of the transaction.",
      },
      amount: {
        type: Type.NUMBER,
        description: "The monetary value of the transaction.",
      },
      description: {
        type: Type.STRING,
        description: "A brief description of the transaction.",
      },
      currency: {
        type: Type.STRING,
        description: "The ISO 4217 currency code for the transaction, e.g., 'USD', 'EUR'. If not specified by the user, infer from the default currency."
      },
      category: {
        type: Type.STRING,
        description: "The category of the transaction. Infer a suitable category based on the description and user's past categories if provided. Examples: 'Food & Dining', 'Salary', 'Transportation', 'Utilities', 'Shopping', 'Health', 'Housing'."
      }
    },
    required: ["type", "amount", "description", "currency", "category"],
  },
};

const App: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  const isOnline = useOnlineStatus();
  
  const initialTransactions = useMemo(() => {
    try {
      const saved = localStorage.getItem(TRANSACTIONS_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      console.error("Failed to load transactions from localStorage", error);
      return [];
    }
  }, []);

  const { 
    state: transactions, 
    setState: setTransactionsHistory, 
    undo, 
    redo, 
    canUndo, 
    canRedo 
  } = useHistory<Transaction[]>(initialTransactions);

  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [filterStartDate, setFilterStartDate] = useState<string>('');
  const [filterEndDate, setFilterEndDate] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');
  
  const [currency, setCurrency] = useState<string>(() => {
    const saved = localStorage.getItem('voice-accountant-currency');
    if (saved) return saved;
    const fromLocale = getCurrencyFromLocale(navigator.language);
    if (fromLocale) return fromLocale;
    return 'USD';
  });

  useEffect(() => {
    localStorage.setItem('voice-accountant-currency', currency);
  }, [currency]);

  useEffect(() => {
    try {
      localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(transactions));
    } catch (error) {
      console.error("Failed to save transactions to localStorage", error);
    }
  }, [transactions]);

  const speechRecognitionRef = useRef<any | null>(null);
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const currentInputTranscriptionRef = useRef<string>('');
  const silenceTimerRef = useRef<number | null>(null);

  const ai = useMemo(() => new GoogleGenAI({ apiKey: process.env.API_KEY as string }), []);

  const userCategories = useMemo(() => {
    const categoryCounts: { [key: string]: number } = {};
    transactions.forEach(tx => {
      if (isProcessedTransaction(tx) && tx.category) {
        categoryCounts[tx.category] = (categoryCounts[tx.category] || 0) + 1;
      }
    });
    return Object.keys(categoryCounts).sort((a, b) => {
        const countDiff = categoryCounts[b] - categoryCounts[a];
        if (countDiff !== 0) return countDiff;
        return a.localeCompare(b);
    });
  }, [transactions]);

  const deleteTransaction = (id: string) => {
    setTransactionsHistory(transactions.filter(tx => tx.id !== id));
  };
  
  const updateTransaction = (updatedTransaction: ProcessedTransaction) => {
    setTransactionsHistory(
      transactions.map(tx => (tx.id === updatedTransaction.id ? updatedTransaction : tx))
    );
  };

  const processTranscript = useCallback(async (transcript: string) => {
    if (!transcript.trim()) return;
    setIsProcessing(true);
    setError(null);
    try {
      const result = await parseTranscriptToTransaction(transcript, currency, language, userCategories);
      if (result) {
        setTransactionsHistory(currentTxs => [result, ...currentTxs]);
      } else {
         setError(t('errorUnderstanding'));
      }
    } catch (err) {
      console.error("Error processing transcript:", err);
      setError(t('errorProcessing'));
    } finally {
      setIsProcessing(false);
    }
  }, [currency, language, userCategories, t, setTransactionsHistory]);

  const stopLiveRecording = useCallback(() => {
    if (sessionPromiseRef.current) {
      sessionPromiseRef.current.then(session => session.close());
      sessionPromiseRef.current = null;
    }
     if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(track => track.stop());
        mediaStreamRef.current = null;
    }
    if (scriptProcessorRef.current) {
      scriptProcessorRef.current.disconnect();
      scriptProcessorRef.current = null;
    }
    if (mediaStreamSourceRef.current) {
      mediaStreamSourceRef.current.disconnect();
      mediaStreamSourceRef.current = null;
    }
    if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
      inputAudioContextRef.current.close().catch(console.error);
      inputAudioContextRef.current = null;
    }
  }, []);

  const stopRecording = useCallback(() => {
    setIsRecording(false);
    setLiveTranscript('');

    if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
    }
    
    // Stop whichever recorder is active
    if(sessionPromiseRef.current) stopLiveRecording();
    if(speechRecognitionRef.current) speechRecognitionRef.current.stop();

    if (currentInputTranscriptionRef.current) {
      processTranscript(currentInputTranscriptionRef.current);
      currentInputTranscriptionRef.current = '';
    }
  }, [processTranscript, stopLiveRecording]);

  const startOfflineRecording = useCallback(async () => {
    if (!SpeechRecognition) {
      setError(t('errorBrowserSupport'));
      return;
    }
    setIsRecording(true);
    setLiveTranscript('');
    currentInputTranscriptionRef.current = '';
    
    const recognition = new SpeechRecognition();
    speechRecognitionRef.current = recognition;
    recognition.lang = language;
    recognition.interimResults = true;
    recognition.continuous = true;

    recognition.onresult = (event: any) => {
      let interimTranscript = '';
      let finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }
      setLiveTranscript(currentInputTranscriptionRef.current + finalTranscript + interimTranscript);
    };

    recognition.onend = () => {
      const finalTranscript = Array.from(speechRecognitionRef.current.results as any)
        .map((result: any) => result[0].transcript)
        .join('');
        
      if (finalTranscript.trim()) {
        const pendingTx: PendingTransaction = {
          id: crypto.randomUUID(),
          transcript: finalTranscript,
          date: new Date().toISOString(),
          status: 'pending',
        };
        setTransactionsHistory(prev => [pendingTx, ...prev]);
      }
      setIsRecording(false);
      setLiveTranscript('');
      speechRecognitionRef.current = null;
    };
    
    recognition.onerror = (event: any) => {
        console.error("SpeechRecognition error", event.error);
        setError(t('errorAudio'));
        setIsRecording(false);
    }
    
    recognition.start();

  }, [language, t, setTransactionsHistory]);


  const startLiveRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      const context = new AudioContext({ sampleRate: 16000 });
      inputAudioContextRef.current = context;
      
      const userCategoriesString = userCategories.length > 0
        ? `The user often uses these categories: ${userCategories.slice(0, 15).join(', ')}. Prefer these if they are relevant.`
        : "";

      const systemInstruction = `You are a voice-activated accounting assistant.
Your goal is to identify and add financial transactions by calling the 'addTransaction' function.
- **Listen Carefully:** Pay close attention to numbers, currency names (dollars, euros, yen, etc.), and descriptions.
- **User Context:**
  - Language: ${language}
  - Default Currency: ${currency} (Use this ONLY if no currency is spoken).
- **Function Call Rules:**
  1. **Extract Details:** Identify the transaction 'type', 'amount', 'description', 'currency', and 'category'.
  2. **Currency Detection:** Always try to find the currency in the user's speech. For ambiguous terms like 'dollars', use the user's context to infer the correct ISO code (e.g., 'USD' for an American user).
  3. **Categorization:** Assign a relevant category. ${userCategoriesString} If none of the user's categories fit, use a standard one like 'Food & Dining', 'Salary', 'Transportation', 'Entertainment', 'Utilities', 'Shopping', 'Health & Wellness', 'Housing', 'Travel', or 'Other'.
  4. **Language:** The 'description' field must be in the user's language (${language}).
  5. **Act Immediately:** Call the 'addTransaction' function as soon as a complete transaction is stated. Do not ask for confirmation.
Example 1: User says "spent twenty-five fifty on groceries". You call 'addTransaction' with amount: 25.50, description: 'groceries', type: 'expense', category: 'Food & Dining', currency: '${currency}' (the default, as none was spoken).
Example 2: User says "got paid 1000 euros". You call 'addTransaction' with amount: 1000, description: 'got paid', type: 'income', category: 'Salary', currency: 'EUR'.`;


      sessionPromiseRef.current = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            const source = context.createMediaStreamSource(stream);
            mediaStreamSourceRef.current = source;
            const scriptProcessor = context.createScriptProcessor(4096, 1, 1);
            scriptProcessorRef.current = scriptProcessor;

            scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
              const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
              
              const rms = Math.sqrt(inputData.reduce((sum, val) => sum + val * val, 0) / inputData.length);
              if (rms > SILENCE_THRESHOLD) {
                if (silenceTimerRef.current) {
                  clearTimeout(silenceTimerRef.current);
                  silenceTimerRef.current = null;
                }
              } else {
                if (currentInputTranscriptionRef.current.length > 0 && !silenceTimerRef.current) {
                  silenceTimerRef.current = window.setTimeout(() => {
                    stopRecording();
                  }, SILENCE_DURATION_MS);
                }
              }
              
              const pcmBlob = createBlob(inputData);
              sessionPromiseRef.current?.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(context.destination);
          },
          onmessage: (message: LiveServerMessage) => {
            if (message.toolCall) {
                for (const fc of message.toolCall.functionCalls) {
                    if (fc.name === 'addTransaction' && fc.args) {
                        const { type, amount, description, currency: txCurrency, category } = fc.args;
                        if ( (type === 'income' || type === 'expense') && typeof amount === 'number' && typeof description === 'string' && typeof txCurrency === 'string' && typeof category === 'string' ) {
                            const newTransaction: ProcessedTransaction = {
                                id: crypto.randomUUID(),
                                type,
                                amount,
                                description,
                                date: new Date().toISOString(),
                                currency: txCurrency.toUpperCase(),
                                category,
                                status: 'processed',
                            };
                            setTransactionsHistory(currentTxs => [newTransaction, ...currentTxs]);
                            sessionPromiseRef.current?.then((session) => {
                                session.sendToolResponse({ functionResponses: { id : fc.id, name: fc.name, response: { result: "ok" }, } })
                            });
                            currentInputTranscriptionRef.current = '';
                            setLiveTranscript('');
                        }
                    }
                }
            } else if (message.serverContent?.inputTranscription) {
              const text = message.serverContent.inputTranscription.text;
              currentInputTranscriptionRef.current += text;
              setLiveTranscript(currentInputTranscriptionRef.current);
            }
          },
          onerror: (e: ErrorEvent) => {
            console.error('Live session error:', e);
            setError(t('errorProcessing'));
            stopRecording();
          },
          onclose: () => {
            console.log('Live session closed');
          },
        },
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          systemInstruction,
          tools: [{functionDeclarations: [addTransactionFunctionDeclaration]}],
        },
      });
    } catch (err) {
      console.error("Error starting recording:", err);
      setError(t('errorAudio'));
      setIsRecording(false);
    }
  }, [ai.live, stopRecording, t, currency, language, userCategories, setTransactionsHistory]);

  const startRecording = useCallback(async () => {
    setError(null);
    setIsRecording(true);
    if (isOnline) {
      await startLiveRecording();
    } else {
      await startOfflineRecording();
    }
  }, [isOnline, startLiveRecording, startOfflineRecording]);

  const syncPendingTransactions = useCallback(async () => {
    const pendingTransactions = transactions.filter(
      (tx): tx is PendingTransaction => tx.status === 'pending'
    );
    if (pendingTransactions.length === 0 || isSyncing) return;
    
    setIsSyncing(true);
    setError(null);

    const results = await Promise.allSettled(
      pendingTransactions.map(pTx => 
        parseTranscriptToTransaction(pTx.transcript, currency, language, userCategories)
          .then(parsedTx => ({
            pendingId: pTx.id,
            result: parsedTx
          }))
      )
    );

    setTransactionsHistory(currentTxs => {
        const newTxs = [...currentTxs];
        results.forEach(res => {
            if (res.status === 'fulfilled' && res.value.result) {
                const { pendingId, result } = res.value;
                const index = newTxs.findIndex(tx => tx.id === pendingId);
                if (index !== -1) {
                    newTxs[index] = result;
                }
            }
            // We can add logging for rejected promises here if needed
        });
        return newTxs;
    });

    setIsSyncing(false);

  }, [transactions, currency, language, userCategories, setTransactionsHistory, isSyncing]);

  useEffect(() => {
    if (isOnline) {
      syncPendingTransactions();
    }
  }, [isOnline, syncPendingTransactions]);


  const filteredTransactions = useMemo(() => {
    const lowercasedSearchTerm = searchTerm.toLowerCase();
    return transactions
      .filter(tx => {
        if (!isProcessedTransaction(tx)) return true; // always show pending
        if (filterType === 'all') return true;
        return tx.type === filterType;
      })
      .filter(tx => {
        if (!isProcessedTransaction(tx)) return true;
        if (!filterStartDate) return true;
        return new Date(tx.date) >= new Date(filterStartDate);
      })
      .filter(tx => {
        if (!isProcessedTransaction(tx)) return true;
        if (!filterEndDate) return true;
        // Add 1 day to end date to include the whole day
        const endDate = new Date(filterEndDate);
        endDate.setDate(endDate.getDate() + 1);
        return new Date(tx.date) < endDate;
      })
      .filter(tx => {
        if (!isProcessedTransaction(tx)) {
          return tx.transcript.toLowerCase().includes(lowercasedSearchTerm);
        }
        if (!lowercasedSearchTerm) return true;
        const descriptionMatch = tx.description.toLowerCase().includes(lowercasedSearchTerm);
        const amountMatch = tx.amount.toString().includes(lowercasedSearchTerm);
        const categoryMatch = tx.category.toLowerCase().includes(lowercasedSearchTerm);
        return descriptionMatch || amountMatch || categoryMatch;
      });
  }, [transactions, filterType, filterStartDate, filterEndDate, searchTerm]);
  
  const { totalIncome, totalExpenses, balance } = useMemo(() => {
    const relevantTransactions = transactions.filter(
      (tx): tx is ProcessedTransaction => isProcessedTransaction(tx) && tx.currency === currency
    );
    
    const totals = relevantTransactions.reduce(
      (acc, tx) => {
        if (tx.type === 'income') {
          acc.income += Number(tx.amount);
        } else {
          acc.expense += Number(tx.amount);
        }
        return acc;
      },
      { income: 0, expense: 0 }
    );

    return {
      totalIncome: totals.income,
      totalExpenses: totals.expense,
      balance: totals.income - totals.expense,
    };
  }, [transactions, currency]);
  
  const processedFilteredTransactions = useMemo(
    () => filteredTransactions.filter(isProcessedTransaction),
    [filteredTransactions]
  );

  return (
    <div className="min-h-screen flex flex-col items-center justify-start p-4 sm:p-6 md:p-8">
      <main className="w-full max-w-4xl mx-auto space-y-8">
        <Header />
        <OfflineBanner isOnline={isOnline} isSyncing={isSyncing} />
        
        <div className="p-6 bg-slate-800/50 rounded-xl shadow-lg space-y-4">
          <RecorderControl
            isRecording={isRecording}
            isProcessing={isProcessing}
            startRecording={startRecording}
            stopRecording={stopRecording}
          />
          {liveTranscript && (
            <div className="text-center p-3 bg-slate-800 rounded-md">
                <p className="text-slate-300 italic">"{liveTranscript}"</p>
            </div>
          )}
          {error && <p className="text-center text-red-400">{error}</p>}
        </div>

        <Settings 
          currency={currency} 
          setCurrency={setCurrency} 
          language={language}
          setLanguage={setLanguage as (lang: string) => void}
        />

        <UndoRedoControls
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={undo}
          onRedo={redo}
        />

        <div id="summary-section">
          <Summary 
            totalIncome={totalIncome}
            totalExpenses={totalExpenses}
            balance={balance}
            currency={currency}
          />
        </div>
        
        <div id="financial-overview-section">
            <FinancialOverview transactions={transactions} currency={currency} />
        </div>

        <div className="space-y-6 bg-slate-800/50 rounded-xl p-6 shadow-lg">
            <FilterControls 
              filterType={filterType} 
              setFilterType={setFilterType}
              startDate={filterStartDate}
              setStartDate={setFilterStartDate}
              endDate={filterEndDate}
              setEndDate={setFilterEndDate}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
            />

            <ExportControls 
              transactions={processedFilteredTransactions}
              summary={{ totalIncome, totalExpenses, balance, currency }}
              language={language}
            />
        </div>
        
        <div id="transaction-list-section">
            <TransactionList 
              transactions={filteredTransactions} 
              deleteTransaction={deleteTransaction}
              updateTransaction={updateTransaction}
              currency={currency}
            />
        </div>
      </main>
    </div>
  );
};

export default App;