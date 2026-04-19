export interface HeliusTransaction {
  signature: string;
  timestamp: number;
  fee: number;
  feePayer: string;
  slot: number;
  transactionError: Record<string, unknown> | null;
  instructions: Array<{
    programId: string;
    accounts: string[];
    data: string;
    innerInstructions?: Array<{
      programId: string;
      accounts: string[];
      data: string;
    }>;
  }>;
  accountData: Array<{
    account: string;
    nativeBalanceChange: number;
    tokenBalanceChanges: unknown[];
  }>;
  nativeTransfers: Array<{
    fromUserAccount: string;
    toUserAccount: string;
    amount: number;
  }>;
  tokenTransfers: Array<{
    fromUserAccount: string;
    toUserAccount: string;
    mint: string;
    tokenAmount: number;
  }>;
  events: Record<string, unknown>;
}

export interface ScoringSignal {
  type: 'positive' | 'negative' | 'neutral';
  description: string;
}

export interface AgentCheckScore {
  agentAddress: string;
  trustScore: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  explanation: string;
  signals: ScoringSignal[];
  scoredAt: number;
  transactionCount: number;
}

export interface OnChainResult {
  signature: string;
  slot: number;
  explorerUrl: string;
}

export interface TransactionStats {
  totalTransactions: number;
  failedCount: number;
  failureRate: number;
  avgFeeLamports: number;
  timeSpanDays: number;
  txPerDay: number;
  uniqueAccounts: number;
  topPrograms: ProgramStat[];
}

export interface ProgramStat {
  id: string;
  callCount: number;
  isTrusted: boolean;
  isFlagged: boolean;
}

export interface FinancialStats {
  totalVolumeLamports: number;
  balanceLamports: number;
  largestTxLamports: number;
  uniqueCounterparties: number;
}
