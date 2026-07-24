import Link from "next/link";

import TelegramSettings from "../../components/telegram-settings";
import { businessHref } from "../../lib/business";
import { createClient } from "../../lib/supabase/server";

type TelegramSettingsPageProps = {
  searchParams: Promise<{ business?: string }>;
};

export default async function TelegramSettingsPage({
  searchParams,
}: TelegramSettingsPageProps) {
  const supabase = await createClient();
  const { business: businessId } = await searchParams;
  const { data } = await supabase
    .from("telegram_connections")
    .select("telegram_username")
    .maybeSingle();

  return (
    <main className="min-h-screen p-4 md:p-8 lg:p-10">
      <div className="mx-auto max-w-3xl">
        <header className="mb-7">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-600">
            Integrasi
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
            Bot Telegram
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Catat transaksi dan lihat ringkasan bisnis langsung
            dari Telegram.
          </p>
          <Link
            href={
              businessId
                ? businessHref("/dashboard", businessId)
                : "/bisnis"
            }
            className="mt-5 inline-flex rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Kembali
          </Link>
        </header>

        <TelegramSettings
          connectedUsername={
            data?.telegram_username ?? null
          }
        />

        <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 md:p-8">
          <h2 className="text-lg font-bold text-slate-950">
            Perintah yang tersedia
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              ["/bisnis", "Pilih bisnis aktif"],
              ["/jual", "Catat penjualan"],
              ["/keluar", "Catat pengeluaran"],
              ["/modal", "Tambah modal"],
              ["/tarik", "Catat penarikan"],
              ["/ringkasan", "Ringkasan hari ini"],
              ["/batal", "Batalkan proses input"],
              ["/bantuan", "Tampilkan petunjuk"],
            ].map(([command, description]) => (
              <div
                key={command}
                className="rounded-xl bg-slate-50 px-4 py-3"
              >
                <code className="font-semibold text-indigo-600">
                  {command}
                </code>
                <p className="mt-1 text-xs text-slate-500">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
