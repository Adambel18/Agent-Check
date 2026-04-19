import { HeliusTransaction, TransactionStats, ProgramStat, FinancialStats } from './types.js';

const HELIUS_BASE = 'https://api.helius.xyz/v0';

// Well-known audited Solana protocol programs
const TRUSTED_PROGRAMS = new Set([
  'JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4', // Jupiter v6
  'JUP4Fb2cqiRUcaTHdrPC8h2gNsA2ETXiPDD33WcGuJB',  // Jupiter v4
  'whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3sFjWXP', // Orca Whirlpool
  '9W959DqEETiGZocYWCQPaJ6sBmUzgfxXfqGeTEdp3aQP', // Orca v2
  'MarBmsSgKXdrN1egZf5sqe1TMai9K1rChYNDJgjq7aD',  // Marinade
  'So1endDq2YkqhipRh3WViPa8hdiSpxWy6z3Z6tMCpAo',  // Solend
  'DjVE6JNiYqPL2QXyCUUh8rNjHrbz9hXHNYt99MQ59qw1', // Kamino Lending
  '6LtLpnUFNByNXLyCoK9wA2MykKAmQNZKBdY8s47dehDc', // Kamino Strategy
  'MFv2hWf31Z9kbCa1snEPdkgzFd1k2u3XZiPiU4vqpzq',  // MarginFi v2
  'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',  // SPL Token
  'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJe8bXh', // Associated Token
  '11111111111111111111111111111111',               // System Program
  'ComputeBudget111111111111111111111111111111111', // Compute Budget
]);

// Known flagged/malicious programs — extend via community feeds
const FLAGGED_PROGRAMS = new Set<string>([
  // Add flagged program IDs here as discovered
]);

export async function fetchTransactions(
  walletAddress: string,
  apiKey: string,
  limit = 100
): Promise<HeliusTransaction[]> {
  const url = `${HELIUS_BASE}/addresses/${walletAddress}/transactions?api-key=${apiKey}&limit=${limit}`;
  const response = await fetch(url);

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Helius API ${response.status}: ${body || response.statusText}`);
  }

  return response.json() as Promise<HeliusTransaction[]>;
}

export function buildStats(transactions: HeliusTransaction[]): TransactionStats {
  if (transactions.length === 0) {
    return {
      totalTransactions: 0,
      failedCount: 0,
      failureRate: 0,
      avgFeeLamports: 0,
      timeSpanDays: 0,
      txPerDay: 0,
      uniqueAccounts: 0,
      topPrograms: [],
    };
  }

  const programCounts = new Map<string, number>();
  const allAccounts = new Set<string>();
  let failedCount = 0;
  let totalFees = 0;

  for (const tx of transactions) {
    if (tx.transactionError) failedCount++;
    totalFees += tx.fee;

    for (const ix of tx.instructions) {
      programCounts.set(ix.programId, (programCounts.get(ix.programId) ?? 0) + 1);
      ix.accounts.forEach(a => allAccounts.add(a));

      for (const inner of ix.innerInstructions ?? []) {
        programCounts.set(inner.programId, (programCounts.get(inner.programId) ?? 0) + 1);
      }
    }
  }

  const timestamps = transactions
    .map(tx => tx.timestamp)
    .filter(t => t > 0)
    .sort((a, b) => a - b);

  const timeSpanDays =
    timestamps.length > 1
      ? (timestamps[timestamps.length - 1] - timestamps[0]) / 86400
      : 0;

  const topPrograms: ProgramStat[] = Array.from(programCounts.entries())
    .sort(([, a], [, b]) => b - a)
    .slice(0, 20)
    .map(([id, callCount]) => ({
      id,
      callCount,
      isTrusted: TRUSTED_PROGRAMS.has(id),
      isFlagged: FLAGGED_PROGRAMS.has(id),
    }));

  return {
    totalTransactions: transactions.length,
    failedCount,
    failureRate: failedCount / transactions.length,
    avgFeeLamports: totalFees / transactions.length,
    timeSpanDays,
    txPerDay: timeSpanDays > 0 ? transactions.length / timeSpanDays : transactions.length,
    uniqueAccounts: allAccounts.size,
    topPrograms,
  };
}

export function buildFinancialStats(
  walletAddress: string,
  transactions: HeliusTransaction[],
  balanceLamports: number
): FinancialStats {
  let totalVolume = 0;
  let largestTx = 0;
  const counterparties = new Set<string>();

  for (const tx of transactions) {
    for (const transfer of tx.nativeTransfers) {
      const isFrom = transfer.fromUserAccount === walletAddress;
      const isTo = transfer.toUserAccount === walletAddress;
      if (!isFrom && !isTo) continue;

      totalVolume += transfer.amount;
      if (transfer.amount > largestTx) largestTx = transfer.amount;

      const counterparty = isFrom ? transfer.toUserAccount : transfer.fromUserAccount;
      if (counterparty) counterparties.add(counterparty);
    }
  }

  return { totalVolumeLamports: totalVolume, balanceLamports, largestTxLamports: largestTx, uniqueCounterparties: counterparties.size };
}

export async function fetchBalance(walletAddress: string, rpcUrl: string): Promise<number> {
  const response = await fetch(rpcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getBalance', params: [walletAddress] }),
  });
  if (!response.ok) throw new Error(`RPC getBalance error: ${response.status}`);
  const data = await response.json() as { result: { value: number } };
  return data.result.value;
}
