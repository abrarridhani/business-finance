"use client";

import { FormEvent, Suspense, useState } from "react";
import {
  useRouter,
  useSearchParams,
} from "next/navigation";
import { businessHref } from "../../../lib/business";
import PageLoading from "../../../components/page-loading";
import { createClient } from "../../../lib/supabase/client";

const expenseCategories = [
  "Belanja Bahan",
  "Kemasan",
  "Gas",
  "Listrik",
  "Air",
  "Transportasi",
  "Promosi",
  "Gaji",
  "Peralatan",
  "Lainnya",
];

function getTodayDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Makassar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function TambahPengeluaranContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const businessId = searchParams.get("business") ?? "";
  const supabase = createClient();

  const [expenseDate, setExpenseDate] = useState(
    getTodayDate(),
  );
  const [category, setCategory] = useState(
    expenseCategories[0],
  );
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setLoading(true);
    setMessage("");
    setIsError(false);

    const numericAmount = Number(amount);

    if (
      !businessId ||
      !expenseDate ||
      !category ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      setMessage("Lengkapi data pengeluaran dengan benar.");
      setIsError(true);
      setLoading(false);
      return;
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      setMessage("Sesi login tidak ditemukan.");
      setIsError(true);
      setLoading(false);
      return;
    }

    const { error } = await supabase
      .from("expenses")
      .insert({
        user_id: user.id,
        business_id: businessId,
        expense_date: expenseDate,
        category,
        amount: numericAmount,
        notes: notes.trim() || null,
      });

    if (error) {
      setMessage(`Gagal menyimpan: ${error.message}`);
      setIsError(true);
      setLoading(false);
      return;
    }

    setMessage("Pengeluaran berhasil disimpan.");
    setAmount("");
    setNotes("");
    setLoading(false);

    setTimeout(() => {
      router.push(businessHref("/dashboard", businessId));
      router.refresh();
    }, 700);
  }

  return (
    <main className="min-h-screen p-4 md:p-8 lg:p-10">
      <div className="mx-auto max-w-xl">
        <header className="mb-6">
          <p className="text-sm font-semibold text-orange-600">
            Kas keluar
          </p>

          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Tambah Pengeluaran
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Catat seluruh pengeluaran operasional bisnis.
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-7"
        >
          <div>
            <label
              htmlFor="expense-date"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Tanggal
            </label>

            <input
              id="expense-date"
              type="date"
              value={expenseDate}
              onChange={(event) =>
                setExpenseDate(event.target.value)
              }
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label
              htmlFor="category"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Kategori
            </label>

            <select
              id="category"
              value={category}
              onChange={(event) =>
                setCategory(event.target.value)
              }
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-orange-500"
            >
              {expenseCategories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="amount"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Nominal pengeluaran
            </label>

            <input
              id="amount"
              type="number"
              min="1"
              step="1"
              value={amount}
              onChange={(event) =>
                setAmount(event.target.value)
              }
              placeholder="Contoh: 150000"
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-orange-500"
            />

            <p className="mt-2 text-sm text-slate-500">
              Rp {Number(amount || 0).toLocaleString("id-ID")}
            </p>
          </div>

          <div>
            <label
              htmlFor="notes"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Keterangan
            </label>

            <textarea
              id="notes"
              value={notes}
              onChange={(event) =>
                setNotes(event.target.value)
              }
              rows={3}
              placeholder="Contoh: Belanja bahan untuk produksi hari ini"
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
                  businessHref("/dashboard", businessId),
                )
              }
              disabled={loading}
              className="flex-1 rounded-xl border border-slate-300 px-4 py-3 font-semibold text-slate-700 disabled:opacity-50"
            >
              Batal
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-xl bg-orange-600 px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? "Menyimpan..."
                : "Simpan Pengeluaran"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

export default function TambahPengeluaranPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <TambahPengeluaranContent />
    </Suspense>
  );
}
