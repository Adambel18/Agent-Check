import {
  Connection,
  Keypair,
  Transaction,
  TransactionInstruction,
  sendAndConfirmTransaction,
  PublicKey,
  LAMPORTS_PER_SOL,
} from '@solana/web3.js';
import { readFileSync, existsSync, writeFileSync } from 'fs';
import { AgentCheckScore, OnChainResult } from './types.js';

// SPL Memo v2 — no custom program needed
const MEMO_PROGRAM_ID = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr');
const DEVNET_RPC = 'https://api.devnet.solana.com';
const MIN_BALANCE_SOL = 0.005;

export function loadOrCreateOracleKeypair(keyPath: string): Keypair {
  if (existsSync(keyPath)) {
    const raw: number[] = JSON.parse(readFileSync(keyPath, 'utf8'));
    return Keypair.fromSecretKey(Uint8Array.from(raw));
  }

  const keypair = Keypair.generate();
  writeFileSync(keyPath, JSON.stringify(Array.from(keypair.secretKey)));
  console.log(`\n  Created oracle keypair → ${keyPath}`);
  console.log(`  Public key: ${keypair.publicKey.toBase58()}`);
  console.log(`  Fund it:    https://faucet.solana.com/?address=${keypair.publicKey.toBase58()}\n`);
  return keypair;
}

export async function writeScoreToChain(
  score: AgentCheckScore,
  oracleKeypair: Keypair,
  rpcUrl = DEVNET_RPC
): Promise<OnChainResult> {
  const connection = new Connection(rpcUrl, 'confirmed');

  await assertSufficientBalance(connection, oracleKeypair.publicKey);

  const sigCounts = score.signals.reduce(
    (acc, sig) => {
      if (sig.type === 'positive') acc.pos++;
      else if (sig.type === 'negative') acc.neg++;
      return acc;
    },
    { pos: 0, neg: 0 }
  );

  const payload = JSON.stringify({
    v: 1,
    p: 'agentcheck',
    a: score.agentAddress,
    s: score.trustScore,
    r: score.riskLevel,
    e: score.explanation.slice(0, 200),
    sig: sigCounts,
    t: score.scoredAt,
    n: score.transactionCount,
  });

  const instruction = new TransactionInstruction({
    keys: [{ pubkey: oracleKeypair.publicKey, isSigner: true, isWritable: false }],
    programId: MEMO_PROGRAM_ID,
    data: Buffer.from(payload, 'utf8'),
  });

  const tx = new Transaction().add(instruction);
  const signature = await sendAndConfirmTransaction(connection, tx, [oracleKeypair], {
    commitment: 'confirmed',
  });

  const txInfo = await connection.getTransaction(signature, { commitment: 'confirmed' });

  return {
    signature,
    slot: txInfo?.slot ?? 0,
    explorerUrl: `https://explorer.solana.com/tx/${signature}?cluster=devnet`,
  };
}

async function assertSufficientBalance(connection: Connection, pubkey: PublicKey): Promise<void> {
  const balance = await connection.getBalance(pubkey);
  if (balance / LAMPORTS_PER_SOL < MIN_BALANCE_SOL) {
    throw new Error(
      `Oracle wallet has insufficient SOL (${(balance / LAMPORTS_PER_SOL).toFixed(4)} SOL).\n` +
        `  Fund it at: https://faucet.solana.com/?address=${pubkey.toBase58()}`
    );
  }
}
