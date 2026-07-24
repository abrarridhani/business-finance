import Link from "next/link";

import BusinessForm from "../../components/business-form";
import DeleteBusinessButton from "../../components/delete-business-button";
import LogoutButton from "../../components/logout-button";
import { businessHref } from "../../lib/business";
import { createClient } from "../../lib/supabase/server";

type Business = {
  id: string;
  name: string;
  opening_balance: number | string;
};

export default async function BusinessesPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("businesses")
    .select("id, name, opening_balance")
    .order("created_at", { ascending: true });

  const businesses = (data as Business[] | null) ?? [];

  return (
    <main className="min-h-screen p-4 md:p-8 lg:p-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-wrap items-start justify-between gap-5 rounded-3xl border border-white/70 bg-gradient-to-r from-slate-950 via-indigo-950 to-indigo-800 p-7 text-white shadow-xl shadow-slate-300/30 md:p-9">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-200">
              Ruang kerja Anda
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-white md:text-4xl">
              Pilih Bisnis
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100/80">
              Pilih bisnis yang ingin dikelola atau buat bisnis baru.
            </p>
          </div>
          <LogoutButton />
        </header>

        {error ? (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
            Gagal mengambil bisnis: {error.message}
          </div>
        ) : null}

        <div className="grid items-start gap-6 lg:grid-cols-[1fr_370px]">
          <section className="grid gap-4 sm:grid-cols-2">
            {businesses.map((business) => (
              <article
                key={business.id}
                className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-slate-200/60"
              >
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-xl text-white shadow-lg shadow-indigo-200">
                  ◈
                </div>
                <h2 className="text-xl font-bold tracking-tight text-slate-950">
                  {business.name}
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Saldo awal Rp{" "}
                  {Number(
                    business.opening_balance,
                  ).toLocaleString("id-ID")}
                </p>
                <div className="mt-6 flex items-center justify-between gap-3">
                  <Link
                    href={businessHref(
                      "/dashboard",
                      business.id,
                    )}
                    className="text-sm font-semibold text-indigo-600"
                  >
                    Buka dashboard{" "}
                    <span className="transition group-hover:ml-1">
                      →
                    </span>
                  </Link>

                  <DeleteBusinessButton
                    businessId={business.id}
                    businessName={business.name}
                  />
                </div>
              </article>
            ))}

            {!error && businesses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-slate-500 sm:col-span-2">
                Belum ada bisnis. Buat bisnis pertama Anda.
              </div>
            ) : null}
          </section>

          <BusinessForm />
        </div>
      </div>
    </main>
  );
}
