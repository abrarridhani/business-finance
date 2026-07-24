"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type TelegramSettingsProps = {
  connectedUsername: string | null;
};

export default function TelegramSettings({
  connectedUsername,
}: TelegramSettingsProps) {
  const router = useRouter();
  const [link, setLink] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function createConnectionLink() {
    setLoading(true);
    setMessage("");

    const response = await fetch(
      "/api/telegram/connect",
      { method: "POST" },
    );
    const result = (await response.json()) as {
      url?: string;
      error?: string;
    };

    if (!response.ok || !result.url) {
      setMessage(
        result.error ?? "Gagal membuat tautan Telegram.",
      );
      setLoading(false);
      return;
    }

    setLink(result.url);
    setLoading(false);
  }

  async function disconnect() {
    if (
      !window.confirm(
        "Putuskan akun Telegram dari Finora?",
      )
    ) {
      return;
    }

    setLoading(true);
    const response = await fetch(
      "/api/telegram/connect",
      { method: "DELETE" },
    );
    const result = (await response.json()) as {
      error?: string;
    };

    if (!response.ok) {
      setMessage(
        result.error ?? "Gagal memutuskan Telegram.",
      );
      setLoading(false);
      return;
    }

    setLink("");
    setLoading(false);
    router.refresh();
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-2xl">
            ✈️
          </div>
          <h2 className="mt-5 text-xl font-bold text-slate-950">
            Koneksi Telegram
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Hubungkan akun Telegram untuk mencatat transaksi
            melalui percakapan dengan bot.
          </p>
        </div>

        <span
          className={
            connectedUsername
              ? "rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"
              : "rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600"
          }
        >
          {connectedUsername
            ? "● Terhubung"
            : "Belum terhubung"}
        </span>
      </div>

      {connectedUsername ? (
        <div className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
          <p className="text-sm text-emerald-800">
            Terhubung sebagai{" "}
            <strong>
              {connectedUsername.startsWith("@")
                ? connectedUsername
                : `@${connectedUsername}`}
            </strong>
          </p>
        </div>
      ) : null}

      {link ? (
        <div className="mt-6 rounded-2xl border border-sky-100 bg-sky-50 p-4">
          <p className="text-sm leading-6 text-sky-800">
            Tautan berlaku selama 15 menit. Buka Telegram,
            lalu tekan tombol <strong>Start</strong>.
          </p>
          <a
            href={link}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex rounded-xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-100 hover:bg-sky-700"
          >
            Buka Bot Telegram
          </a>
        </div>
      ) : null}

      {message ? (
        <p className="mt-4 text-sm text-red-600">
          {message}
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={createConnectionLink}
          disabled={loading}
          className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading
            ? "Memproses..."
            : connectedUsername
              ? "Hubungkan Ulang"
              : "Hubungkan Telegram"}
        </button>

        {connectedUsername ? (
          <button
            type="button"
            onClick={disconnect}
            disabled={loading}
            className="rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-sm font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50"
          >
            Putuskan Koneksi
          </button>
        ) : null}
      </div>
    </section>
  );
}
