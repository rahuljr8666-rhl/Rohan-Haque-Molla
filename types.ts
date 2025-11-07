export interface PendingTransaction {
  id: string;
  transcript: string;
  date: string;
  status: 'pending';
}

export interface ProcessedTransaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  description: string;
  date: string;
  currency: string;
  category: string;
  status: 'processed';
}

export type Transaction = ProcessedTransaction | PendingTransaction;

export const isProcessedTransaction = (
  tx: Transaction
): tx is ProcessedTransaction => {
  return tx.status !== 'pending' && 'amount' in tx;
};