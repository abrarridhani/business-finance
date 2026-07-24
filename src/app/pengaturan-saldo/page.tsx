"use client";

import {
  FormEvent,
  Suspense,
  useEffect,
  useState,
} from "react";
import Link from "next/link";
import {
  useRouter,
  useSearchParams,
} from "next/navigation";

import { businessHref } from "../../lib/business";
import PageLoading from "../../components/page-loading";
import { createClient } from "../../lib/supabase/client";

type AdjustmentType = "addition" | "withdrawal";

type BusinessSetting = {
  id: string;
  name: string;
  opening_balance: number | string;
};

function getTodayDate(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Makassar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find(
    (part) => part.type === "year",
  )?.value;

  const month = parts.find(
    (part) => part.type === "month",
  )?.value;

  const day = parts.find(
    (part) => part.type === "day",
  )?.value;

  return `${year}-${month}-${day}`;
}

function PengaturanSaldoContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const businessId = searchParams.get("business") ?? "";
  const [supabase] = useState(createClient);

  const [settingId, setSettingId] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [openingBalance, setOpeningBalance] =
    useState("");

  const [adjustmentDate, setAdjustmentDate] =
    useState(getTodayDate());

  const [adjustmentType, setAdjustmentType] =
    useState<AdjustmentType>("addition");

  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");

  const [loadingData, setLoadingData] = useState(true);
  const [savingSetting, setSavingSetting] =
    useState(false);
  const [savingAdjustment, setSavingAdjustment] =
    useState(false);

  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    async function loadSetting() {
      setLoadingData(true);

      const { data, error } = await supabase
        .from("businesses")
        .select("id, name, opening_balance")
        .eq("id", businessId)
        .maybeSingle();

      if (error) {
        setMessage(
          `Gagal mengambil pengaturan: ${error.message}`,
        );
        setIsError(true);
        setLoadingData(false);
        return;
      }

      if (!data) {
        setMessage("Pengaturan bisnis belum tersedia.");
        setIsError(true);
        setLoadingData(false);
        return;
      }

      const setting = data as BusinessSetting;

      setSettingId(setting.id);
      setBusinessName(setting.name);
      setOpeningBalance(
        String(setting.opening_balance),
      );

      setLoadingData(false);
    }

    void loadSetting();
  }, [businessId, supabase]);

  async function handleUpdateSetting(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setSavingSetting(true);
    setMessage("");
    setIsError(false);

    const numericOpeningBalance =
      Number(openingBalance);

    if (
      !settingId ||
      !businessName.trim() ||
      !Number.isFinite(numericOpeningBalance) ||
      numericOpeningBalance < 0
    ) {
      setMessage("Lengkapi pengaturan dengan benar.");
      setIsError(true);
      setSavingSetting(false);
      return;
    }

    const { error } = await supabase
      .from("businesses")
      .update({
        name: businessName.trim(),
        opening_balance: numericOpeningBalance,
        updated_at: new Date().toISOString(),
      })
      .eq("id", settingId);

    if (error) {
      setMessage(
        `Gagal memperbarui pengaturan: ${error.message}`,
      );
      setIsError(true);
      setSavingSetting(false);
      return;
    }

    setMessage("Pengaturan bisnis berhasil diperbarui.");
    setSavingSetting(false);

    router.refresh();
  }

  async function handleAddAdjustment(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setSavingAdjustment(true);
    setMessage("");
    setIsError(false);

    const numericAmount = Number(amount);

    if (
      !businessId ||
      !adjustmentDate ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      setMessage(
        "Lengkapi data penyesuaian saldo dengan benar.",
      );
      setIsError(true);
      setSavingAdjustment(false);
      return;
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      setMessage("Sesi login tidak ditemukan.");
      setIsError(true);
      setSavingAdjustment(false);
      return;
    }

    const { error } = await supabase
      .from("balance_adjustments")
      .insert({
        user_id: user.id,
        business_id: businessId,
        adjustment_date: adjustmentDate,
        adjustment_type: adjustmentType,
        amount: numericAmount,
        notes: notes.trim() || null,
      });

    if (error) {
      setMessage(
        `Gagal menyimpan penyesuaian saldo: ${error.message}`,
      );
      setIsError(true);
      setSavingAdjustment(false);
      return;
    }

    setMessage(
      adjustmentType === "addition"
        ? "Tambahan modal berhasil disimpan."
        : "Penarikan berhasil disimpan.",
    );

    setAmount("");
    setNotes("");
    setSavingAdjustment(false);

    router.refresh();
  }

  if (loadingData) {
    return (
      <main className="min-h-screen bg-slate-100 p-6">
        <div className="mx-auto max-w-3xl">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            Memuat pengaturan saldo...
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen p-4 md:p-8 lg:p-10">
      <div className="mx-auto max-w-5xl">
        <header className="mb-7">
          <p className="text-sm font-semibold text-orange-600">
            Pengaturan bisnis
          </p>

          <h1 className="mt-1 text-3xl font-bold text-slate-900">
            Pengaturan Saldo
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Kelola saldo awal, tambahan modal, dan
            penarikan uang bisnis.
          </p>

          <div className="mt-5">
            <Link
              href={businessHref("/dashboard", businessId)}
              className="inline-flex rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700"
            >
              Kembali ke Dashboard
            </Link>
          </div>
        </header>

        {message ? (
          <div
            className={
              isError
                ? "mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                : "mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
            }
          >
            {message}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleUpdateSetting}
            className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 md:p-7"
          >
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Informasi Bisnis
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Ubah nama bisnis dan saldo awal.
              </p>
            </div>

            <div>
              <label
                htmlFor="business-name"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Nama bisnis
              </label>

              <input
                id="business-name"
                type="text"
                value={businessName}
                onChange={(event) =>
                  setBusinessName(event.target.value)
                }
                required
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label
                htmlFor="opening-balance"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Saldo awal
              </label>

              <input
                id="opening-balance"
                type="number"
                min="0"
                step="1"
                value={openingBalance}
                onChange={(event) =>
                  setOpeningBalance(event.target.value)
                }
                required
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-orange-500"
              />

              <p className="mt-2 text-sm text-slate-500">
                Rp{" "}
                {Number(
                  openingBalance || 0,
                ).toLocaleString("id-ID")}
              </p>
            </div>

            <button
              type="submit"
              disabled={savingSetting}
              className="w-full rounded-xl bg-orange-600 px-5 py-3 font-semibold text-white transition hover:bg-orange-700 disabled:opacity-50"
            >
              {savingSetting
                ? "Menyimpan..."
                : "Simpan Pengaturan"}
            </button>
          </form>

          <form
            onSubmit={handleAddAdjustment}
            className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 md:p-7"
          >
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Penyesuaian Saldo
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Catat tambahan modal atau penarikan.
              </p>
            </div>

            <div>
              <label
                htmlFor="adjustment-date"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Tanggal
              </label>

              <input
                id="adjustment-date"
                type="date"
                value={adjustmentDate}
                onChange={(event) =>
                  setAdjustmentDate(event.target.value)
                }
                required
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label
                htmlFor="adjustment-type"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Jenis transaksi
              </label>

              <select
                id="adjustment-type"
                value={adjustmentType}
                onChange={(event) =>
                  setAdjustmentType(
                    event.target.value as AdjustmentType,
                  )
                }
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-orange-500"
              >
                <option value="addition">
                  Tambahan Modal
                </option>

                <option value="withdrawal">
                  Penarikan Uang
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="amount"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Nominal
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
                placeholder="Contoh: 500000"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-orange-500"
              />

              <p className="mt-2 text-sm text-slate-500">
                Rp{" "}
                {Number(amount || 0).toLocaleString(
                  "id-ID",
                )}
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
                placeholder={
                  adjustmentType === "addition"
                    ? "Contoh: Tambahan modal usaha"
                    : "Contoh: Pengambilan keuntungan"
                }
                className="w-full resize-none rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-orange-500"
              />
            </div>

            <button
              type="submit"
              disabled={savingAdjustment}
              className="w-full rounded-xl bg-slate-900 px-5 py-3 font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              {savingAdjustment
                ? "Menyimpan..."
                : adjustmentType === "addition"
                  ? "Tambah Modal"
                  : "Catat Penarikan"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}

export default function PengaturanSaldoPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <PengaturanSaldoContent />
    </Suspense>
  );
}
