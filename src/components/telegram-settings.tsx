"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export type TelegramConnection = {
  id: string;
  telegramUsername: string | null;
  telegramUserId: string;
  connectedAt: string;
};

export type TelegramBusiness = {
  id: string;
  name: string;
};

export type TelegramPermission = {
  connectionId: string;
  businessId: string;
  canViewSummary: boolean;
  canCreateSales: boolean;
  canCreateExpenses: boolean;
  canManageBalance: boolean;
};

type TelegramSettingsProps = {
  connections: TelegramConnection[];
  businesses: TelegramBusiness[];
  permissions: TelegramPermission[];
};

const permissionLabels = {
  canViewSummary: "Lihat ringkasan",
  canCreateSales: "Input penjualan",
  canCreateExpenses: "Input pengeluaran",
  canManageBalance: "Kelola saldo",
} as const;

export default function TelegramSettings({
  connections,
  businesses,
  permissions,
}: TelegramSettingsProps) {
  const router = useRouter();
  const [link, setLink] = useState("");
  const [message, setMessage] = useState("");
  const [loadingKey, setLoadingKey] = useState("");

  function findPermission(connectionId: string, businessId: string) {
    return permissions.find(
      (permission) =>
        permission.connectionId === connectionId &&
        permission.businessId === businessId,
    );
  }

  async function createConnectionLink() {
    setLoadingKey("invite");
    setMessage("");
    const response = await fetch("/api/telegram/connect", {
      method: "POST",
    });
    const result = (await response.json()) as {
      url?: string;
      error?: string;
    };

    if (!response.ok || !result.url) {
      setMessage(result.error ?? "Gagal membuat tautan Telegram.");
    } else {
      setLink(result.url);
    }
    setLoadingKey("");
  }

  async function disconnect(connectionId: string) {
    if (!window.confirm("Putuskan admin Telegram ini dari Finora?")) {
      return;
    }

    setLoadingKey(`delete:${connectionId}`);
    const response = await fetch("/api/telegram/connect", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ connectionId }),
    });
    const result = (await response.json()) as { error?: string };

    if (!response.ok) {
      setMessage(result.error ?? "Gagal memutuskan Telegram.");
    } else {
      router.refresh();
    }
    setLoadingKey("");
  }

  async function savePermission(
    connectionId: string,
    businessId: string,
    changes: Partial<TelegramPermission> & { enabled?: boolean },
  ) {
    const current = findPermission(connectionId, businessId);
    const key = `permission:${connectionId}:${businessId}`;
    setLoadingKey(key);
    setMessage("");

    const response = await fetch("/api/telegram/connect", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        connectionId,
        businessId,
        enabled: changes.enabled ?? true,
        canViewSummary:
          changes.canViewSummary ?? current?.canViewSummary ?? true,
        canCreateSales:
          changes.canCreateSales ?? current?.canCreateSales ?? false,
        canCreateExpenses:
          changes.canCreateExpenses ??
          current?.canCreateExpenses ??
          false,
        canManageBalance:
          changes.canManageBalance ??
          current?.canManageBalance ??
          false,
      }),
    });
    const result = (await response.json()) as { error?: string };

    if (!response.ok) {
      setMessage(result.error ?? "Gagal menyimpan hak akses.");
    } else {
      router.refresh();
    }
    setLoadingKey("");
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-2xl">
            ✈️
          </div>
          <h2 className="mt-5 text-xl font-bold text-slate-950">
            Admin Telegram
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
            Hubungkan beberapa akun Telegram, lalu tentukan bisnis dan
            tindakan yang boleh diakses masing-masing admin.
          </p>
        </div>
        <span className="rounded-full bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700">
          {connections.length} admin terhubung
        </span>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={createConnectionLink}
          disabled={Boolean(loadingKey)}
          className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {loadingKey === "invite"
            ? "Membuat tautan..."
            : "+ Hubungkan Admin Telegram"}
        </button>
      </div>

      {link ? (
        <div className="mt-5 rounded-2xl border border-sky-100 bg-sky-50 p-4">
          <p className="text-sm leading-6 text-sky-800">
            Kirim tautan ini kepada admin. Tautan hanya berlaku 15
            menit dan satu kali pakai.
          </p>
          <a
            href={link}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex rounded-xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white hover:bg-sky-700"
          >
            Buka / Salin Tautan Bot
          </a>
        </div>
      ) : null}

      {message ? (
        <p className="mt-4 text-sm font-medium text-red-600">{message}</p>
      ) : null}

      <div className="mt-7 space-y-5">
        {connections.map((connection) => (
          <article
            key={connection.id}
            className="rounded-2xl border border-slate-200 p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-950">
                  {connection.telegramUsername
                    ? `@${connection.telegramUsername.replace(/^@/, "")}`
                    : `Telegram ${connection.telegramUserId}`}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Terhubung{" "}
                  {new Intl.DateTimeFormat("id-ID", {
                    dateStyle: "medium",
                  }).format(new Date(connection.connectedAt))}
                </p>
              </div>
              <button
                type="button"
                onClick={() => disconnect(connection.id)}
                disabled={Boolean(loadingKey)}
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50"
              >
                Putuskan
              </button>
            </div>

            <div className="mt-5 space-y-3">
              {businesses.map((business) => {
                const access = findPermission(
                  connection.id,
                  business.id,
                );
                const rowLoading =
                  loadingKey ===
                  `permission:${connection.id}:${business.id}`;

                return (
                  <div
                    key={business.id}
                    className="rounded-xl bg-slate-50 p-4"
                  >
                    <label className="flex cursor-pointer items-center gap-3 font-semibold text-slate-800">
                      <input
                        type="checkbox"
                        checked={Boolean(access)}
                        disabled={rowLoading}
                        onChange={(event) =>
                          savePermission(
                            connection.id,
                            business.id,
                            { enabled: event.target.checked },
                          )
                        }
                        className="h-4 w-4 accent-indigo-600"
                      />
                      {business.name}
                    </label>

                    {access ? (
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {(
                          Object.keys(
                            permissionLabels,
                          ) as Array<keyof typeof permissionLabels>
                        ).map((key) => (
                          <label
                            key={key}
                            className="flex cursor-pointer items-center gap-2 text-xs text-slate-600"
                          >
                            <input
                              type="checkbox"
                              checked={access[key]}
                              disabled={rowLoading}
                              onChange={(event) =>
                                savePermission(
                                  connection.id,
                                  business.id,
                                  { [key]: event.target.checked },
                                )
                              }
                              className="h-4 w-4 accent-indigo-600"
                            />
                            {permissionLabels[key]}
                          </label>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </article>
        ))}

        {!connections.length ? (
          <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
            Belum ada admin Telegram yang terhubung.
          </div>
        ) : null}
      </div>
    </section>
  );
}
