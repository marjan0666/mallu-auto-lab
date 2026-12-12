const storeName = process.env.NEXT_PUBLIC_STORE_NAME ?? "Mallu Auto Lab";

export default function AboutPage() {
  return (
    <div className="container-page max-w-3xl py-16">
      <h1 className="text-2xl font-bold text-zinc-900">About {storeName}</h1>
      <p className="mt-4 text-zinc-600">
        {storeName} brings together stylish footwear, Hot Wheels display stands,
        jersey frames, dashboard accessories and unique gifts for everyday life
        and collectors.
      </p>
      <p className="mt-4 text-zinc-600">
        Need help choosing a size, finding a product, placing an order or arranging a bulk order?
        Reach out to us on WhatsApp using the chat button in the corner of the screen.
      </p>
    </div>
  );
}
