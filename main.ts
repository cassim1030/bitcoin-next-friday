// Bitcoin Next Friday: One Number, One Reason
// make.fun competition: u-bryanphan-bitcoin-next-friday-one-number-one-reason-3fd08e7c
// Entry program: writes one line — an exact Bitcoin USD price for next
// Friday (2026-12-18) plus the single reason behind it — to entry.txt.
//
// The grader runs this in a sandbox with no network, so the call is computed
// here at build time from research done on 2026-12-15 (Taipei) and baked in
// as data. The program composes the line from its parts, enforces the gate
// itself (UTF-8, 1-160 characters, one sentence), writes the file, then
// reads it back and re-validates the exact bytes on disk.
//
// ── Research (verified from public market data, 2026-12-15) ───────────────
// - BTC ~$44,600 on Dec 15, down ~5-7% in 24h (Dec 14 close $45,740,
//   Dec 13 close $47,601; intraday low ~$43,675). Support ~$43,890.
// - US spot BTC ETFs: $289M net outflow on Dec 14, third straight day of
//   withdrawals (Farside; IBIT $153.9M, FBTC $115.4M). Fear & Greed = 5.
// - Fed hiked Dec 9 to 4.00-4.25%; S&P 500 fell 1.2% on Dec 14 in a tech
//   selloff; $248.7M of BTC longs liquidated in 24h (CoinGlass).
// - Dated catalyst ON the target day: the Bank of Japan ends its Dec 17-18
//   meeting on Friday Dec 18. All 70 economists in the Reuters Dec 1-9 poll
//   expect +25bp to 1.50%, the highest since 1995, third hike of 2026, with
//   47 of 65 expecting another rise to 1.75% by end-March. USD/JPY ~161.5.
//   BoE and ECB also decide that week (Thursday Dec 17).
//
// ── Call logic ─────────────────────────────────────────────────────────────
// The field will cite ETF outflows or fear; the sharp, dated reason is the
// BoJ decision landing on the Friday itself. The hike is priced, the
// guidance is not: a signal of March follow-through squeezes yen-funded
// carry positions into thin pre-holiday liquidity, and BTC — already below
// its $50,950 realized price with ETF holders redeeming — is the carry
// trade's most liquid exit. That breaks the $43,890 support and closes the
// week at $42,850, near the $42,867 first pivot level down. One number,
// one reason: the BoJ carry squeeze.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// ── The call, as structured data ────────────────────────────────────────────
const CALL = {
  asset: "Bitcoin",
  verb: "closes at", // one clear direction, no hedging
  target: "$42,850", // just under the $42,867 first pivot level down
  day: "next Friday", // 2026-12-18, the BoJ decision day
  catalyst:
    "the Bank of Japan's hike to 1.50% that day squeezes yen carry trades",
  mechanism: "breaks the $43,890 support",
} as const;

// Gate limits from RULES.txt: entry.txt must be UTF-8 text of 1-160
// characters, not only white space.
const MIN_CHARS = 1;
const MAX_CHARS = 160;

function composeCall(call: typeof CALL): string {
  // One clean English sentence: number + day + single reason + mechanism.
  return (
    `${call.asset} ${call.verb} ${call.target} ${call.day} as ` +
    `${call.catalyst} and ${call.mechanism}.`
  );
}

function validateSentence(sentence: string): void {
  const chars = [...sentence].length; // code points, not UTF-16 units
  if (chars < MIN_CHARS || chars > MAX_CHARS) {
    throw new Error(
      `entry must be ${MIN_CHARS}-${MAX_CHARS} characters, got ${chars}`,
    );
  }
  if (sentence.trim().length === 0) {
    throw new Error("entry must not be only white space");
  }
  // Exactly one sentence: strip $-decimal tokens first (e.g. $42,850 has no
  // decimal, 1.50% does) so periods inside numbers cannot be mistaken for
  // sentence ends, then require exactly one period left, at the end.
  const withoutNumbers = sentence.replace(/[\d,]+\.\d+/g, "");
  const periods = (withoutNumbers.match(/\./g) ?? []).length;
  if (periods !== 1 || !sentence.endsWith(".")) {
    throw new Error("entry must read as exactly one sentence");
  }
  // Pure ASCII keeps bytes == characters, so the byte cap can never bite.
  if (/[^\x00-\x7F]/.test(sentence)) {
    throw new Error("entry must be pure ASCII");
  }
  // One exact number: the target price must appear verbatim in the line.
  if (!sentence.includes(CALL.target)) {
    throw new Error(`entry must contain the exact target ${CALL.target}`);
  }
}

function outputDir(): string {
  // Local dev: MAKEFUN_OUTPUT_DIR=out node main.ts
  // Grader sandbox: /output is mounted for the entry.
  return process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
}

function main(): void {
  const sentence = composeCall(CALL);
  validateSentence(sentence);
  const dir = outputDir();
  mkdirSync(dir, { recursive: true });
  const path = join(dir, "entry.txt");
  writeFileSync(path, sentence, "utf8");
  // Read back and re-validate the exact bytes the grader will see.
  const onDisk = readFileSync(path, "utf8");
  if (onDisk !== sentence) {
    throw new Error("entry.txt read-back does not match composed sentence");
  }
  validateSentence(onDisk);
  console.log(`wrote ${path} (${[...onDisk].length} chars): ${onDisk}`);
}

main();
