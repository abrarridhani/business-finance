"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

import { createClient } from "../lib/supabase/client";

export default function BusinessForm() {
  const router = useRouter();
  const [supabase] = useState(createClient);
  const [name, setName] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [openingBalance, setOpeningBalance] =
    useState("0");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      setMessage(
        "Sesi login tidak ditemukan. Silakan login kembali.",
      );
      setLoading(false);
      return;
    }

    const numericOpeningBalance = Number(openingBalance);

    if (
      !name.trim() ||
      !Number.isFinite(numericOpeningBalance) ||
      numericOpeningBalance < 0
    ) {
      setMessage("Lengkapi data bisnis dengan benar.");
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("businesses")
      .insert({
        user_id: user.id,
        name: name.trim(),
        business_type: businessType.trim() || null,
        opening_balance: numericOpeningBalance,
      })
      .select("id")
      .single();

    if (error) {
      setMessage(`Gagal membuat bisnis: ${error.message}`);
      setLoading(false);
      return;
    }

    router.push(`/bisnis/${data.id}/dashboard`);
    router.refresh();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 md:p-7"
    >
      <div>
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          ＋
        </span>
        <h2 className="mt-4 text-xl font-bold tracking-tight text-slate-950">
          Tambah Bisnis
        </h2>
        <p className="mt-1 text-sm leading-6 text-slate-500">
          Buat ruang keuangan terpisah untuk bisnis baru.
        </p>
      </div>

      <input
        type="text"
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Nama bisnis"
        required
        className="w-full rounded-xl border px-4 py-3"
      />

      <input
        type="number"
        min="0"
        step="1"
        value={openingBalance}
        onChange={(event) =>
          setOpeningBalance(event.target.value)
        }
        placeholder="Saldo awal"
        required
        className="w-full rounded-xl border px-4 py-3"
      />

      <input
        type="text"
        value={businessType}
        onChange={(event) =>
          setBusinessType(event.target.value)
        }
        placeholder="Jenis bisnis (opsional)"
        className="w-full rounded-xl border px-4 py-3"
      />

      {message ? (
        <p className="text-sm text-red-600">{message}</p>
      ) : null}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700 disabled:opacity-50"
      >
        {loading ? "Menyimpan..." : "Buat Bisnis"}
      </button>
    </form>
  );
}
