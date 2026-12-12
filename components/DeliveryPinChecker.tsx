"use client";
import { useState } from "react";
import { validDeliveryPin } from "@/lib/delivery-pins";

export function DeliveryPinChecker({ title, slug, confirmedPins, codAvailable }: { title: string; slug: string; confirmedPins: string[]; codAvailable: boolean }) {
  const [pin, setPin] = useState("");
  const [checked, setChecked] = useState("");
  const valid = validDeliveryPin(checked);
  const confirmed = valid && confirmedPins.includes(checked.trim());
  const number = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  const message = `Hi Mallu Auto Lab! Can you confirm delivery availability, estimated arrival and payment options for PIN ${checked.trim()}? Product: ${title}. https://www.malluautolab.com/products/${slug}`;
  return <section className="rounded-lg border border-zinc-200 bg-white p-4">
    <h2 className="font-semibold">Check delivery</h2>
    <form onSubmit={(e) => { e.preventDefault(); setChecked(pin.trim()); }} className="mt-3 flex gap-2">
      <input aria-label="Delivery PIN code" value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, "").slice(0, 6)); setChecked(""); }} inputMode="numeric" autoComplete="postal-code" placeholder="Enter 6-digit PIN" maxLength={6} className="input min-w-0 flex-1" required />
      <button className="btn-secondary shrink-0" type="submit">Check</button>
    </form>
    {checked && <div role="status" className="mt-3 text-sm">
      {!valid ? <p className="text-red-700">Enter a valid 6-digit Indian PIN code.</p> : confirmed ?
        <div className="space-y-1"><p className="font-semibold text-green-800">Delivery listed as available for {checked}.</p><p className="text-zinc-600">Free shipping. {codAvailable ? "COD is offered for this product; confirmation depends on the destination." : "Online payment only."} See the shipping policy for general timing.</p></div> :
        <div className="space-y-1"><p className="font-medium text-zinc-800">Delivery availability has not been confirmed for {checked}.</p><p className="text-zinc-600">Ask us to confirm serviceability and estimated arrival before ordering.</p></div>}
      {valid && number && <a href={`https://wa.me/${number}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block font-semibold text-green-800 underline">Confirm on WhatsApp</a>}
    </div>}
  </section>;
}
