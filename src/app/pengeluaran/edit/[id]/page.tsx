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

type ExpenseData = {
  expense_date: string;
  category: string;
  amount: number | string;
  notes: string | null;
};

function EditPengeluaranContent() {
  const router = useRouter();
  const [supabase] = useState(createClient);
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const businessId = searchParams.get("business") ?? "";

  const id = params.id;

  const [expenseDate, setExpenseDate] = useState("");
  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");

  const [loadingData, setLoadingData] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    async function loadExpense() {
      setLoadingData(true);
      setMessage("");

      const { data, error } = await supabase
        .from("expenses")
        .select("expense_date, category, amount, notes")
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
        setMessage("Transaksi pengeluaran tidak ditemukan.");
        setIsError(true);
        setLoadingData(false);
        return;
      }

      const expense = data as ExpenseData;

      setExpenseDate(expense.expense_date);
      setCategory(expense.category);
      setAmount(String(expense.amount));
      setNotes(expense.notes ?? "");
      setLoadingData(false);
    }

    if (id) {
      void loadExpense();
    }
  }, [businessId, id, supabase]);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setSaving(true);
    setMessage("");
    setIsError(false);

    const numericAmount = Number(amount);

    if (
      !expenseDate ||
      !category ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      setMessage("Lengkapi data pengeluaran dengan benar.");
      setIsError(true);
      setSaving(false);
      return;
    }

    const { error } = await supabase
      .from("expenses")
      .update({
        expense_date: expenseDate,
        category,
        amount: numericAmount,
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

    setMessage("Pengeluaran berhasil diperbarui.");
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
              Memuat data pengeluaran...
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
            Edit Pengeluaran
          </h1>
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
              required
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

export default function EditPengeluaranPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <EditPengeluaranContent />
    </Suspense>
  );
}
