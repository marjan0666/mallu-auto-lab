// Shared validation for the checkout UI and order API.
export const PHONE_PATTERN = /^[6-9]\d{9}$/;
export const PIN_PATTERN = /^[1-9]\d{5}$/;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function normalizePhone(value: string) {
  return value.trim().replace(/[\s()-]/g, "").replace(/^\+91(?=\d{10}$)/, "");
}
export function validPhone(value: string) {
  return PHONE_PATTERN.test(normalizePhone(value));
}
export function validPin(value: string) {
  return PIN_PATTERN.test(value.trim());
}
export function validEmail(value: string) {
  return EMAIL_PATTERN.test(value.trim());
}
