"use client";

import {
  FormEvent,
  Suspense,
  useEffect,
  useState,
} from "react";
import {
  useParams,
  useRouter,
  useSearchParams,
} from "next/navigation";

import { businessHref } from "../../../../lib/business";
import PageLoading from "../../../../components/page-loading";
import { createClient } from "../../../../lib/supabase/client";

type SaleData = {
  sale_date: string;
  product_name: string;
  quantity: number;
  unit_price: number | string;
  notes: string | null;
};

function EditPenjualanContent() {
  const router = useRouter();
  const [supabase] = useState(createClient);
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const businessId = searchParams.get("business") ?? "";

  const id = params.id;

  const [saleDate, setSaleDate] = useState("");
  const [productName, setProductName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unitPrice, setUnitPrice] = useState("");
  const [notes, setNotes] = useState("");

  const [loadingData, setLoadingData] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  const total =
    Number(quantity || 0) * Number(unitPrice || 0);

  useEffect(() => {
    async function loadSale() {
      setLoadingData(true);
      setMessage("");

      const { data, error } = await supabase
        .from("sales")
        .select(
          "sale_date, product_name, quantity, unit_price, notes",
        )
        .eq("id", id)
        .eq("business_id", businessId)
        .maybeSingle();

      if (error) {
        setMessage(`Gagal mengambil data: ${error.message}`);
        setIsError(true);
        setLoadingData(false);
        return;
      }

      if (!data) {
        setMessage("Transaksi penjualan tidak ditemukan.");
        setIsError(true);
        setLoadingData(false);
        return;
      }

      const sale = data as SaleData;

      setSaleDate(sale.sale_date);
      setProductName(sale.product_name);
      setQuantity(String(sale.quantity));
      setUnitPrice(String(sale.unit_price));
      setNotes(sale.notes ?? "");
      setLoadingData(false);
    }

    if (id) {
      void loadSale();
    }
  }, [businessId, id, supabase]);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setSaving(true);
    setMessage("");
    setIsError(false);

    const numericQuantity = Number(quantity);
    const numericPrice = Number(unitPrice);

    if (
      !saleDate ||
      !productName.trim() ||
      !Number.isInteger(numericQuantity) ||
      numericQuantity <= 0 ||
      !Number.isFinite(numericPrice) ||
      numericPrice < 0
    ) {
      setMessage("Lengkapi data penjualan dengan benar.");
      setIsError(true);
      setSaving(false);
      return;
    }

    const { error } = await supabase
      .from("sales")
      .update({
        sale_date: saleDate,
        product_name: productName.trim(),
        quantity: numericQuantity,
        unit_price: numericPrice,
        notes: notes.trim() || null,
      })
      .eq("id", id)
      .eq("business_id", businessId);

    if (error) {
      setMessage(`Gagal memperbarui: ${error.message}`);
      setIsError(true);
      setSaving(false);
      return;
    }

    setMessage("Penjualan berhasil diperbarui.");
    setSaving(false);

    setTimeout(() => {
      router.push(businessHref("/riwayat", businessId));
      router.refresh();
    }, 700);
  }

  if (loadingData) {
    return (
      <main className="min-h-screen bg-slate-100 p-6">
        <div className="mx-auto max-w-xl">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <p className="text-sm text-slate-500">
              Memuat data penjualan...
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen p-4 md:p-8 lg:p-10">
      <div className="mx-auto max-w-xl">
        <header className="mb-6">
          <p className="text-sm font-semibold text-orange-600">
            Perbarui transaksi
          </p>

          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Edit Penjualan
          </h1>
        </header>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-7"
        >
          <div>
            <label
              htmlFor="sale-date"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Tanggal
            </label>

            <input
              id="sale-date"
              type="date"
              value={saleDate}
              onChange={(event) =>
                setSaleDate(event.target.value)
              }
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label
              htmlFor="product-name"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Nama produk
            </label>

            <input
              id="product-name"
              type="text"
              value={productName}
              onChange={(event) =>
                setProductName(event.target.value)
              }
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label
              htmlFor="quantity"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Jumlah terjual
            </label>

            <input
              id="quantity"
              type="number"
              min="1"
              step="1"
              value={quantity}
              onChange={(event) =>
                setQuantity(event.target.value)
              }
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label
              htmlFor="unit-price"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Harga satuan
            </label>

            <input
              id="unit-price"
              type="number"
              min="0"
              step="1"
              value={unitPrice}
              onChange={(event) =>
                setUnitPrice(event.target.value)
              }
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-orange-500"
            />
          </div>

          <div className="rounded-xl bg-slate-100 p-4">
            <p className="text-sm text-slate-500">
              Total penjualan
            </p>

            <p className="mt-1 text-xl font-bold text-slate-900">
              Rp {total.toLocaleString("id-ID")}
            </p>
          </div>

          <div>
            <label
              htmlFor="notes"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Catatan
            </label>

            <textarea
              id="notes"
              rows={3}
              value={notes}
              onChange={(event) =>
                setNotes(event.target.value)
              }
              className="w-full resize-none rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-orange-500"
            />
          </div>

          {message ? (
            <div
              className={
                isError
                  ? "rounded-xl bg-red-50 p-3 text-sm text-red-700"
                  : "rounded-xl bg-green-50 p-3 text-sm text-green-700"
              }
            >
              {message}
            </div>
          ) : null}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() =>
                router.push(
                  businessHref("/riwayat", businessId),
                )
              }
              disabled={saving}
              className="flex-1 rounded-xl border border-slate-300 px-4 py-3 font-semibold text-slate-700 disabled:opacity-50"
            >
              Batal
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-xl bg-orange-600 px-4 py-3 font-semibold text-white transition hover:bg-orange-700 disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

export default function EditPenjualanPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <EditPenjualanContent />
    </Suspense>
  );
}
