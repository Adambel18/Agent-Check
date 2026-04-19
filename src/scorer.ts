import Groq from 'groq-sdk';
import { AgentCheckScore, TransactionStats } from './types.js';

const MODEL = 'llama-3.3-70b-versatile';

export async function scoreWallet(
  walletAddress: string,
  stats: TransactionStats,
  apiKey: string
): Promise<AgentCheckScore> {
  const groq = new Groq({ apiKey });
  const prompt = buildPrompt(walletAddress, stats);

  const completion = await groq.chat.completions.create({
    model: MODEL,
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.1,
    response_format: { type: 'json_object' },
  });

  const text = completion.choices[0]?.message?.content ?? '';
  return parseResponse(walletAddress, text, stats.totalTransactions);
}

function buildPrompt(walletAddress: string, stats: TransactionStats): string {
  const programLines = stats.topPrograms
    .map(p => {
      const flags = [p.isTrusted ? '[TRUSTED]' : '', p.isFlagged ? '[FLAGGED ⚠️]' : '']
        .filter(Boolean)
        .join(' ');
      return `  - ${p.id}: ${p.callCount} calls ${flags}`.trimEnd();
    })
    .join('\n');

  return `You are AgentCheck, a Solana AI agent wallet reputation oracle. Your job is to assess whether an AI agent wallet can be trusted to operate autonomously on-chain.

WALLET: ${walletAddress}

TRANSACTION STATS (last ${stats.totalTransactions} transactions):
- Time span: ${stats.timeSpanDays.toFixed(1)} days
- Transactions/day: ${stats.txPerDay.toFixed(2)}
- Failed transactions: ${stats.failedCount} (${(stats.failureRate * 100).toFixed(1)}%)
- Avg fee: ${stats.avgFeeLamports.toFixed(0)} lamports
- Unique accounts interacted: ${stats.uniqueAccounts}
- Has trusted protocol interactions: ${stats.topPrograms.some(p => p.isTrusted)}
- Has flagged program interactions: ${stats.topPrograms.some(p => p.isFlagged)}

TOP PROGRAMS:
${programLines || '  (no transactions)'}

SCORING SIGNALS TO EVALUATE:
Negative (lowers trust):
- Any interaction with flagged/rugged contracts
- Failure rate above 20% (suggests probing or malicious behavior)
- Extreme velocity (>200 tx/day) without established protocol usage
- Zero trusted protocol interactions with non-trivial activity
- Very sparse history (<5 transactions, impossible to assess)

Positive (raises trust):
- Regular use of established, audited protocols (Jupiter, Orca, Marinade, Kamino, MarginFi, Solend)
- Failure rate below 5%
- Stable, non-erratic transaction cadence
- History spanning multiple weeks
- Sensible fee patterns (not dust-spamming)

Respond with valid JSON only:
{
  "trustScore": <integer 0-100>,
  "riskLevel": "<LOW|MEDIUM|HIGH>",
  "explanation": "<2-3 sentences of plain English for a developer reading this before authorizing an agent>",
  "signals": [
    { "type": "<positive|negative|neutral>", "description": "<specific, factual observation>" }
  ]
}

Calibration:
- 0-33  → HIGH risk
- 34-66 → MEDIUM risk
- 67-100 → LOW risk
- Fewer than 5 transactions: cap at 35, flag as "insufficient history"
- Include 3-6 signals, grounded in the data above`;
}

function parseResponse(
  walletAddress: string,
  responseText: string,
  transactionCount: number
): AgentCheckScore {
  const match = responseText.match(/\{[\s\S]*\}/);
  if (!match) throw new Error(`Groq returned no JSON.\nRaw response:\n${responseText}`);

  let parsed: {
    trustScore: number;
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
    explanation: string;
    signals: Array<{ type: 'positive' | 'negative' | 'neutral'; description: string }>;
  };

  try {
    parsed = JSON.parse(match[0]);
  } catch (e) {
    throw new Error(`Failed to parse Groq JSON: ${(e as Error).message}\nRaw: ${match[0]}`);
  }

  return {
    agentAddress: walletAddress,
    trustScore: Math.max(0, Math.min(100, Math.round(Number(parsed.trustScore)))),
    riskLevel: parsed.riskLevel,
    explanation: parsed.explanation,
    signals: parsed.signals ?? [],
    scoredAt: Math.floor(Date.now() / 1000),
    transactionCount,
  };
}
