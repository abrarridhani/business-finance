import Link from "next/link";
import { redirect } from "next/navigation";

import DateFilter from "../../components/date-filter";
import DeleteTransactionButton from "../../components/delete-transaction-button";
import { formatRupiah } from "../../lib/format";
import { businessHref } from "../../lib/business";
import { createClient } from "../../lib/supabase/server";

type Sale = {
  id: string;
  sale_date: string;
  product_name: string;
  quantity: number;
  unit_price: number | string;
  total_amount: number | string;
  notes: string | null;
};

type Expense = {
  id: string;
  expense_date: string;
  category: string;
  amount: number | string;
  notes: string | null;
};

type RiwayatPageProps = {
  searchParams: Promise<{
    start?: string;
    end?: string;
    business?: string;
  }>;
};

function toNumber(
  value: number | string | null | undefined,
): number {
  const result = Number(value ?? 0);

  return Number.isFinite(result) ? result : 0;
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

export default async function RiwayatPage({
  searchParams,
}: RiwayatPageProps) {
  const supabase = await createClient();
  const parameters = await searchParams;
  const businessId = parameters.business;

  if (!businessId) {
    redirect("/bisnis");
  }

  const startDate = parameters.start ?? "";
  const endDate = parameters.end ?? "";

  let salesQuery = supabase
    .from("sales")
    .select(
      "id, sale_date, product_name, quantity, unit_price, total_amount, notes",
    )
    .eq("business_id", businessId)
    .order("sale_date", { ascending: false })
    .order("created_at", { ascending: false });

  let expensesQuery = supabase
    .from("expenses")
    .select(
      "id, expense_date, category, amount, notes",
    )
    .eq("business_id", businessId)
    .order("expense_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (startDate) {
    salesQuery = salesQuery.gte(
      "sale_date",
      startDate,
    );

    expensesQuery = expensesQuery.gte(
      "expense_date",
      startDate,
    );
  }

  if (endDate) {
    salesQuery = salesQuery.lte(
      "sale_date",
      endDate,
    );

    expensesQuery = expensesQuery.lte(
      "expense_date",
      endDate,
    );
  }

  const [businessResult, salesResult, expensesResult] =
    await Promise.all([
      supabase
        .from("businesses")
        .select("id")
        .eq("id", businessId)
        .maybeSingle(),
      salesQuery,
      expensesQuery,
    ]);

  const firstError =
    businessResult.error ??
    salesResult.error ??
    expensesResult.error;

  if (firstError) {
    return (
      <main className="min-h-screen bg-slate-100 p-6">
        <div className="mx-auto max-w-6xl">
          <div className="rounded-xl border border-red-200 bg-red-50 p-5">
            <h1 className="font-bold text-red-700">
              Riwayat gagal dimuat
            </h1>

            <p className="mt-2 text-sm text-red-600">
              {firstError.message}
            </p>
          </div>
        </div>
      </main>
    );
  }

  if (!businessResult.data) {
    redirect("/bisnis");
  }

  const sales =
    (salesResult.data as Sale[] | null) ?? [];

  const expenses =
    (expensesResult.data as Expense[] | null) ?? [];

  const totalSales = sales.reduce(
    (total, sale) =>
      total + toNumber(sale.total_amount),
    0,
  );

  const totalExpenses = expenses.reduce(
    (total, expense) =>
      total + toNumber(expense.amount),
    0,
  );

  const estimatedProfit =
    totalSales - totalExpenses;

  return (
    <main className="min-h-screen p-4 md:p-8 lg:p-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-7">
          <p className="text-sm font-semibold text-orange-600">
            Catatan keuangan
          </p>

          <h1 className="mt-1 text-3xl font-bold text-slate-900">
            Riwayat Transaksi
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Daftar seluruh penjualan dan pengeluaran.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href={businessHref("/dashboard", businessId)}
              className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Kembali ke Dashboard
            </Link>

            <Link
              href={businessHref(
                "/penjualan/tambah",
                businessId,
              )}
              className="rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-700"
            >
              + Penjualan
            </Link>

            <Link
              href={businessHref(
                "/pengeluaran/tambah",
                businessId,
              )}
              className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              + Pengeluaran
            </Link>
          </div>
        </header>

        <DateFilter
          businessId={businessId}
          initialStartDate={startDate}
          initialEndDate={endDate}
        />

        {startDate || endDate ? (
          <div className="mb-5 rounded-xl border border-blue-500/20 bg-blue-500/10 px-4 py-3 text-sm text-blue-600">
            Menampilkan transaksi
            {startDate
              ? ` dari ${formatDate(startDate)}`
              : ""}
            {endDate
              ? ` sampai ${formatDate(endDate)}`
              : ""}
            .
          </div>
        ) : null}

        <section className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div className="rounded-3xl border border-slate-200 bg-white p-6">
            <p className="text-sm text-slate-500">
              Total Penjualan
            </p>

            <p className="mt-3 text-2xl font-bold tracking-tight text-slate-950">
              {formatRupiah(totalSales)}
            </p>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6">
            <p className="text-sm text-slate-500">
              Total Pengeluaran
            </p>

            <p className="mt-3 text-2xl font-bold tracking-tight text-slate-950">
              {formatRupiah(totalExpenses)}
            </p>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6">
            <p className="text-sm text-slate-500">
              Estimasi Profit
            </p>

            <p className="mt-3 text-2xl font-bold tracking-tight text-emerald-600">
              {formatRupiah(estimatedProfit)}
            </p>
          </div>
        </section>

        <section className="mb-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">
              Riwayat Penjualan
            </h2>

            <span className="text-sm text-slate-500">
              {sales.length} transaksi
            </span>
          </div>

          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-5 py-4 text-sm font-semibold text-slate-600">
                      Tanggal
                    </th>

                    <th className="px-5 py-4 text-sm font-semibold text-slate-600">
                      Produk
                    </th>

                    <th className="px-5 py-4 text-sm font-semibold text-slate-600">
                      Jumlah
                    </th>

                    <th className="px-5 py-4 text-sm font-semibold text-slate-600">
                      Harga
                    </th>

                    <th className="px-5 py-4 text-sm font-semibold text-slate-600">
                      Total
                    </th>

                    <th className="px-5 py-4 text-sm font-semibold text-slate-600">
                      Catatan
                    </th>

                    <th className="px-5 py-4 text-sm font-semibold text-slate-600">
                      Aksi
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {sales.length > 0 ? (
                    sales.map((sale) => (
                      <tr
                        key={sale.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-5 py-4 text-sm text-slate-700">
                          {formatDate(sale.sale_date)}
                        </td>

                        <td className="px-5 py-4 font-medium text-slate-900">
                          {sale.product_name}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-700">
                          {sale.quantity}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-700">
                          {formatRupiah(
                            toNumber(sale.unit_price),
                          )}
                        </td>

                        <td className="px-5 py-4 font-semibold text-slate-900">
                          {formatRupiah(
                            toNumber(sale.total_amount),
                          )}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-500">
                          {sale.notes ?? "-"}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <Link
                              href={businessHref(
                                `/penjualan/edit/${sale.id}`,
                                businessId,
                              )}
                              className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-500 transition hover:bg-blue-500/20"
                            >
                              Edit
                            </Link>

                            <DeleteTransactionButton
                              id={sale.id}
                              table="sales"
                              businessId={businessId}
                            />
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-5 py-10 text-center text-sm text-slate-500"
                      >
                        Tidak ada transaksi penjualan pada
                        periode yang dipilih.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">
              Riwayat Pengeluaran
            </h2>

            <span className="text-sm text-slate-500">
              {expenses.length} transaksi
            </span>
          </div>

          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-left">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-5 py-4 text-sm font-semibold text-slate-600">
                      Tanggal
                    </th>

                    <th className="px-5 py-4 text-sm font-semibold text-slate-600">
                      Kategori
                    </th>

                    <th className="px-5 py-4 text-sm font-semibold text-slate-600">
                      Nominal
                    </th>

                    <th className="px-5 py-4 text-sm font-semibold text-slate-600">
                      Keterangan
                    </th>

                    <th className="px-5 py-4 text-sm font-semibold text-slate-600">
                      Aksi
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {expenses.length > 0 ? (
                    expenses.map((expense) => (
                      <tr
                        key={expense.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-5 py-4 text-sm text-slate-700">
                          {formatDate(
                            expense.expense_date,
                          )}
                        </td>

                        <td className="px-5 py-4 font-medium text-slate-900">
                          {expense.category}
                        </td>

                        <td className="px-5 py-4 font-semibold text-slate-900">
                          {formatRupiah(
                            toNumber(expense.amount),
                          )}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-500">
                          {expense.notes ?? "-"}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <Link
                              href={businessHref(
                                `/pengeluaran/edit/${expense.id}`,
                                businessId,
                              )}
                              className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-500 transition hover:bg-blue-500/20"
                            >
                              Edit
                            </Link>

                            <DeleteTransactionButton
                              id={expense.id}
                              table="expenses"
                              businessId={businessId}
                            />
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-10 text-center text-sm text-slate-500"
                      >
                        Tidak ada transaksi pengeluaran pada
                        periode yang dipilih.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
