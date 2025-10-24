/**
 * Belgian OGM (Gestructureerde Mededeling) Validation Utility
 * Format: +++ddd/dddd/ddddd+++
 * Uses mod-97 algorithm for checksum validation
 */

const OGM_REGEX = /\+{3}(\d{3})\/(\d{4})\/(\d{5})\+{3}/;
const OGM_DIGITS_REGEX = /\d{12}/;

/**
 * Parse OGM from text (extract +++xxx/xxxx/xxxxx+++ pattern)
 */
export function parseOGM(text: string): string | null {
  if (!text) return null;
  
  // Remove all whitespace
  const cleaned = text.replace(/\s+/g, '');
  
  // Try to find the formatted OGM pattern
  const match = cleaned.match(OGM_REGEX);
  if (match) {
    return `+++${match[1]}/${match[2]}/${match[3]}+++`;
  }
  
  // Try to find 12 consecutive digits and format them
  const digitsMatch = cleaned.match(/\d{12}/);
  if (digitsMatch) {
    const digits = digitsMatch[0];
    return `+++${digits.slice(0, 3)}/${digits.slice(3, 7)}/${digits.slice(7, 12)}+++`;
  }
  
  return null;
}

/**
 * Validate OGM using mod-97 algorithm
 * Last 2 digits are checksum: (first 10 digits) mod 97
 * If result is 0, checksum is 97
 */
export function isValidOGM(ogm: string): boolean {
  if (!ogm) return false;
  
  // Extract digits only
  const digits = ogm.replace(/\D/g, '');
  
  if (digits.length !== 12) return false;
  
  // Get first 10 digits and last 2 (checksum)
  const body = digits.slice(0, 10);
  const checksum = parseInt(digits.slice(10, 12), 10);
  
  // Calculate expected checksum
  const bodyNum = parseInt(body, 10);
  let expectedChecksum = bodyNum % 97;
  
  // If mod 97 = 0, checksum should be 97
  if (expectedChecksum === 0) {
    expectedChecksum = 97;
  }
  
  return checksum === expectedChecksum;
}

/**
 * Normalize OGM for comparison (remove formatting, convert to uppercase)
 */
export function normalizeOGM(ogm: string | null): string {
  if (!ogm) return '';
  
  // Remove all non-digits
  const digits = ogm.replace(/\D/g, '');
  
  return digits;
}

/**
 * Format digits into OGM format (+++xxx/xxxx/xxxxx+++)
 */
export function formatOGM(digits: string): string | null {
  const cleaned = digits.replace(/\D/g, '');
  
  if (cleaned.length !== 12) return null;
  
  return `+++${cleaned.slice(0, 3)}/${cleaned.slice(3, 7)}/${cleaned.slice(7, 12)}+++`;
}

/**
 * Generate a valid OGM from a number (typically invoice number)
 */
export function generateOGM(invoiceNumber: number): string {
  // Ensure we have max 10 digits for the body
  const body = invoiceNumber % 10000000000; // Max 10 digits
  const bodyStr = body.toString().padStart(10, '0');
  
  // Calculate checksum
  let checksum = body % 97;
  if (checksum === 0) checksum = 97;
  const checksumStr = checksum.toString().padStart(2, '0');
  
  const digits = bodyStr + checksumStr;
  return `+++${digits.slice(0, 3)}/${digits.slice(3, 7)}/${digits.slice(7, 12)}+++`;
}

/**
 * Extract OGM from payment description or reference field
 */
export function extractOGM(description: string): string | null {
  if (!description) return null;
  
  // Try to parse the OGM
  const parsed = parseOGM(description);
  if (!parsed) return null;
  
  // Validate it
  if (!isValidOGM(parsed)) return null;
  
  return parsed;
}
