export const DELIVERY_PIN_KEY = "confirmed_delivery_pins";
export function validDeliveryPin(pin: string) { return /^[1-9]\d{5}$/.test(pin.trim()); }
export function normalizeDeliveryPins(value: string) {
  return Array.from(new Set(value.split(/[\s,;]+/).map((pin) => pin.trim()).filter(validDeliveryPin))).slice(0, 5000);
}
