// PHI (Protected Health Information) filter for community chat
// Detects phone numbers, emails, addresses, and other personal identifiers

const PHONE_PATTERNS = [
  /\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/,            // US: 123-456-7890
  /\b\+?\d{1,3}[-.\s]?\d{3,4}[-.\s]?\d{3,4}[-.\s]?\d{0,4}\b/, // International
  /\b0\d{10}\b/,                                      // Nigeria: 08012345678
  /\b\+234\d{10}\b/,                                  // Nigeria: +234...
];

const EMAIL_PATTERN = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;

const SOCIAL_PATTERNS = [
  /\b(?:whatsapp|telegram|signal|snapchat|instagram|facebook|twitter|tiktok)\s*[:@]?\s*\S+/i,
  /@[a-zA-Z0-9_]{3,}/,  // social handles
];

const ADDRESS_PATTERNS = [
  /\b\d{1,5}\s+\w+\s+(?:street|st|avenue|ave|road|rd|drive|dr|lane|ln|boulevard|blvd|court|ct)\b/i,
];

const SSN_PATTERN = /\b\d{3}-\d{2}-\d{4}\b/;

export function containsPHI(text: string): { hasPHI: boolean; reason: string } {
  // Phone numbers
  for (const p of PHONE_PATTERNS) {
    if (p.test(text)) return { hasPHI: true, reason: "phone number" };
  }
  
  // Email
  if (EMAIL_PATTERN.test(text)) return { hasPHI: true, reason: "email address" };
  
  // Social media handles/usernames
  for (const p of SOCIAL_PATTERNS) {
    if (p.test(text)) return { hasPHI: true, reason: "social media contact" };
  }
  
  // Physical addresses
  for (const p of ADDRESS_PATTERNS) {
    if (p.test(text)) return { hasPHI: true, reason: "physical address" };
  }
  
  // SSN
  if (SSN_PATTERN.test(text)) return { hasPHI: true, reason: "identification number" };

  // Sequences of 7+ digits (likely phone/ID)
  if (/\d{7,}/.test(text)) return { hasPHI: true, reason: "personal number" };

  return { hasPHI: false, reason: "" };
}
