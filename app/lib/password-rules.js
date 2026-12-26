// Shared by the server, which decides, and the forms, which explain.
export const MIN_PASSWORD = 10;
export const MIN_ADMIN_PASSWORD = 12;
export const PASSWORD_HINT = `At least ${MIN_PASSWORD} characters. Three random words work well.`;

// The start of passwords people pick most often.
const COMMON = ['password', 'passw0rd', 'p@ssw0rd', 'p@ssword', 'qwerty', 'asdfgh', 'iloveyou', 'welcome', 'admin', 'letmein', 'breeze', 'webreeze', 'homestay', 'kerala', 'india', 'abc', 'abcdef', 'football', 'cricket'];
const RUNS = '01234567890123456789 98765432109876543210 abcdefghijklmnopqrstuvwxyz qwertyuiopasdfghjklzxcvbnm';

// Gives back a sentence to show, or null when the password is fine.
export function passwordProblem(password, { email = '', min = MIN_PASSWORD } = {}) {
  if (typeof password !== 'string' || password.length < min) return `Please use a password with at least ${min} characters`;
  // bcrypt ignores everything after 72 bytes
  if (new TextEncoder().encode(password).length > 72) return 'Please use a shorter password (up to 72 characters)';

  const lower = password.toLowerCase();
  const guess = 'This password is too easy to guess. Please choose another one, for example three random words.';
  if (new Set(lower).size < 5 || RUNS.includes(lower)) return guess;
  // "password123", "Kerala@2026": a common word with only digits and signs around it
  if (COMMON.includes(lower.replace(/^[^a-z]+|[^a-z]+$/g, '')) || COMMON.some((word) => lower.startsWith(word) && /^[\d\W_]*$/.test(lower.slice(word.length)))) return guess;
  const name = String(email).toLowerCase().split('@')[0];
  if (name.length >= 4 && lower.includes(name)) return 'Please choose a password that does not contain your email address';
  return null;
}
