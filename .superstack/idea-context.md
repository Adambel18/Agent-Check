# Idea Context

## idea
name: Solana Wallet Reputation Agent
description: >
  An AI agent that analyzes a Solana wallet's transaction history,
  scores it based on on-chain behavior, and warns you before you do
  something that hurts your reputation.

## validation
demand_signals:
  - "On-chain credit scoring is an active vertical (CryptoCreditScore, Karma3, Huma Finance building undercollateralized lending gated by wallet scores)"
  - "Solana Agent Registry went live March 2026 — agent wallet reputation is an active infra need with no clear consumer product"
  - "Multiple editorial articles and Twitter threads in 2024–25 on on-chain reputation for DeFi access"

risks:
  - category: technical
    description: "Pre-transaction warning requires tx simulation + reputation delta scoring — 6–8 week problem, not MVP scope"
    severity: high
  - category: market
    description: "Reputation is undefined without picking one canonical use case (credit score vs. agent safety vs. allowlist eligibility)"
    severity: high
  - category: competition
    description: "AML/compliance wallet scoring lane is closed — Scorechain, MistTrack, Nansen are well-funded and ahead"
    severity: medium
  - category: regulatory
    description: "Informational self-scoring is not regulated; only becomes an issue if making lending decisions"
    severity: low

go_no_go: pivot
confidence: 0.55

next_steps:
  - "Pick one wedge: (A) AI Agent Wallet Scorer, (B) DeFi Credit Score, (C) Allowlist/Airdrop Eligibility Checker"
  - "Talk to 5 target users this week before writing code"
  - "Build 2-week scoring MVP via Helius API + Claude API — no pre-transaction warnings yet"
  - "Check Solana Agent Registry (solana.com/agent-registry) for Reputation Registry integration hooks"
  - "Run /colosseum-copilot to check for similar past hackathon attempts"
