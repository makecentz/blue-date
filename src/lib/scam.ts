// Simple scam-signal check used to warn members in chat.
const PATTERNS = [
  /cash\s?app|\$[a-z][a-z0-9_]{2,}/i,
  /venmo|zelle|paypal|western union|moneygram|wire (me|the)/i,
  /gift\s?cards?|itunes card|steam card/i,
  /crypto|bitcoin|btc|usdt|ethereum|investment (opportunity|platform)|forex/i,
  /send (me )?(money|cash|\$)|loan me|need (some )?money/i,
  /whats\s?app|telegram|hangouts|text me at|\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/i,
];

export function scamSignal(text: string): boolean {
  return PATTERNS.some((p) => p.test(text));
}
