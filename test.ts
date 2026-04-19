import 'dotenv/config';
import fs from 'fs';
import { Keypair, Connection, LAMPORTS_PER_SOL } from '@solana/web3.js';

const connection = new Connection('https://api.devnet.solana.com', 'confirmed');

const keypair = Keypair.fromSecretKey(
  Uint8Array.from(JSON.parse(fs.readFileSync('../devnet-wallet.json', 'utf-8')))
);

async function main() {
  const balance = await connection.getBalance(keypair.publicKey);
  console.log("Wallet:", keypair.publicKey.toBase58());
  console.log("Balance:", balance / LAMPORTS_PER_SOL, "SOL");
}

main();
