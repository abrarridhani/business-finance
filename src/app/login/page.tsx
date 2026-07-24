"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

import { createClient } from "../../lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [supabase] = useState(createClient);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setLoading(true);
    setErrorMessage("");

    const { error } =
      await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

    if (error) {
      setErrorMessage(
        error.message === "Invalid login credentials"
          ? "Email atau password salah."
          : error.message,
      );
      setLoading(false);
      return;
    }

    router.replace("/bisnis");
    router.refresh();
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden p-5 md:p-8">
      <div className="pointer-events-none absolute -left-32 top-20 h-80 w-80 rounded-full bg-indigo-300/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-10 h-96 w-96 rounded-full bg-sky-300/20 blur-3xl" />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-white/80 bg-white/85 shadow-2xl shadow-slate-300/40 backdrop-blur-xl lg:grid-cols-[1.05fr_0.95fr]">
        <section className="hidden bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-800 p-12 text-white lg:flex lg:flex-col lg:justify-between">
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-2xl ring-1 ring-white/20">
              ◈
            </div>
            <p className="mt-8 text-sm font-semibold uppercase tracking-[0.24em] text-indigo-200">
              Finora Workspace
            </p>
            <h2 className="mt-4 text-4xl font-bold leading-tight tracking-tight">
              Satu tempat untuk seluruh bisnis Anda.
            </h2>
            <p className="mt-5 max-w-md leading-7 text-indigo-100/80">
              Pantau saldo, transaksi, dan performa setiap bisnis
              dengan data yang aman dan terpisah.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 text-sm">
            {["Multi-bisnis", "Aman", "Real-time"].map(
              (item) => (
                <div
                  key={item}
                  className="rounded-xl bg-white/10 px-3 py-3 text-center ring-1 ring-white/10"
                >
                  {item}
                </div>
              ),
            )}
          </div>
        </section>

        <section className="p-7 sm:p-10 lg:p-12">
          <div className="mb-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-xl text-white shadow-lg shadow-indigo-200 lg:hidden">
              ◈
            </div>
            <p className="mt-6 text-sm font-semibold uppercase tracking-[0.18em] text-indigo-600">
              Selamat datang
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
              Masuk ke akun Anda
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Gunakan akun terdaftar untuk melanjutkan ke ruang kerja.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                autoComplete="email"
                placeholder="nama@email.com"
                required
                className="w-full rounded-xl border px-4 py-3.5"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(event) =>
                  setPassword(event.target.value)
                }
                autoComplete="current-password"
                placeholder="Masukkan password"
                required
                className="w-full rounded-xl border px-4 py-3.5"
              />
            </div>

            {errorMessage ? (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
                {errorMessage}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-indigo-600 px-5 py-3.5 font-semibold text-white shadow-lg shadow-indigo-200 transition hover:-translate-y-0.5 hover:bg-indigo-700 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Memproses..." : "Masuk"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
