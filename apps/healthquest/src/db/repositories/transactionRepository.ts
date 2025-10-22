import { executeSql, executeSqlNonQuery } from '../sqlite';
import { v4 as uuidv4 } from 'uuid';

export interface TransactionRecord {
  id: string;
  type: 'QUEST_REWARD' | 'SHOP_PURCHASE';
  amount: number;
  createdAt: string;
  metadata?: string;
}

export const logTransaction = async (
  type: TransactionRecord['type'],
  amount: number,
  metadata?: Record<string, unknown>
) => {
  const record: TransactionRecord = {
    id: uuidv4(),
    type,
    amount,
    createdAt: new Date().toISOString(),
    metadata: metadata ? JSON.stringify(metadata) : undefined
  };
  await executeSqlNonQuery(
    'INSERT INTO transactions (id, type, amount, createdAt, metadata) VALUES (?, ?, ?, ?, ?)',
    [record.id, record.type, record.amount, record.createdAt, record.metadata ?? null]
  );
  return record;
};

export const getTransactions = async (limit = 50): Promise<TransactionRecord[]> => {
  return executeSql<TransactionRecord>(
    'SELECT * FROM transactions ORDER BY createdAt DESC LIMIT ?',
    [limit]
  );
};

export const clearTransactions = async () => {
  await executeSqlNonQuery('DELETE FROM transactions');
};
