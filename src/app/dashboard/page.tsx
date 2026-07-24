import Link from "next/link";
import { redirect } from "next/navigation";

import DashboardCard from "../../components/dashboard-card";
import LogoutButton from "../../components/logout-button";
import {
  formatPercentage,
  formatRupiah,
  getLocalDate,
} from "../../lib/format";
import { businessHref } from "../../lib/business";
import { createClient } from "../../lib/supabase/server";

type Sale = {
  quantity: number;
  total_amount: number | string;
};

type Expense = {
  amount: number | string;
};

type BusinessSetting = {
  name: string;
  opening_balance: number | string;
};

type DashboardPageProps = {
  searchParams: Promise<{ business?: string }>;
};

type BalanceAdjustment = {
  adjustment_type: "addition" | "withdrawal";
  amount: number | string;
};

function toNumber(
  value: number | string | null | undefined,
): number {
  const result = Number(value ?? 0);

  return Number.isFinite(result) ? result : 0;
}

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const supabase = await createClient();
  const { business: businessId } = await searchParams;

  if (!businessId) {
    redirect("/bisnis");
  }

  const today = getLocalDate();

  const [
    salesTodayResult,
    expensesTodayResult,
    allSalesResult,
    allExpensesResult,
    settingsResult,
    adjustmentsResult,
  ] = await Promise.all([
    supabase
      .from("sales")
      .select("quantity, total_amount")
      .eq("business_id", businessId)
      .eq("sale_date", today),

    supabase
      .from("expenses")
      .select("amount")
      .eq("business_id", businessId)
      .eq("expense_date", today),

    supabase
      .from("sales")
      .select("total_amount")
      .eq("business_id", businessId),

    supabase
      .from("expenses")
      .select("amount")
      .eq("business_id", businessId),

    supabase
      .from("businesses")
      .select("name, opening_balance")
      .eq("id", businessId)
      .maybeSingle(),

    supabase
      .from("balance_adjustments")
      .select("adjustment_type, amount")
      .eq("business_id", businessId),
  ]);

  const firstError =
    salesTodayResult.error ??
    expensesTodayResult.error ??
    allSalesResult.error ??
    allExpensesResult.error ??
    settingsResult.error ??
    adjustmentsResult.error;

  if (firstError) {
    return (
      <main className="min-h-screen bg-slate-100 p-6">
        <div className="mx-auto max-w-5xl">
          <div className="rounded-xl border border-red-200 bg-red-50 p-5">
            <h1 className="font-bold text-red-700">
              Data dashboard gagal dimuat
            </h1>

            <p className="mt-2 text-sm text-red-600">
              {firstError.message}
            </p>
          </div>
        </div>
      </main>
    );
  }

  const salesToday =
    (salesTodayResult.data as Sale[] | null) ?? [];

  const expensesToday =
    (expensesTodayResult.data as Expense[] | null) ?? [];

  const allSales =
    (allSalesResult.data as Pick<
      Sale,
      "total_amount"
    >[] | null) ?? [];

  const allExpenses =
    (allExpensesResult.data as Expense[] | null) ?? [];

  const settings =
    settingsResult.data as BusinessSetting | null;

  if (!settings) {
    redirect("/bisnis");
  }

  const adjustments =
    (adjustmentsResult.data as BalanceAdjustment[] | null) ??
    [];

  const todaySalesAmount = salesToday.reduce(
    (total, sale) => total + toNumber(sale.total_amount),
    0,
  );

  const productsSoldToday = salesToday.reduce(
    (total, sale) => total + toNumber(sale.quantity),
    0,
  );

  const todayExpenseAmount = expensesToday.reduce(
    (total, expense) => total + toNumber(expense.amount),
    0,
  );

  const todayProfit =
    todaySalesAmount - todayExpenseAmount;

  const todayMargin =
    todaySalesAmount > 0
      ? (todayProfit / todaySalesAmount) * 100
      : 0;

  const totalSalesAmount = allSales.reduce(
    (total, sale) => total + toNumber(sale.total_amount),
    0,
  );

  const totalExpenseAmount = allExpenses.reduce(
    (total, expense) => total + toNumber(expense.amount),
    0,
  );

  const totalAddition = adjustments
    .filter(
      (item) => item.adjustment_type === "addition",
    )
    .reduce(
      (total, item) => total + toNumber(item.amount),
      0,
    );

  const totalWithdrawal = adjustments
    .filter(
      (item) => item.adjustment_type === "withdrawal",
    )
    .reduce(
      (total, item) => total + toNumber(item.amount),
      0,
    );

  const openingBalance = toNumber(
    settings?.opening_balance,
  );

  const currentBalance =
    openingBalance +
    totalSalesAmount +
    totalAddition -
    totalExpenseAmount -
    totalWithdrawal;

  return (
    <main className="min-h-screen p-4 md:p-8 lg:p-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-7 overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-7 text-white shadow-xl shadow-slate-300/30 md:p-9">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-300">
            Ringkasan bisnis
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white md:text-4xl">
            {settings?.name ?? "Dashboard Bisnis"}
          </h1>

          <p className="mt-3 text-sm text-slate-300">
            Data keuangan tanggal {today}
          </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-right backdrop-blur">
              <p className="text-xs uppercase tracking-wider text-slate-400">Status</p>
              <p className="mt-1 text-sm font-semibold text-emerald-300">● Bisnis aktif</p>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap gap-3 border-t border-white/10 pt-6">
            <Link
              href={businessHref(
                "/penjualan/tambah",
                businessId,
              )}
              className="rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-950/30 hover:bg-indigo-400"
            >
              + Tambah Penjualan
            </Link>

            <Link
              href={businessHref(
                "/pengeluaran/tambah",
                businessId,
              )}
              className="rounded-xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur hover:bg-white/15"
            >
              + Tambah Pengeluaran
            </Link>

            <Link
              href={businessHref("/riwayat", businessId)}
              className="rounded-xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur hover:bg-white/15"
            >
                Lihat Riwayat
            </Link>

            <Link
            href={businessHref(
              "/pengaturan-saldo",
              businessId,
            )}
            className="rounded-xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur hover:bg-white/15"
            >
            Pengaturan Saldo
            </Link>

            <Link
              href="/bisnis"
              className="rounded-xl border border-indigo-300/30 bg-indigo-400/15 px-5 py-3 text-sm font-semibold text-indigo-100 hover:bg-indigo-400/25"
            >
              Ganti Bisnis
            </Link>

            <Link
              href={businessHref(
                "/pengaturan-telegram",
                businessId,
              )}
              className="rounded-xl border border-sky-300/30 bg-sky-400/15 px-5 py-3 text-sm font-semibold text-sky-100 hover:bg-sky-400/25"
            >
              Bot Telegram
            </Link>

            <LogoutButton />
          </div>
        </header>

        <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <DashboardCard
            icon="💳"
            title="Saldo Saat Ini"
            value={formatRupiah(currentBalance)}
            description="Saldo keseluruhan bisnis"
          />

          <DashboardCard
            icon="💰"
            title="Penjualan Hari Ini"
            value={formatRupiah(todaySalesAmount)}
            description="Total omzet hari ini"
          />

          <DashboardCard
            icon="📈"
            title="Estimasi Profit Hari Ini"
            value={formatRupiah(todayProfit)}
            description="Penjualan dikurangi pengeluaran"
          />

          <DashboardCard
            icon="📦"
            title="Produk Terjual"
            value={`${productsSoldToday} Produk`}
            description="Jumlah produk terjual hari ini"
          />

          <DashboardCard
            icon="📊"
            title="Margin Hari Ini"
            value={formatPercentage(todayMargin)}
            description="Profit dibandingkan penjualan"
          />

          <DashboardCard
            icon="💸"
            title="Pengeluaran Hari Ini"
            value={formatRupiah(todayExpenseAmount)}
            description="Total pengeluaran hari ini"
          />
        </section>
      </div>
    </main>
  );
}
