import 'dotenv/config';
import { fetchTransactions, buildStats, buildFinancialStats, fetchBalance } from './helius.js';
import { scoreWallet } from './scorer.js';
import { loadOrCreateOracleKeypair, writeScoreToChain } from './chain.js';
import { AgentCheckScore, FinancialStats, OnChainResult } from './types.js';

// ─── Config ────────────────────────────────────────────────────────────────

const HELIUS_API_KEY = process.env.HELIUS_API_KEY ?? '';
const GROQ_API_KEY = process.env.GROQ_API_KEY ?? '';
const ORACLE_KEYPAIR_PATH = process.env.ORACLE_KEYPAIR_PATH ?? './oracle-keypair.json';
// Helius/mainnet RPC for fetching tx history; oracle writes always go to devnet
const SOLANA_RPC_URL = process.env.SOLANA_RPC_URL ?? 'https://api.devnet.solana.com';
const ORACLE_RPC_URL = process.env.ORACLE_RPC_URL ?? 'https://api.devnet.solana.com';
const TX_LIMIT = Number(process.env.TX_LIMIT ?? 100);

// ─── Entry Point ───────────────────────────────────────────────────────────

const agentAddress = process.argv[2];

if (!agentAddress) {
  console.error('Usage: tsx src/agentcheck.ts <wallet_address>');
  process.exit(1);
}

if (!HELIUS_API_KEY) {
  console.error('Missing HELIUS_API_KEY in .env');
  process.exit(1);
}

if (!GROQ_API_KEY) {
  console.error('Missing GROQ_API_KEY in .env');
  process.exit(1);
}

await run(agentAddress);

// ─── Orchestrator ──────────────────────────────────────────────────────────

async function run(address: string): Promise<void> {
  printBanner();

  // Step 1: Fetch transaction history
  console.log(`  Agent wallet : ${address}`);
  console.log(`  Fetching up to ${TX_LIMIT} transactions via Helius...\n`);

  const [transactions, balanceLamports] = await Promise.all([
    fetchTransactions(address, HELIUS_API_KEY, TX_LIMIT),
    fetchBalance(address, SOLANA_RPC_URL),
  ]);
  const stats = buildStats(transactions);
  const financials = buildFinancialStats(address, transactions, balanceLamports);

  console.log(`  ✓ ${stats.totalTransactions} transactions retrieved`);
  if (stats.totalTransactions > 0) {
    console.log(`    Timespan    : ${stats.timeSpanDays.toFixed(1)} days`);
    console.log(`    Tx/day      : ${stats.txPerDay.toFixed(2)}`);
    console.log(`    Failure rate: ${(stats.failureRate * 100).toFixed(1)}%`);
    console.log(`    Top program : ${stats.topPrograms[0]?.id ?? 'n/a'}`);
  }

  // Step 2: Score with Gemini
  console.log('\n  Scoring with Gemini AI...');
  const score = await scoreWallet(address, stats, GROQ_API_KEY);
  console.log('  ✓ Scoring complete\n');

  printScore(score, financials);

  // Step 3: Write to Solana devnet
  console.log('  Writing score to Solana devnet...');
  const oracleKeypair = loadOrCreateOracleKeypair(ORACLE_KEYPAIR_PATH);

  let onChain: OnChainResult | null = null;
  try {
    onChain = await writeScoreToChain(score, oracleKeypair, ORACLE_RPC_URL);
    console.log('  ✓ Score recorded on-chain');
    console.log(`    Signature : ${onChain.signature}`);
    console.log(`    Slot      : ${onChain.slot}`);
    console.log(`    Explorer  : ${onChain.explorerUrl}`);
  } catch (err) {
    console.warn(`  ⚠  On-chain write failed: ${(err as Error).message}`);
    console.warn('     Score was computed — fund the oracle wallet and retry.');
  }

  printFooter(score, onChain);
}

// ─── Display ───────────────────────────────────────────────────────────────

function printBanner(): void {
  console.log('');
  console.log('  ╔══════════════════════════════════════════════════════╗');
  console.log('  ║         AgentCheck — Solana Agent Reputation         ║');
  console.log('  ╚══════════════════════════════════════════════════════╝');
  console.log('');
}

function printScore(score: AgentCheckScore, financials: FinancialStats): void {
  const riskEmoji = { LOW: '✅', MEDIUM: '⚠️ ', HIGH: '🔴' }[score.riskLevel];
  const bar = buildScoreBar(score.trustScore);

  console.log('  ┌──────────────────────────────────────────────────────┐');
  console.log(`  │  TRUST SCORE  ${String(score.trustScore).padStart(3)}/100  ${bar}  │`);
  console.log(`  │  RISK LEVEL   ${score.riskLevel.padEnd(6)}  ${riskEmoji}                      │`);
  console.log('  └──────────────────────────────────────────────────────┘');
  console.log('');

  console.log('  FINANCIAL PROFILE');
  console.log(`  Current balance      : ${fmtSol(financials.balanceLamports).padStart(14)}`);
  console.log(`  Total SOL volume     : ${fmtSol(financials.totalVolumeLamports).padStart(14)}`);
  console.log(`  Largest single tx    : ${fmtSol(financials.largestTxLamports).padStart(14)}`);
  console.log(`  Unique counterparties: ${String(financials.uniqueCounterparties).padStart(14)}`);
  console.log('');

  console.log('  EXPLANATION');
  console.log(`  ${score.explanation}`);
  console.log('');
  console.log('  SIGNALS');
  for (const signal of score.signals) {
    const icon = signal.type === 'positive' ? '✅' : signal.type === 'negative' ? '🔴' : '•';
    console.log(`  ${icon}  ${signal.description}`);
  }
  console.log('');
}

function fmtSol(lamports: number): string {
  return `${(lamports / 1_000_000_000).toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} SOL`;
}

function printFooter(score: AgentCheckScore, onChain: OnChainResult | null): void {
  console.log('');
  console.log('  ──────────────────────────────────────────────────────');
  if (onChain) {
    console.log(`  Score for ${score.agentAddress.slice(0, 8)}... is live on devnet.`);
    console.log(`  Other agents can verify trust before interacting.`);
  }
  console.log(`  Scored at: ${new Date(score.scoredAt * 1000).toISOString()}`);
  console.log('');
}

function buildScoreBar(score: number): string {
  const filled = Math.round(score / 10);
  return '█'.repeat(filled) + '░'.repeat(10 - filled);
}
