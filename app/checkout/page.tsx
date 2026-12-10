"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useCartStore } from "@/lib/cart-store";
import { pixelItems, trackMetaEvent } from "@/lib/meta-pixel";
import { formatPrice } from "@/lib/format";
import { RazorpayButton } from "@/components/RazorpayButton";
import { createClient } from "@/lib/supabase/client";
import { getCodBlockedProducts, isCodEnabled } from "@/lib/settings";
import type { PaymentMethod, ShippingAddress } from "@/lib/types";

const emptyAddress: ShippingAddress = {
  full_name: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postal_code: "",
  country: "India",
};

export default function CheckoutPage() {
  const { lines, subtotal } = useCartStore();
  const [hydrated, setHydrated] = useState(false);
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState<ShippingAddress>(emptyAddress);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("razorpay");
  const [discountInput, setDiscountInput] = useState("");
  const [applying, setApplying] = useState(false);
  const [discountError, setDiscountError] = useState<string | null>(null);
  const [appliedDiscount, setAppliedDiscount] = useState<{
    code: string;
    amount: number;
    message: string;
  } | null>(null);

  const [codEnabled, setCodEnabled] = useState(false);
  const [codBlocked, setCodBlocked] = useState<string[]>([]);
  const cartProductIds = [...new Set(lines.map((l) => l.productId))]
    .sort()
    .join(",");

  useEffect(() => setHydrated(true), []);
  const checkoutTracked = useRef(false);

  useEffect(() => {
    if (!hydrated || !lines.length || checkoutTracked.current) return;
    checkoutTracked.current = trackMetaEvent("InitiateCheckout", pixelItems(
      lines.map((line) => ({
        id: line.productId,
        quantity: line.quantity,
        item_price: line.price,
      })),
    ));
  }, [hydrated, lines]);

  useEffect(() => {
    const ids = cartProductIds ? cartProductIds.split(",") : [];
    getCodBlockedProducts(createClient(), ids).then((blocked) => {
      setCodBlocked(blocked);
      if (blocked.length > 0) setPaymentMethod("razorpay");
    });
  }, [cartProductIds]);

  useEffect(() => {
    isCodEnabled(createClient()).then((enabled) => {
      setCodEnabled(enabled);
      if (!enabled) setPaymentMethod("razorpay");
    });
  }, []);

  async function handleApplyDiscount() {
    setApplying(true);
    setDiscountError(null);
    try {
      const res = await fetch("/api/checkout/validate-discount", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: discountInput, subtotal: subtotal() }),
      });
      const data = await res.json();
      if (!data.valid) {
        setDiscountError(data.message ?? "Invalid code.");
        setAppliedDiscount(null);
        return;
      }
      setAppliedDiscount({
        code: data.code,
        amount: data.amount,
        message: data.message,
      });
    } catch {
      setDiscountError("Could not check that code. Please try again.");
    } finally {
      setApplying(false);
    }
  }

  if (!hydrated) return null;

  if (lines.length === 0) {
    return (
      <div className="container-page py-20 text-center">
        <p className="text-lg font-medium text-zinc-900">Your cart is empty</p>
        <Link href="/shop" className="btn-primary mt-6 inline-flex">
          Continue shopping
        </Link>
      </div>
    );
  }

  const formValid =
    email.includes("@") &&
    address.full_name &&
    address.phone &&
    address.line1 &&
    address.city &&
    address.state &&
    address.postal_code &&
    address.country;

  return (
    <div className="container-page py-12">
      <h1 className="text-2xl font-bold text-zinc-900">Checkout</h1>

      <div className="mt-8 grid gap-10 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div>
            <label className="label">Email</label>
            <input
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Full name</label>
              <input
                className="input"
                value={address.full_name}
                onChange={(e) =>
                  setAddress({ ...address, full_name: e.target.value })
                }
              />
            </div>
            <div>
              <label className="label">Phone</label>
              <input
                className="input"
                value={address.phone}
                onChange={(e) =>
                  setAddress({ ...address, phone: e.target.value })
                }
              />
            </div>
          </div>

          <div>
            <label className="label">Address line 1</label>
            <input
              className="input"
              value={address.line1}
              onChange={(e) =>
                setAddress({ ...address, line1: e.target.value })
              }
            />
          </div>
          <div>
            <label className="label">Address line 2 (optional)</label>
            <input
              className="input"
              value={address.line2}
              onChange={(e) =>
                setAddress({ ...address, line2: e.target.value })
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label">City</label>
              <input
                className="input"
                value={address.city}
                onChange={(e) =>
                  setAddress({ ...address, city: e.target.value })
                }
              />
            </div>
            <div>
              <label className="label">State</label>
              <input
                className="input"
                value={address.state}
                onChange={(e) =>
                  setAddress({ ...address, state: e.target.value })
                }
              />
            </div>
            <div>
              <label className="label">PIN code</label>
              <input
                className="input"
                value={address.postal_code}
                onChange={(e) =>
                  setAddress({ ...address, postal_code: e.target.value })
                }
              />
            </div>
          </div>
        </div>

        <div className="h-fit space-y-4 rounded-lg border border-zinc-200 p-6">
          {lines.map((line) => (
            <div
              key={`${line.productId}-${line.variantId}`}
              className="flex justify-between text-sm"
            >
              <span>
                {line.title}
                {line.variantName ? ` (${line.variantName})` : ""} ×{" "}
                {line.quantity}
              </span>
              <span>{formatPrice(line.price * line.quantity)}</span>
            </div>
          ))}
          <div className="border-t border-zinc-200 pt-4">
            <div className="flex gap-2">
              <input
                className="input"
                placeholder="Discount code"
                value={discountInput}
                onChange={(e) => setDiscountInput(e.target.value)}
                disabled={!!appliedDiscount}
              />
              {appliedDiscount ? (
                <button
                  type="button"
                  className="btn-secondary shrink-0"
                  onClick={() => {
                    setAppliedDiscount(null);
                    setDiscountInput("");
                    setDiscountError(null);
                  }}
                >
                  Remove
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-secondary shrink-0"
                  disabled={applying || !discountInput}
                  onClick={handleApplyDiscount}
                >
                  {applying ? "Checking…" : "Apply"}
                </button>
              )}
            </div>
            {discountError && (
              <p className="mt-1 text-xs text-red-600">{discountError}</p>
            )}
            {appliedDiscount && (
              <p className="mt-1 text-xs text-green-600">
                {appliedDiscount.message}
              </p>
            )}
          </div>

          <div className="flex justify-between text-sm">
            <span>Subtotal</span>
            <span>{formatPrice(subtotal())}</span>
          </div>
          {appliedDiscount && (
            <div className="flex justify-between text-sm text-green-600">
              <span>Discount ({appliedDiscount.code})</span>
              <span>−{formatPrice(appliedDiscount.amount)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-zinc-200 pt-4 text-base font-semibold">
            <span>Total</span>
            <span>
              {formatPrice(
                Math.max(subtotal() - (appliedDiscount?.amount ?? 0), 0),
              )}
            </span>
          </div>

          <fieldset className="space-y-2 border-t border-zinc-200 pt-4">
            <legend className="mb-2 text-sm font-semibold text-zinc-900">
              Payment method
            </legend>
            {(
              [
                {
                  value: "razorpay",
                  label: "Pay online",
                  hint: "UPI, cards, net banking (Razorpay)",
                },
                {
                  value: "cod",
                  label: "Cash on Delivery",
                  hint: "Pay in cash when your order arrives",
                },
              ] as const
            )
              .filter(
                (opt) =>
                  opt.value !== "cod" ||
                  (codEnabled && codBlocked.length === 0),
              )
              .map((opt) => (
                <label
                  key={opt.value}
                  className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 text-sm ${
                    paymentMethod === opt.value
                      ? "border-zinc-900"
                      : "border-zinc-200"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={opt.value}
                    checked={paymentMethod === opt.value}
                    onChange={() => setPaymentMethod(opt.value)}
                    className="mt-0.5"
                  />
                  <span>
                    <span className="block font-medium text-zinc-900">
                      {opt.label}
                    </span>
                    <span className="block text-xs text-zinc-500">
                      {opt.hint}
                    </span>
                  </span>
                </label>
              ))}
            {codEnabled && codBlocked.length > 0 && (
              <p className="text-xs text-zinc-500">
                Cash on Delivery isn&apos;t available for:{" "}
                {codBlocked.join(", ")}.
              </p>
            )}
          </fieldset>

          <RazorpayButton
            contactEmail={email}
            contactPhone={address.phone}
            shippingAddress={address}
            discountCode={appliedDiscount?.code ?? null}
            paymentMethod={paymentMethod}
            disabled={!formValid}
          />
        </div>
      </div>
    </div>
  );
}
