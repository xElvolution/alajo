/**
 * Every error shown to a person goes through here. Raw provider text, URLs, JSON and stack traces are
 * logged to the console for debugging and replaced by one plain line.
 */
const KNOWN: Record<string, string> = {
  BadParams: "Those circle settings are not allowed.",
  NotOpen: "This circle is no longer taking members.",
  AlreadyJoined: "You already have a seat in this circle.",
  NotRunning: "This circle is not running a round right now.",
  NotMember: "This wallet does not have a seat in this circle.",
  Rejected: "The chip did not accept this payment. You may have paid this round already.",
  TooEarly: "This round is not due yet.",
  NotFinished: "Bonds unlock after the last payout.",
  NothingToWithdraw: "There is nothing left to withdraw.",
  TransferFailed: "The token transfer did not go through. Check your USDT0 balance and approval.",
  Reentrancy: "Please try again.",
  BadChip: "The circuit did not answer as expected.",
  NotNamed: "This member has not named your wallet as their backer yet.",
  NotBondOwner: "Only the member or the person who posted this bond can withdraw it.",
  "Circle not found": "This circle does not exist.",
  "Not live yet": "Alajo is not live on X Layer mainnet yet. Circles open as soon as the contract is deployed.",
};

export function friendlyError(e: unknown): string {
  if (typeof console !== "undefined") console.error("[alajo]", e);
  const text = collect(e);
  for (const [name, line] of Object.entries(KNOWN)) if (text.includes(name)) return line;
  if (/user rejected|denied|rejected the request|4001/i.test(text)) return "You cancelled the request in your wallet.";
  if (/insufficient funds/i.test(text)) return "Not enough OKB for network fees.";
  if (/exceeds balance|transfer amount exceeds/i.test(text)) return "Not enough USDT0 in this wallet.";
  if (/no wallet|ethereum is undefined/i.test(text)) return "Open this page in a wallet browser such as OKX Wallet.";
  return "Something went wrong. Please try again.";
}

function collect(e: unknown, depth = 0): string {
  if (!e || depth > 4) return "";
  if (typeof e === "string") return e;
  if (typeof e !== "object") return String(e);
  const o = e as Record<string, unknown>;
  return [o.errorName, o.shortMessage, o.message, o.details, o.reason, o.data && typeof o.data === "object" ? (o.data as Record<string, unknown>).errorName : "", collect(o.cause, depth + 1)]
    .filter(Boolean)
    .join(" | ");
}
