import { createClient } from "@/lib/supabase/server";
import { isCodEnabled } from "@/lib/settings";
import { getReturnSettings } from "@/lib/returns";
import { DELIVERY_PIN_KEY } from "@/lib/delivery-pins";
import { saveCodEnabled, saveReturnSettings, saveDeliveryPins } from "./actions";

export default async function AdminSettingsPage() {
  const supabase = createClient();
  const [codEnabled, returns, pinRow] = await Promise.all([
    isCodEnabled(supabase),
    getReturnSettings(supabase),
    supabase.from("site_content").select("value").eq("key", DELIVERY_PIN_KEY).maybeSingle(),
  ]);

  return (
    <div className="max-w-xl space-y-8">
      <h1 className="text-2xl font-bold text-zinc-900">Store settings</h1>

      <form
        action={saveCodEnabled}
        className="space-y-5 rounded-lg border border-zinc-200 p-6"
      >
        <div className="flex items-start justify-between gap-6">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900">
              Cash on Delivery
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              When on, customers can choose to pay in cash when their order
              arrives. When off, checkout only offers online payment (Razorpay).
            </p>
            <p className="mt-3 text-sm">
              Status:{" "}
              <span
                className={`rounded px-2 py-0.5 text-xs font-semibold ${
                  codEnabled
                    ? "bg-green-100 text-green-700"
                    : "bg-zinc-100 text-zinc-600"
                }`}
              >
                {codEnabled ? "ON" : "OFF"}
              </span>
            </p>
          </div>

          <label className="relative inline-flex shrink-0 cursor-pointer items-center">
            <input
              type="checkbox"
              name="cod_enabled"
              defaultChecked={codEnabled}
              className="peer sr-only"
            />
            <span className="h-6 w-11 rounded-full bg-zinc-300 transition peer-checked:bg-brand-600 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-600 peer-focus-visible:ring-offset-2" />
            <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
            <span className="sr-only">Offer Cash on Delivery</span>
          </label>
        </div>

        <button type="submit" className="btn-primary">
          Save
        </button>
      </form>

      <form
        action={saveReturnSettings}
        className="space-y-5 rounded-lg border border-zinc-200 p-6"
      >
        <div className="flex items-start justify-between gap-6">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900">Returns</h2>
            <p className="mt-1 text-sm text-zinc-500">
              When on, customers see a Return button on delivered products for
              the number of days below, counted from the delivery date. You can
              also turn returns off for single products in Products.
            </p>
            <p className="mt-3 text-sm">
              Status:{" "}
              <span
                className={`rounded px-2 py-0.5 text-xs font-semibold ${
                  returns.enabled
                    ? "bg-green-100 text-green-700"
                    : "bg-zinc-100 text-zinc-600"
                }`}
              >
                {returns.enabled ? "ON" : "OFF"}
              </span>
            </p>
          </div>

          <label className="relative inline-flex shrink-0 cursor-pointer items-center">
            <input
              type="checkbox"
              name="returns_enabled"
              defaultChecked={returns.enabled}
              className="peer sr-only"
            />
            <span className="h-6 w-11 rounded-full bg-zinc-300 transition peer-checked:bg-brand-600 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-600 peer-focus-visible:ring-offset-2" />
            <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
            <span className="sr-only">Allow returns</span>
          </label>
        </div>

        <div className="max-w-[12rem]">
          <label className="label" htmlFor="return_window_days">
            Return window (days after delivery)
          </label>
          <input
            id="return_window_days"
            name="return_window_days"
            type="number"
            min={1}
            max={60}
            defaultValue={returns.windowDays}
            className="input"
          />
        </div>

        <button type="submit" className="btn-primary">
          Save
        </button>
      </form>
      <form action={saveDeliveryPins} className="space-y-4 rounded-lg border border-zinc-200 p-6">
        <h2 className="text-lg font-semibold">Confirmed delivery PIN codes</h2>
        <p className="text-sm text-zinc-500">Only enter PINs confirmed by your courier or supplier. Unlisted PINs ask customers to confirm via WhatsApp; they are not automatically blocked at checkout.</p>
        <label htmlFor="delivery-pins" className="label">One 6-digit PIN per line (or comma-separated)</label>
        <textarea id="delivery-pins" name="delivery_pins" rows={6} className="input" defaultValue={Array.isArray(pinRow.data?.value) ? pinRow.data.value.join("\n") : ""} />
        <button type="submit" className="btn-primary">Save delivery PINs</button>
      </form>
    </div>
  );
}
