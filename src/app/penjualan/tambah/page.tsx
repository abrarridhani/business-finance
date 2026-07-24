"use client";

import { FormEvent, Suspense, useState } from "react";
import {
  useRouter,
  useSearchParams,
} from "next/navigation";
import { businessHref } from "../../../lib/business";
import PageLoading from "../../../components/page-loading";
import { createClient } from "../../../lib/supabase/client";

function TambahPenjualanContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const businessId = searchParams.get("business") ?? "";
  const supabase = createClient();

  const [productName, setProductName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unitPrice, setUnitPrice] = useState("");
  const [saleDate, setSaleDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const total =
    Number(quantity || 0) * Number(unitPrice || 0);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const qty = Number(quantity);
    const price = Number(unitPrice);

    if (
      !businessId ||
      !productName.trim() ||
      qty <= 0 ||
      price < 0
    ) {
      setMessage("Lengkapi data penjualan dengan benar.");
      setLoading(false);
      return;
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      setMessage("Sesi login tidak ditemukan.");
      setLoading(false);
      return;
    }

    const { error } = await supabase.from("sales").insert({
      user_id: user.id,
      business_id: businessId,
      sale_date: saleDate,
      product_name: productName.trim(),
      quantity: qty,
      unit_price: price,
      notes: notes.trim() || null,
    });

    if (error) {
      setMessage(`Gagal menyimpan: ${error.message}`);
      setLoading(false);
      return;
    }

    setMessage("Penjualan berhasil disimpan.");
    setProductName("");
    setQuantity("1");
    setUnitPrice("");
    setNotes("");
    setLoading(false);

    router.push(businessHref("/dashboard", businessId));
    router.refresh();
  }

  return (
    <main className="min-h-screen p-4 md:p-8 lg:p-10">
      <div className="mx-auto max-w-xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">
            Tambah Penjualan
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Catat produk yang terjual.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-7"
        >
          <div>
            <label className="mb-2 block text-sm font-medium">
              Tanggal
            </label>

            <input
              type="date"
              value={saleDate}
              onChange={(event) => setSaleDate(event.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Nama produk
            </label>

            <input
              type="text"
              value={productName}
              onChange={(event) => setProductName(event.target.value)}
              placeholder="Contoh: Produk A"
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Jumlah terjual
            </label>

            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Harga satuan
            </label>

            <input
              type="number"
              min="0"
              value={unitPrice}
              onChange={(event) => setUnitPrice(event.target.value)}
              placeholder="Contoh: 50000"
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3"
            />
          </div>

          <div className="rounded-xl bg-slate-100 p-4">
            <p className="text-sm text-slate-500">
              Total penjualan
            </p>

            <p className="mt-1 text-xl font-bold">
              Rp {total.toLocaleString("id-ID")}
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Catatan
            </label>

            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={3}
              className="w-full rounded-xl border border-slate-300 px-4 py-3"
            />
          </div>

          {message && (
            <p className="text-sm text-slate-700">{message}</p>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() =>
                router.push(
                  businessHref("/dashboard", businessId),
                )
              }
              className="flex-1 rounded-xl border border-slate-300 px-4 py-3 font-semibold"
            >
              Batal
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-xl bg-orange-600 px-4 py-3 font-semibold text-white disabled:opacity-50"
            >
              {loading ? "Menyimpan..." : "Simpan Penjualan"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

export default function TambahPenjualanPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <TambahPenjualanContent />
    </Suspense>
  );
}
