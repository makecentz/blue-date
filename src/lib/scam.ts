// Local warning only. A match never sends a message to a moderation provider.
const PATTERNS = [
  /cash[\s.-]?app|\$[a-z][a-z0-9_]{2,}/i,
  /\b(venmo|zelle|paypal|western union|moneygram)\b|wire (me|the)/i,
  /gift[\s.-]?cards?|itunes card|steam card/i,
  /\b(crypto|bitcoin|btc|usdt|ethereum|forex)\b|investment (opportunity|platform)/i,
  /send (me )?(money|cash|\$)|loan me|need (some )?money/i,
  /whats[\s.-]?app|telegram|hangouts|text me at|\b\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/i,
  /\b(verification|security|one[ -]?time|6[ -]?digit|six[ -]?digit|sign[ -]?in|authenticator) code\b|\bpasscode\b/i,
  /(?:share|send|forward|tell) (?:me )?(?:the |your )?(?:password|code|otp|bank details)\b/i,
  /(?:pay|cover) (?:my |the )?(?:fare|airfare|medical bills?|transfer fees?|customs fees?)\b/i,
];

export function scamSignal(text: string): boolean {
  const readable = text
    .normalize("NFKC")
    .replace(/[\u200b-\u200f\ufeff]/g, "")
    .replace(/\s+/g, " ");
  return PATTERNS.some((p) => p.test(readable));
}
